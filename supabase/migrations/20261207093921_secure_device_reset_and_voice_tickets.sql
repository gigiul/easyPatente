-- Administrative reset is server-only. Self-service unlink_device remains available.
revoke all on function public.reset_device_association(uuid) from public, anon, authenticated;
grant execute on function public.reset_device_association(uuid) to service_role;
alter function public.reset_device_association(uuid) set search_path = '';

create schema if not exists voice_private;
revoke all on schema voice_private from public, anon, authenticated;
create table voice_private.tickets (
  account uuid primary key references auth.users(id) on delete cascade,
  digest text not null unique,
  expires_at timestamptz not null
);
alter table voice_private.tickets enable row level security;
revoke all on voice_private.tickets from public, anon, authenticated;

-- Only the trusted Edge Function supplies the authenticated account and hash.
-- One outstanding ticket per account bounds storage and invalidates abandoned tickets.
create function public.issue_voice_ticket(account_id uuid, ticket_digest text)
returns void language sql security definer set search_path = '' as $$
  insert into voice_private.tickets(account, digest, expires_at)
  values (account_id, ticket_digest, clock_timestamp() + interval '60 seconds')
  on conflict (account) do update set digest = excluded.digest, expires_at = excluded.expires_at;
$$;

-- DELETE RETURNING consumes atomically, including across concurrent Edge instances.
create function public.consume_voice_ticket(ticket_digest text)
returns uuid language sql security definer set search_path = '' as $$
  delete from voice_private.tickets
  where digest = ticket_digest and expires_at > clock_timestamp()
  returning account;
$$;
revoke all on function public.issue_voice_ticket(uuid, text) from public, anon, authenticated;
revoke all on function public.consume_voice_ticket(text) from public, anon, authenticated;
grant execute on function public.issue_voice_ticket(uuid, text) to service_role;
grant execute on function public.consume_voice_ticket(text) to service_role;
