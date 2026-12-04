-- Synthetic fixture. Caller MUST wrap the entire file in BEGIN / ROLLBACK.
do $$
declare uid uuid:=gen_random_uuid(); token text; order_result jsonb; oid uuid; n int; payload jsonb;
begin
 insert into auth.users(id,email,created_at) values(uid,uid::text||'@gmail.com',clock_timestamp());
 perform set_config('request.jwt.claim.sub',uid::text,true);
 update public.feature_flags set is_active=true where name in('product_analytics','onboarding_v1','premium_checkout');
 token:=public.product_ingest('accept',null,null,'[]')->>'token';
 payload:=jsonb_build_array(jsonb_build_object('id',gen_random_uuid(),'name','landing_viewed','properties',jsonb_build_object('campaign','school'),'release','1.0.12','platform','web'));
 perform public.product_ingest('batch',null,token,payload);perform public.product_ingest('batch',null,token,payload);
 token:=public.product_ingest('link',uid,token,'[]')->>'token';
 select count(*) into n from public.my_product_data();if n<>2 then raise exception 'visit + first login expected: %',n;end if;
 if not (public.my_onboarding()->>'eligible')::boolean then raise exception 'onboarding cutoff';end if;
 perform public.save_my_onboarding('completed',4);perform public.save_my_onboarding('in_progress',1);
 if public.my_onboarding()->>'state'<>'completed' then raise exception 'reopened';end if;
 order_result:=public.billing_command('open',uid,'{"plan":"six_month_pass","origin":"profile","site":"https://example.test"}');
 oid:=(order_result->>'id')::uuid;
 if public.billing_command('open',uid,'{"plan":"six_month_pass","origin":"profile","site":"https://example.test"}')->>'id'<>oid::text then raise exception 'duplicate checkout';end if;
 perform public.billing_command('session',uid,jsonb_build_object('order',oid,'session','cs_fixture_'||uid));
 payload:=jsonb_build_object('generation',0,'event','evt_fixture_'||uid,'order',oid,'payment','pi_fixture_'||uid,'charge','ch_fixture_'||uid,'start',now(),'blocked',false,'partial',false);
 perform public.billing_command('apply',uid,payload);perform public.billing_command('apply',uid,payload);
 if not public.is_premium() or not (public.my_premium_status()->>'ai_allowed')::boolean then raise exception 'entitlement';end if;
 select count(*) into n from billing_private.periods where order_id=oid;if n<>1 then raise exception 'duplicate grant';end if;
 perform public.billing_command('apply',uid,payload||jsonb_build_object('event','refund_'||uid,'blocked',true));
 if public.is_premium() then raise exception 'refund';end if;
 update public.profiles set has_ai=true where id=uid;
 if not (public.my_premium_status()->>'ai_allowed')::boolean then raise exception 'manual AI';end if;
 perform public.product_ingest('revoke',uid,token,'[]');if exists(select from public.my_product_data()) then raise exception 'revocation';end if;
 if has_function_privilege('authenticated','public.billing_command(text,uuid,jsonb)','execute') or
 has_function_privilege('anon','public.product_ingest(text,uuid,text,jsonb)','execute') then raise exception 'acl';end if;
end $$;
