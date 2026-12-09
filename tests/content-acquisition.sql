begin;
do $$
declare s uuid; a uuid:=gen_random_uuid();r jsonb;x jsonb; t timestamptz:=now()-interval '10 days';
begin
 insert into auth.users(id,email,created_at)values(a,a::text||'@gmail.com',now());
 perform set_config('request.jwt.claim.sub',a::text,true);
 begin perform public.product_dashboard(7,'all','all');raise exception 'missing admin check';exception when raise_exception then if sqlerrm<>'forbidden' then raise;end if;end;
 insert into product_private.admins values(a);
 for i in 1..20 loop
  insert into product_private.subjects default values returning id into s;
  insert into product_private.events values(gen_random_uuid(),s,'content_viewed','{"article_id":"stop","language":"es","source":"search_referral","campaign":"unknown"}','web','1.0.12',t);
  -- Retry/navigation duplicates count one person. Another guide is an interaction, not another attribution.
  insert into product_private.events values(gen_random_uuid(),s,'content_viewed','{"article_id":"stop","language":"es","source":"direct_unknown","campaign":"unknown"}','web','1.0.12',t+interval '1 minute');
  insert into product_private.events values(gen_random_uuid(),s,'content_viewed','{"article_id":"review_errors","language":"es","source":"direct_unknown","campaign":"unknown"}','web','1.0.12',t+interval '2 minutes');
  insert into product_private.events values(gen_random_uuid(),s,'content_viewed','{"article_id":"review_errors","language":"es","source":"direct_unknown","campaign":"unknown"}','android','1.0.12',t+interval '3 minutes');
  if i<=15 then insert into product_private.events values(gen_random_uuid(),s,'content_cta_clicked','{"article_id":"review_errors","language":"es","destination":"landing"}','web','1.0.12',t+interval '3 minutes');end if;
  if i<=10 then
   -- Auth can confirm login before the client signup-success packet arrives.
   insert into product_private.events values(gen_random_uuid(),s,'first_login','{}','server','server',t+interval '4 minutes');
   insert into product_private.events values(gen_random_uuid(),s,'signup_accepted','{}','web','1.0.12',t+interval '5 minutes');
  end if;
  if i<=5 then insert into product_private.events values(gen_random_uuid(),s,'practice_completed','{}','web','1.0.12',t+interval '1 day');end if;
 end loop;
 r:=public.product_dashboard(7,'web','current');
 select value into x from jsonb_array_elements(r->'metrics')where value->>'section'='content' and value->>'key'='stop/es/view';
 if (x->>'n')::int is distinct from 20 then raise exception 'view deduplication: %',x;end if;
 select value into x from jsonb_array_elements(r->'metrics')where value->>'section'='content' and value->>'key'='stop/es/practice';
 if (x->>'n')::int is distinct from 5 or (x->>'base')::int is distinct from 10 then raise exception 'guide activation: %',x;end if;
 if exists(select from jsonb_array_elements(r->'metrics')v where v->>'section'='content' and v->>'key' like 'review_errors/%') then raise exception 'second guide stole attribution';end if;
 if exists(select from product_private.content_metrics(7,'android','current')m where m.section='content')then raise exception 'another device stole first touch';end if;
 -- A new seven-day window may attribute to a new guide. Immature windows are excluded.
 insert into product_private.events values(gen_random_uuid(),s,'content_viewed','{"article_id":"rain_distance","language":"es","source":"direct_unknown","campaign":"unknown"}','web','1.0.12',now());
 if exists(select from product_private.content_metrics(7,'web','current')m where m.section='content' and m.key like 'rain_distance/%')then raise exception 'immature cohort included';end if;
 delete from product_private.subjects where id=s;
 if exists(select from product_private.events where subject=s)then raise exception 'cascade deletion failed';end if;
end $$;

-- Token/account linking, expiry and erasure exercise the same existing ingest path.
do $$
declare a uuid:=gen_random_uuid(); visitor uuid; token text; linked text; event_id uuid:=gen_random_uuid();
begin
 insert into auth.users(id,email,created_at)values(a,a::text||'@gmail.com',now());
 update public.feature_flags set is_active=true where name='product_analytics';
 token:=public.product_ingest('accept',null,null,'[]')->>'token';
 select subject into strict visitor from product_private.credentials where digest=encode(sha256(convert_to(token,'UTF8')),'hex');
 perform public.product_ingest('batch',null,token,jsonb_build_array(jsonb_build_object('id',event_id,'name','content_viewed','properties',jsonb_build_object('article_id','stop','language','it','source','campaign','campaign','school'),'platform','web','release','1.0.12')));
 linked:=public.product_ingest('link',a,token,'[]')->>'token';
 if not exists(select from product_private.events e join product_private.subjects s on s.id=e.subject where e.id=event_id and s.account=a)then raise exception 'visitor guide did not survive login link';end if;
 begin
  perform public.product_ingest('batch',null,token,'[]');raise exception 'old token still valid';
 exception when raise_exception then if sqlerrm<>'credential' then raise;end if;end;
 perform public.product_ingest('revoke',a,linked,'[]');
 if exists(select from product_private.events where id=event_id)then raise exception 'revocation left guide history';end if;
 token:=public.product_ingest('accept',null,null,'[]')->>'token';
 update product_private.credentials set expires=now()-interval '1 second' where digest=encode(sha256(convert_to(token,'UTF8')),'hex');
 begin
  perform public.product_ingest('link',a,token,'[]');raise exception 'expired link accepted';
 exception when raise_exception then if sqlerrm<>'credential' then raise;end if;end;
 -- Four consenting visitors must not produce an identifiable small cell.
 for i in 1..4 loop
  insert into product_private.subjects default values returning id into visitor;
  insert into product_private.events values(gen_random_uuid(),visitor,'content_viewed','{"article_id":"study_spanish","language":"it","source":"direct_unknown","campaign":"unknown"}','web','1.0.12',now()-interval '10 days');
 end loop;
 for i in 1..6 loop
  insert into product_private.subjects default values returning id into visitor;
  insert into product_private.events values(gen_random_uuid(),visitor,'content_viewed','{"article_id":"study_spanish","language":"it","source":"direct_unknown","campaign":"unknown"}','web','1.0.12',now()-interval '25 days');
 end loop;
 if exists(select from product_private.content_metrics(7,'all','all')m where m.key like 'study_spanish/it/%')then raise exception 'small segment exposed';end if;
 if exists(select from product_private.content_metrics(28,'all','all')m where m.section='content' and m.key like 'study_spanish/it/%')then raise exception 'cohort without complete retained lookback exposed';end if;
end $$;
rollback;
