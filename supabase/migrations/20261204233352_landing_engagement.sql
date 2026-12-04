-- Include consenting visitors who interacted with the public landing.
create or replace function public.product_dashboard(days int default 7, client_platform text default 'all', client_release text default 'all') returns jsonb
language plpgsql security definer set search_path='' as $$
declare report jsonb;since_at timestamptz:=now()-make_interval(days=>days);
begin
 if days not in(7,28) or not exists(select from product_private.admins where account=auth.uid()) then raise exception 'forbidden';end if;
 if client_platform not in ('all','web','ios','android') or client_release not in('all','current') then raise exception 'filter';end if;
 -- Attribute server confirmations through the selected client cohort; keep the numerator
 -- and denominator on the same subjects. Offer only preconfigured release buckets.
 with profiles as (
 select distinct subject from product_private.events where received>=since_at-interval '7 days'
 and (client_platform='all' or platform=client_platform)
 and (client_release='all' or release='1.0.12')),
 e as (select ev.* from product_private.events ev join profiles using(subject) where received>=since_at-interval '7 days'),
 firsts as (select subject,min(received) filter(where name='landing_viewed') landing,
 min(received) filter(where name='first_login') login from e group by subject),
 paths as(select f.*,a.started,a.accepted,(select min(received) from e where subject=f.subject and name='practice_completed' and received between f.login and f.login+interval '7 days') completed
 from firsts f left join lateral(select min(received) filter(where name='signup_started') started,min(received) filter(where name='signup_accepted') accepted
 from e where subject=f.subject and received>=f.landing)a on true),
 funnel as(select count(*) filter(where landing>=since_at) visits,
 count(*) filter(where landing>=since_at and started>=landing) starts,
 count(*) filter(where landing>=since_at and accepted>=started) signups,
 count(*) filter(where landing>=since_at and login>=accepted and accepted>=started) logins,
 count(*) filter(where login between since_at-interval '7 days' and now()-interval '7 days') mature,
 count(*) filter(where login between since_at-interval '7 days' and now()-interval '7 days' and completed is not null) activated from paths),
 returns as(select d,p.subject,exists(select from e where subject=p.subject and name in
 ('feature_opened','practice_started','practice_completed','exam_started','exam_completed') and
 (received at time zone 'Europe/Rome')::date=(login at time zone 'Europe/Rome')::date+d) returned
 from paths p cross join(values(1),(7)) t(d) where (login at time zone 'Europe/Rome')::date+d between
 (since_at at time zone 'Europe/Rome')::date and (now() at time zone 'Europe/Rome')::date-1),
 offers as(select distinct on(subject,props->>'entry_point') subject,props->>'entry_point' origin,received seen
 from e where name='premium_cta_viewed' and received between since_at-interval '7 days' and now()-interval '7 days'
 order by subject,props->>'entry_point',received),
 sales as(select o.*,clicked,created,paid from offers o
 left join lateral(select min(received) clicked from e where subject=o.subject and props->>'entry_point'=origin and name='premium_cta_clicked' and received>=seen) c on true
 left join lateral(select min(received) created from e where subject=o.subject and props->>'entry_point'=origin and name='checkout_created' and received>=clicked) ord on true
 left join lateral(select min(received) paid from e where subject=o.subject and props->>'entry_point'=origin and name='purchase_confirmed' and props->>'kind'='first' and received between created and seen+interval '7 days') pay on true),
 metrics(section,key,n,base) as(
 select 'acquisition',key,n,b from funnel cross join lateral(values('landing',visits,null::bigint),('signup_started',starts,visits),('signup_accepted',signups,starts),('first_login',logins,signups),('activation_7d',activated,mature)) v(key,n,b)
 union all select 'acquisition','source/'||coalesce(props->>'campaign','unknown'),count(distinct subject),null from e where name='landing_viewed' and received>=since_at group by props->>'campaign'
 union all select 'landing',props->>'action',count(distinct subject),null from e where name='landing_action' and received>=since_at group by props->>'action'
 union all select 'retention','D'||d,count(*) filter(where returned),count(*) from returns group by d
 union all select 'usage',props->>'feature',count(distinct subject),null from e where received>=since_at and name='feature_opened' group by props->>'feature'
 union all select 'tutorial',concat_ws('/',name,props->>'entry_point',props->>'step'),count(distinct subject),null from e where name like 'tutorial_%' and received>=since_at group by name,props->>'entry_point',props->>'step'
 union all select 'conversion',origin||'/'||v.key,count(*) filter(where ok),count(*) filter(where eligible)
 from sales cross join lateral(values('view',true,true),('click',clicked<=seen+interval '7 days',true),
 ('checkout',created<=seen+interval '7 days',clicked<=seen+interval '7 days'),('paid',paid is not null,created<=seen+interval '7 days'))v(key,ok,eligible) group by origin,v.key
 union all select 'conversion',concat_ws('/',name,props->>'plan',props->>'kind'),count(distinct subject),null from e where name in('purchase_confirmed','checkout_created') and received>=since_at group by name,props->>'plan',props->>'kind'
 union all select 'reliability',concat_ws('/',props->>'operation',props->>'result',platform,release),count(*),null from e where name='operation_result' and received>=since_at
 group by props->>'operation',props->>'result',platform,release having count(distinct subject)>=5)
 select jsonb_build_object('metrics',coalesce(jsonb_agg(to_jsonb(metrics) order by section,key) filter(where n>=5 and (base is null or base=n or base-n>=5)),'[]'),
 'enabled',(select is_active from public.feature_flags where name='product_analytics'),
 'quota_exhausted',exists(select from product_private.quota where bucket='events' and period=date_trunc('day',now()) and used>=19980),
 'latest',(select date_trunc('hour',max(received)) from e)) into report from metrics;
 return report;
end $$;
