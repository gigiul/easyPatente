create schema product_private;
revoke all on schema product_private from public, anon, authenticated;
insert into public.feature_flags(name,is_active) values ('product_analytics',false),('operational_metrics',false);
create table product_private.subjects (
 id uuid primary key default gen_random_uuid(), account uuid unique references auth.users on delete cascade,
 allowed boolean not null default true, notice text not null default 'v1', decided_at timestamptz not null default now()
);
create table product_private.credentials (
 digest text primary key, subject uuid not null references product_private.subjects on delete cascade,
 expires timestamptz not null default now()+interval '7 days'
);
create table product_private.events (
 id uuid primary key, subject uuid not null references product_private.subjects on delete cascade,
 name text not null, props jsonb not null, platform text not null, release text not null,
 received timestamptz not null default now()
);
create index on product_private.events(subject,received);
create index on product_private.events(received);
create unique index telemetry_first_login on product_private.events(subject) where name='first_login';
create table product_private.admins(account uuid primary key references auth.users on delete cascade);
create table product_private.quota(bucket text, period timestamptz, used int not null, primary key(bucket,period));
create function product_private.spend(k text,t timestamptz,n int,cap int) returns void language plpgsql as $$
begin
 insert into product_private.quota values(k,t,n) on conflict(bucket,period) do update
 set used=product_private.quota.used+excluded.used where product_private.quota.used+excluded.used<=cap;
 if not found then raise exception 'quota'; end if;
end $$;

-- Only the Edge Function may provide an authenticated account or validated batch.
create function public.product_ingest(action text, account_id uuid, token text, batch jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare s product_private.subjects; owner_row product_private.subjects;
 h text:=encode(sha256(convert_to(token,'UTF8')),'hex'); item jsonb; enabled boolean;
begin
 select is_active into enabled from public.feature_flags where name='product_analytics';
 if account_id is not null then perform pg_advisory_xact_lock(hashtextextended(account_id::text,0)); end if;
 if action='status' then
   select * into owner_row from product_private.subjects where account=account_id;
   return jsonb_build_object('allowed',owner_row.allowed);
 end if;
 if token is not null then
   select p.* into s from product_private.credentials c join product_private.subjects p on p.id=c.subject
    where c.digest=h and (c.expires>now() or action='revoke') for update of p;
   if s.account is not null and s.account is distinct from account_id then raise exception 'credential'; end if;
 end if;
 if action='revoke' then
   if account_id is not null then
     insert into product_private.subjects(account,allowed) values(account_id,false)
      on conflict(account) do update set allowed=false,decided_at=now() returning * into owner_row;
     delete from product_private.events where subject=owner_row.id;
     delete from product_private.credentials where subject=owner_row.id;
   end if;
   if s.id is not null and s.account is null then delete from product_private.subjects where id=s.id; end if;
   return '{}'::jsonb;
 end if;
 if enabled is not true then raise exception 'disabled'; end if;
 if action in ('accept','link') then
   perform product_private.spend('issue',date_trunc('hour',now()),1,300);
   if action='link' and (s.id is null or account_id is null) then raise exception 'credential'; end if;
   if account_id is not null then
     select * into owner_row from product_private.subjects where account=account_id for update;
     if owner_row.allowed=false and action='link' then return '{"allowed":false}'; end if;
   end if;
   if owner_row.id is not null then
     if s.id is not null and s.id<>owner_row.id then
       update product_private.events set subject=owner_row.id where subject=s.id and name<>'first_login';
       delete from product_private.subjects where id=s.id;
     end if;
     update product_private.subjects set allowed=true,decided_at=case when allowed then decided_at else now() end where id=owner_row.id returning * into s;
   elsif s.id is null then
     insert into product_private.subjects(account) values(account_id) returning * into s;
   elsif account_id is not null then update product_private.subjects set account=account_id where id=s.id;
   end if;
   token:=gen_random_uuid()::text||gen_random_uuid()::text;
   insert into product_private.credentials(digest,subject) values(encode(sha256(convert_to(token,'UTF8')),'hex'),s.id);
   if action='link' then delete from product_private.credentials where digest=h; end if;
   if account_id is not null and exists(select 1 from auth.users where id=account_id and created_at>=now()-interval '7 days') then
     insert into product_private.events(id,subject,name,props,platform,release) values(gen_random_uuid(),s.id,'first_login','{}','server','server') on conflict do nothing;
   end if;
   return jsonb_build_object('token',token,'allowed',true);
 end if;
 if action<>'batch' or s.id is null or not s.allowed or s.account is distinct from account_id then raise exception 'credential'; end if;
 perform product_private.spend(s.id::text,date_trunc('minute',now()),jsonb_array_length(batch),120);
 perform product_private.spend('events',date_trunc('day',now()),jsonb_array_length(batch),20000);
 for item in select value from jsonb_array_elements(batch) loop
   insert into product_private.events(id,subject,name,props,platform,release) values
    ((item->>'id')::uuid,s.id,item->>'name',item->'properties',item->>'platform',item->>'release') on conflict do nothing;
 end loop;
 return '{}'::jsonb;
end $$;
revoke all on function public.product_ingest(text,uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.product_ingest(text,uuid,text,jsonb) to service_role;
create function public.product_dashboard(days int default 7) returns jsonb
language plpgsql security definer set search_path='' as $$
declare report jsonb;
begin
 if days not in(7,28) or not exists(select 1 from product_private.admins where account=auth.uid()) then raise exception 'forbidden'; end if;
 with e as (select * from product_private.events where received>=now()-make_interval(days=>days)),
 people as (select subject,min(received) filter(where name='landing_viewed') landing,
 min(received) filter(where name='signup_accepted') signup,min(received) filter(where name='first_login') login,
 min(received) filter(where name='premium_cta_viewed') impression,min(received) filter(where name='premium_cta_clicked') click,
 min(received) filter(where name='checkout_created') checkout from e group by subject),
 metrics as (
 select 'acquisition' section,v.key,count(*)::bigint n from people p cross join lateral (values
 ('landing',landing is not null),('signup',signup>=landing),('login',login>=signup and signup>=landing),
 ('activation_7d',login>=signup and signup>=landing and login<=now()-interval '7 days' and exists
 (select from e where subject=p.subject and name='practice_completed' and received between login and login+interval '7 days'))) v(key,ok) where ok group by key
 union all select 'conversion',v.key,count(*) from people p cross join lateral(values
 ('impression',impression is not null),('click',click>=impression),('checkout',checkout>=click and click>=impression),
 ('purchase',checkout>=click and click>=impression and exists(select from e where subject=p.subject and name='purchase_confirmed'
 and props->>'kind'='first' and received between checkout and impression+interval '7 days'))) v(key,ok) where ok group by key
 union all select 'usage',props->>'feature',count(distinct subject) from e where name='feature_opened' group by props->>'feature'
 union all select 'retention','D'||d,count(*) from people p cross join (values(1),(7)) t(d)
 where (login at time zone 'Europe/Rome')::date+d < (now() at time zone 'Europe/Rome')::date and exists(select from e where subject=p.subject
 and name in ('feature_opened','practice_started','practice_completed','exam_started','exam_completed') and
 (received at time zone 'Europe/Rome')::date=(login at time zone 'Europe/Rome')::date+d) group by d
 union all select 'reliability',concat_ws('/',props->>'operation',props->>'result',platform,release),count(*) from e where name='operation_result'
 group by props->>'operation',props->>'result',platform,release having count(distinct subject)>=5)
 select jsonb_build_object('metrics',coalesce(jsonb_agg(to_jsonb(metrics) order by section,key) filter(where n>=5),'[]'),
 'enabled',(select is_active from public.feature_flags where name='product_analytics'),
 'latest',(select date_trunc('hour',max(received)) from e)) into report from metrics;
 return report;
end $$;
revoke all on function public.product_dashboard(int) from public,anon;
grant execute on function public.product_dashboard(int) to authenticated;
create function public.my_product_data() returns setof jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('name',e.name,'properties',e.props,'received',e.received)
 from product_private.events e join product_private.subjects s on s.id=e.subject where s.account=auth.uid()
$$;
revoke all on function public.my_product_data() from public,anon;
grant execute on function public.my_product_data() to authenticated;
create function product_private.cleanup() returns void language plpgsql set search_path='' as $$
begin
 delete from product_private.events where received<now()-interval '30 days';
 delete from product_private.credentials where expires<now()-interval '30 days';
 delete from product_private.subjects s where account is null and not exists(select from product_private.credentials c where c.subject=s.id);
 delete from product_private.quota where period<now()-interval '2 days';
end $$;
create extension if not exists pg_cron;
select cron.schedule('product-retention','17 2 * * *','select product_private.cleanup()');
create table product_private.operations (
 hour timestamptz, operation text, code int, latency text, total bigint not null default 1,
 primary key(hour,operation,code,latency)
);
create function public.product_operation(op text,status_code int,elapsed_ms int) returns void language sql
 security definer set search_path='' as $$
 insert into product_private.operations select date_trunc('hour',now()),op,status_code,
 case when elapsed_ms<1000 then 'lt1s' when elapsed_ms<5000 then 'lt5s' else 'gte5s' end,1
 where exists(select from public.feature_flags where name='operational_metrics' and is_active)
 and op in('chat','live','explain','checkout','webhook')
 on conflict(hour,operation,code,latency) do update set total=product_private.operations.total+1
$$;
revoke all on function public.product_operation(text,int,int) from public,anon,authenticated;
grant execute on function public.product_operation(text,int,int) to service_role;
select cron.schedule('operation-retention','22 2 * * *',$job$delete from product_private.operations where hour<now()-interval '30 days'$job$);
create table product_private.daily (
 day date, name text, subjects int not null check(subjects>=5), primary key(day,name)
);
create function product_private.daily_report() returns void language plpgsql set search_path='' as $$
begin
 insert into product_private.daily
 select (received at time zone 'Europe/Rome')::date,name,count(distinct subject)
 from product_private.events where received>=now()-interval '2 days'
 and (received at time zone 'Europe/Rome')::date<(now() at time zone 'Europe/Rome')::date
 group by 1,2 having count(distinct subject)>=5
 on conflict(day,name) do update set subjects=excluded.subjects;
 delete from product_private.daily where day<current_date-interval '12 months';
end $$;
select cron.schedule('product-daily','10 2 * * *','select product_private.daily_report()');
create function public.product_ops_report(days int) returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if days not in(7,28) or not exists(select from product_private.admins where account=auth.uid()) then raise exception 'forbidden';end if;
 return (select coalesce(jsonb_agg(to_jsonb(x)),'[]') from (
 select operation,sum(total) as total,sum(case when code>=400 then total else 0 end) as failed,
 round(100.0*sum(case when code>=400 then total else 0 end)/sum(total),1) as percent_failed
 from product_private.operations where hour>=now()-make_interval(days=>days) group by operation order by operation)x);
end $$;
revoke all on function public.product_ops_report(int) from public,anon;
grant execute on function public.product_ops_report(int) to authenticated;
