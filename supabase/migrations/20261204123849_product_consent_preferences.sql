-- Updating the functional account preference also erases any unlinked visitor history.
create function public.refuse_my_product_metrics(visitor_token text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'account'; end if;
  if visitor_token is not null and length(visitor_token) <> 72 then raise exception 'credential'; end if;
  perform public.product_ingest('revoke', auth.uid(), visitor_token, '[]');
end $$;
revoke all on function public.refuse_my_product_metrics(text) from public, anon;
grant execute on function public.refuse_my_product_metrics(text) to authenticated;

create function public.product_tutorial_dropoff(days int)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if days is null or days not in (7, 28)
     or not exists (select from product_private.admins where account = auth.uid())
  then raise exception 'forbidden'; end if;

  return (
    with first_steps as (
      select subject, (props->>'step')::int as step, min(received) as reached
      from product_private.events
      where name = 'tutorial_step_viewed' and props->>'entry_point' = 'first_run'
      group by subject, (props->>'step')::int
    ), outcomes as (
      select s.step, coalesce(bool_or(e.name = 'tutorial_skipped'), false) as skipped,
        coalesce(bool_or(e.name = 'tutorial_completed' or
          (e.name = 'tutorial_step_viewed' and (e.props->>'step')::int > s.step)), false) as advanced
      from first_steps s left join product_private.events e on e.subject = s.subject
        and e.props->>'entry_point' = 'first_run'
        and e.received between s.reached and s.reached + interval '7 days'
      where s.reached between now() - make_interval(days => least(days + 7, 30)) and now() - interval '7 days'
      group by s.subject, s.step
    ), totals as (
      select step, count(*) as base, count(*) filter (where skipped and not advanced) as skips,
        count(*) filter (where not advanced and not skipped) as abandoned
      from outcomes group by step
    )
    select coalesce(jsonb_agg(to_jsonb(totals) order by step), '[]'::jsonb) from totals
    where base >= 5 and skips not between 1 and 4 and abandoned not between 1 and 4
      and base - skips - abandoned not between 1 and 4
  );
end $$;
revoke all on function public.product_tutorial_dropoff(int) from public, anon;
grant execute on function public.product_tutorial_dropoff(int) to authenticated;
