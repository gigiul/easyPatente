create schema billing_private;
revoke all on schema billing_private from public,anon,authenticated;
insert into public.feature_flags(name,is_active) values('premium_checkout',false);
create table billing_private.buyers(
 account uuid primary key references auth.users on delete cascade, customer text unique,
 deleting boolean not null default false, deletion_ready boolean not null default false
);
create table billing_private.orders(
 id uuid primary key default gen_random_uuid(),account uuid references billing_private.buyers(account) on delete set null,
 plan text not null check(plan in('monthly','six_month_pass')),origin text not null check(origin in('home_category','study_category','profile','chat')),
 site text not null, native_return boolean not null default false, generation bigint not null default 0, created_at timestamptz not null default now(), session_id text unique,subscription_id text unique,
 state text not null default 'pending',cancel_at_end boolean not null default false,grace_end timestamptz
);
create unique index one_pending_checkout on billing_private.orders(account) where state='pending';
create table billing_private.periods(
 payment text primary key,order_id uuid not null references billing_private.orders,charge text unique,
 starts timestamptz not null,ends timestamptz not null check(ends>starts), blocked boolean not null default false,
 partial_refund boolean not null default false
);
create table billing_private.receipts(event_id text primary key, processed_at timestamptz default now());
create function billing_private.paid(uid uuid) returns boolean language sql stable set search_path='' as $$
 select exists(select from billing_private.periods p join billing_private.orders o on o.id=p.order_id
 where o.account=uid and not p.blocked and now()>=p.starts and now()<greatest(p.ends,
 case when o.grace_end=p.ends+interval '3 days' then o.grace_end end))
$$;
create or replace function public.is_premium() returns boolean language sql stable security definer set search_path='' as $$
 select coalesce((select p.is_premium from public.profiles p where p.id=auth.uid()),false) or billing_private.paid(auth.uid())
$$;
create function public.my_premium_status() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('premium_active',p.is_premium or a.paid,'ai_allowed',p.has_ai or a.paid,
 'source',case when a.paid then 'paid' when p.is_premium or p.has_ai then 'manual' else 'free' end,
 'valid_until',(select max(greatest(i.ends,case when o.grace_end=i.ends+interval '3 days' then o.grace_end end))
 from billing_private.periods i join billing_private.orders o on o.id=i.order_id where o.account=p.id and not i.blocked),
 'billing_state',(select case when o.cancel_at_end then 'ending' else o.state end from billing_private.orders o where o.account=p.id order by o.created_at desc limit 1),
 'can_manage',exists(select from billing_private.buyers where account=p.id and customer is not null))
 from public.profiles p cross join lateral(select billing_private.paid(p.id) paid)a where p.id=auth.uid()
$$;
revoke all on function public.my_premium_status() from public,anon;
grant execute on function public.my_premium_status() to authenticated;
-- Clients update their language, while server RPCs own privileged profile fields.
revoke insert,update on public.profiles from public,anon,authenticated;
grant update(lang_primary,lang_secondary) on public.profiles to authenticated;

create function public.billing_command(cmd text,uid uuid,args jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare b billing_private.buyers; o billing_private.orders; starts_at timestamptz;ends_at timestamptz;
 n int; prior boolean;subj uuid;
begin
 if uid is null then raise exception 'account';end if;
 perform pg_advisory_xact_lock(hashtextextended(uid::text,1));
 select * into b from billing_private.buyers where account=uid;
 if cmd='open' then
   if not exists(select from public.feature_flags where name='premium_checkout' and is_active) or b.deleting
      or billing_private.paid(uid) or exists(select from billing_private.orders where account=uid and subscription_id is not null and state not in('canceled','incomplete_expired'))
     then raise exception 'unavailable';end if;
   insert into billing_private.buyers(account) values(uid) on conflict do nothing;
   select * into o from billing_private.orders where account=uid and state='pending';
   if o.id is null then insert into billing_private.orders(account,plan,origin,site,native_return) values(uid,args->>'plan',args->>'origin',args->>'site',coalesce((args->>'native')::boolean,false)) returning * into o;end if;
   return to_jsonb(o)||jsonb_build_object('customer',b.customer);
 elsif cmd='customer' then
   update billing_private.buyers set customer=coalesce(customer,args->>'customer') where account=uid returning * into b;
   return jsonb_build_object('customer',b.customer);
 elsif cmd='buyer' then return jsonb_build_object('customer',b.customer);
 elsif cmd='deleting' then
   insert into billing_private.buyers(account,deleting) values(uid,true) on conflict(account) do update set deleting=true;
   return coalesce((select jsonb_agg(to_jsonb(r)) from billing_private.orders r where account=uid),'[]');
 elsif cmd='deletion_ready' then update billing_private.buyers set deletion_ready=true where account=uid and deleting;return '{}';
 end if;
 select * into o from billing_private.orders where id=(args->>'order')::uuid and account=uid for update;
 if o.id is null then raise exception 'order';end if;
 if cmd='session' then
   if b.deleting then raise exception 'deleting';end if;
   update billing_private.orders set session_id=args->>'session' where id=o.id and (session_id is null or session_id=args->>'session');
   if not found then raise exception 'session_conflict';end if;
 elsif cmd='expire' then update billing_private.orders set state='expired' where id=o.id and state='pending';
 elsif cmd='sync_start' then
   update billing_private.orders set generation=generation+1 where id=o.id returning * into o;
   return to_jsonb(o)||jsonb_build_object('customer',b.customer);
 elsif cmd='inspect' then return to_jsonb(o)||jsonb_build_object('customer',b.customer);
 elsif cmd='apply' then
   if (args->>'generation')::bigint is distinct from o.generation then raise exception 'stale_snapshot';end if;
   insert into billing_private.receipts values(args->>'event',now()) on conflict do nothing;
   if not found then return '{}';end if;
   if args ? 'subscription' then update billing_private.orders set subscription_id=args->>'subscription',state=args->>'status',
      cancel_at_end=coalesce((args->>'ending')::boolean,false),grace_end=case when args->>'status'='past_due' then
      (select max(ends)+interval '3 days' from billing_private.periods where order_id=o.id and not blocked) end where id=o.id;end if;
   if args ? 'payment' then
     starts_at:=(args->>'start')::timestamptz;
     ends_at:=case when o.plan='monthly' then (args->>'end')::timestamptz else ((starts_at at time zone 'UTC')+interval '6 months') at time zone 'UTC' end;
     select exists(select from billing_private.periods p join billing_private.orders r on r.id=p.order_id where r.account=uid) into prior;
     insert into billing_private.periods(payment,order_id,charge,starts,ends,blocked,partial_refund)
       values(args->>'payment',o.id,args->>'charge',starts_at,ends_at,(args->>'blocked')::boolean,(args->>'partial')::boolean)
       on conflict(payment) do nothing;
     get diagnostics n=row_count;
     if n=0 then update billing_private.periods set blocked=(args->>'blocked')::boolean,partial_refund=(args->>'partial')::boolean
       where payment=args->>'payment' and order_id=o.id;end if;
     if o.plan='six_month_pass' then update billing_private.orders set state='paid' where id=o.id;end if;
     if n=1 and not (args->>'blocked')::boolean and exists(select from public.feature_flags where name='product_analytics' and is_active) then
       select id into subj from product_private.subjects where account=uid and allowed for update;
       if subj is not null then insert into product_private.events values(gen_random_uuid(),subj,'purchase_confirmed',
        jsonb_build_object('plan',o.plan,'entry_point',o.origin,'kind',case when prior then 'renewal' else 'first' end),'server','server',now());end if;
     end if;
   end if;
 else raise exception 'command'; end if;
 if cmd='session' and o.session_id is null and exists(select from public.feature_flags where name='product_analytics' and is_active) then
   select id into subj from product_private.subjects where account=uid and allowed for update;
   if subj is not null then insert into product_private.events values(gen_random_uuid(),subj,'checkout_created',
    jsonb_build_object('plan',o.plan,'entry_point',o.origin),'server','server',now());end if;
 end if;
 return '{}';
end $$;
revoke all on function public.billing_command(text,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.billing_command(text,uuid,jsonb) to service_role;
create function billing_private.check_deletion() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if exists(select from billing_private.buyers where account=old.id and not deletion_ready) then raise exception 'billing_deletion_required';end if;
 return old;
end $$;
create trigger verify_billing_deletion before delete on auth.users for each row execute function billing_private.check_deletion();
create function public.billing_paid_for(uid uuid) returns boolean language sql stable security definer set search_path='' as $$select billing_private.paid(uid)$$;
revoke all on function public.billing_paid_for(uuid) from public,anon,authenticated;
grant execute on function public.billing_paid_for(uuid) to service_role;
do $$
declare fn regprocedure; def text; old_expr text; replacement text;
begin
 foreach fn in array array['learning_private.capture_progress()'::regprocedure,'learning_private.generate_exam_batch(uuid)'::regprocedure,
 'learning_private.generate_category_mistakes_review(uuid)'::regprocedure,'learning_private.stats(integer,integer)'::regprocedure] loop
   def:=pg_get_functiondef(fn);
   if fn='learning_private.capture_progress()'::regprocedure then
     old_expr:='coalesce((select is_premium from public.profiles where id=new.user_id),false)';
     replacement:='('||old_expr||' or billing_private.paid(new.user_id))';
   else old_expr:='coalesce((select is_premium from public.profiles where id=auth.uid()),false)';replacement:='public.is_premium()';end if;
   if strpos(def,old_expr)=0 then raise exception 'Unexpected learning function %',fn;end if;
   execute replace(def,old_expr,replacement);
 end loop;
end $$;
create function public.billing_lookup(cust text) returns uuid language sql stable security definer set search_path='' as $$
 select account from billing_private.buyers where customer=cust
$$;
revoke all on function public.billing_lookup(text) from public,anon,authenticated;
grant execute on function public.billing_lookup(text) to service_role;
create function public.billing_reconcile_page(after_id uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(to_jsonb(x) order by id),'[]') from (
 select o.*,b.customer from billing_private.orders o join billing_private.buyers b on b.account=o.account
 where o.session_id is not null and (after_id is null or o.id>after_id) order by o.id limit 10)x
$$;
revoke all on function public.billing_reconcile_page(uuid) from public,anon,authenticated;
grant execute on function public.billing_reconcile_page(uuid) to service_role;
create function public.product_payment_count(days int) returns bigint language plpgsql stable security definer set search_path='' as $$
begin
 if days not in(7,28) or not exists(select from product_private.admins where account=auth.uid()) then raise exception 'forbidden';end if;
 return (select count(*) from billing_private.periods where starts>=now()-make_interval(days=>days));
end $$;
revoke all on function public.product_payment_count(int) from public,anon;
grant execute on function public.product_payment_count(int) to authenticated;
-- Optional scheduled worker. Vault entries are provisioned per environment only
-- after Stripe Test Mode or live has been configured.
create extension if not exists pg_net with schema extensions;
create table billing_private.reconcile_cursor(singleton boolean primary key check(singleton),after_id uuid,finished_on date);
insert into billing_private.reconcile_cursor(singleton) values(true);
create function public.billing_cursor(finished boolean,next_id uuid) returns void language sql security definer set search_path='' as $$
 update billing_private.reconcile_cursor set after_id=next_id,finished_on=case when finished then current_date end where singleton
$$;
revoke all on function public.billing_cursor(boolean,uuid) from public,anon,authenticated;
grant execute on function public.billing_cursor(boolean,uuid) to service_role;
create function billing_private.tick() returns void language plpgsql security definer set search_path='' as $$
declare endpoint text;secret text;cur billing_private.reconcile_cursor;
begin
 select * into cur from billing_private.reconcile_cursor where singleton;
 if cur.finished_on=current_date then return;end if;
 select decrypted_secret into endpoint from vault.decrypted_secrets where name='billing_reconcile_url';
 select decrypted_secret into secret from vault.decrypted_secrets where name='billing_reconcile_secret';
 if endpoint is null or secret is null then return;end if;
 perform net.http_post(url:=endpoint,headers:=jsonb_build_object('Authorization','Bearer '||secret,'Content-Type','application/json'),
 body:=jsonb_build_object('after',cur.after_id,'scheduled',true),timeout_milliseconds:=60000);
end $$;
select cron.schedule('billing-reconcile','*/10 * * * *','select billing_private.tick()');
