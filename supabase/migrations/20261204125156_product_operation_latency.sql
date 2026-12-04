create or replace function public.product_ops_report(days int)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if days is null or days not in (7, 28)
     or not exists (select from product_private.admins where account = auth.uid())
  then raise exception 'forbidden'; end if;

  return (select coalesce(jsonb_agg(to_jsonb(summary) order by operation), '[]'::jsonb) from (
    select operation, sum(total) as total, coalesce(sum(total) filter (where code >= 400),0) as failed,
      round(100.0 * coalesce(sum(total) filter (where code >= 400),0) / sum(total),1) as percent_failed,
      coalesce(sum(total) filter (where latency = 'lt1s'),0) as lt1s,
      coalesce(sum(total) filter (where latency = 'lt5s'),0) as lt5s,
      coalesce(sum(total) filter (where latency = 'gte5s'),0) as gte5s, max(hour) as latest
    from product_private.operations where hour >= now() - make_interval(days => days)
    group by operation
  ) summary);
end $$;
