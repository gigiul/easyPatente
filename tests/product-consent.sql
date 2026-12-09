-- Exercise the consent transaction and the seven-day tutorial cohort on a disposable DB.
begin;
do $$
declare
  account_id uuid := gen_random_uuid();
  visitor_id uuid;
  visitor_token text;
  result jsonb;
  step_row jsonb;
begin
  insert into auth.users(id, email, created_at) values(account_id, account_id::text || '@gmail.com', now());
  perform set_config('request.jwt.claim.sub', account_id::text, true);
  update public.feature_flags set is_active = true where name = 'product_analytics';
  visitor_token := public.product_ingest('accept', null, null, '[]')->>'token';
  select subject into strict visitor_id from product_private.credentials
    where digest = encode(sha256(convert_to(visitor_token,'UTF8')), 'hex');
  perform public.refuse_my_product_metrics(visitor_token);
  if exists(select from product_private.subjects where id = visitor_id) or
     public.my_product_preference() is distinct from false then raise exception 'revocation failed'; end if;

  begin
    perform public.product_tutorial_dropoff(7);
    raise exception 'missing admin check';
  exception when raise_exception then
    if sqlerrm <> 'forbidden' then raise; end if;
  end;
  insert into product_private.admins values(account_id);
  insert into product_private.operations values (date_trunc('hour',now()), 'fixture', 200, 'lt1s', 3),
    (date_trunc('hour',now()), 'fixture', 503, 'gte5s', 1);
  select value into step_row from jsonb_array_elements(public.product_ops_report(7))
    where value->>'operation' = 'fixture';
  if not coalesce(step_row @> '{"total":4,"failed":1,"percent_failed":25,"lt1s":3,"lt5s":0,"gte5s":1}',false)
    then raise exception 'unexpected operation report %', step_row; end if;
  for i in 1..15 loop
    insert into product_private.subjects default values returning id into visitor_id;
    insert into product_private.events values(gen_random_uuid(), visitor_id, 'tutorial_step_viewed',
      '{"step":"4","entry_point":"first_run"}', 'web', '1.0.12', now()-interval '9 days');
    if i <= 10 then
      insert into product_private.events values(gen_random_uuid(), visitor_id,
        case when i <= 5 then 'tutorial_completed' else 'tutorial_skipped' end,
        '{"entry_point":"first_run"}', 'web', '1.0.12', now()-interval '8 days');
    end if;
  end loop;
  result := public.product_tutorial_dropoff(7);
  select value into step_row from jsonb_array_elements(result) where value->>'step' = '4';
  if step_row is distinct from '{"step":4,"base":15,"skips":5,"abandoned":5}'::jsonb then
    raise exception 'unexpected tutorial cohort %', step_row;
  end if;
end $$;
rollback;
