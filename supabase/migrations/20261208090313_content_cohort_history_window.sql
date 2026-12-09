-- Leave seven days of retained lookback before every entry cohort.
-- With 30-day retention and seven-day maturity, 28-day reports cover at most 16 mature entry days.
create or replace function product_private.content_metrics(days int, client_platform text, client_release text)
returns table(section text,key text,n bigint,base bigint)
language sql stable set search_path='' as $$
 with recursive entries as (
   select id,subject,received,props,platform,release from product_private.events
   where name='content_viewed' and received>=now()-interval '30 days'
     and props->>'article_id' in ('stop','study_spanish','rain_distance','review_errors')
     and props->>'language' in ('it','es')
 ), first_entry as (
   select distinct on(subject) * from entries order by subject,received,id
 ), journeys as (
   select * from first_entry
   union all
   select next_entry.* from journeys j cross join lateral (
     select e.* from entries e where e.subject=j.subject and e.received>=j.received+interval '7 days'
     order by e.received,e.id limit 1
   )next_entry
 ), mature as (
   select * from journeys where received>=greatest(now()-make_interval(days=>days+7),now()-interval '23 days')
     and received<=now()-interval '7 days'
     and (client_platform='all' or platform=client_platform) and (client_release='all' or release='1.0.12')
 ), paths as (
   select j.*,c.clicked,s.signed_up,l.logged_in,q.completed from mature j
   left join lateral(select min(e.received) clicked from product_private.events e
     where e.subject=j.subject and e.name='content_cta_clicked'
       and e.received between j.received and j.received+interval '7 days')c on true
   left join lateral(select min(e.received) signed_up from product_private.events e
     where e.subject=j.subject and e.name='signup_accepted' and e.received between c.clicked and j.received+interval '7 days')s on true
   left join lateral(select min(e.received) logged_in from product_private.events e
     where e.subject=j.subject and e.name='first_login' and s.signed_up is not null and e.received between j.received and j.received+interval '7 days')l on true
   left join lateral(select min(e.received) completed from product_private.events e
     where e.subject=j.subject and e.name='practice_completed' and e.received between l.logged_in and j.received+interval '7 days')q on true
 ), outcomes as (
   select p.*,v.stage,v.ok,v.eligible from paths p cross join lateral(values
     ('view',true,true),('click',clicked is not null,true),('signup',signed_up is not null,clicked is not null),
     ('login',logged_in is not null,signed_up is not null),('practice',completed is not null,logged_in is not null)
   )v(stage,ok,eligible)
 ), totals as (
   select 'content'::text section,concat_ws('/',props->>'article_id',props->>'language',stage) key,
     count(distinct subject) filter(where ok) n,count(distinct subject) filter(where eligible) base
   from outcomes group by props->>'article_id',props->>'language',stage
   union all
   select 'content_sources',concat_ws('/',props->>'article_id',props->>'language',coalesce(props->>'source','direct_unknown')),
     count(distinct subject),null::bigint from mature group by props->>'article_id',props->>'language',props->>'source'
   union all
   select 'content_activity',concat_ws('/',props->>'article_id',props->>'language',case when name='content_viewed' then 'view' else 'click' end),
     count(distinct subject),null::bigint from product_private.events
   where name in ('content_viewed','content_cta_clicked') and received>=now()-make_interval(days=>days)
     and props->>'article_id' in ('stop','study_spanish','rain_distance','review_errors') and props->>'language' in ('it','es')
     and (client_platform='all' or platform=client_platform) and (client_release='all' or release='1.0.12')
   group by props->>'article_id',props->>'language',name
 ) select * from totals where n>=5 and (base is null or base=n or base-n>=5)
$$;
revoke all on function product_private.content_metrics(int,text,text) from public,anon,authenticated;
