-- Disposable accounts; every test and all data changes roll back.
begin;
select set_config('qa.language.account',gen_random_uuid()::text,true);
select set_config('qa.language.other',gen_random_uuid()::text,true);
insert into auth.users(id,email,created_at)
select current_setting(k)::uuid,current_setting(k)||'@gmail.com',now()
from unnest(array['qa.language.account','qa.language.other']) k;
select set_config('request.jwt.claim.sub',current_setting('qa.language.account'),true);
set local role authenticated;
do $$
declare affected int;
begin
  update public.profiles set lang_primary='es',lang_secondary='it',onboarding_language_confirmed=true
  where id=current_setting('qa.language.account')::uuid;
  get diagnostics affected=row_count;
  if affected<>1 or not exists(select from public.profiles where id=auth.uid()
    and lang_primary='es' and lang_secondary='it' and onboarding_language_confirmed) then
    raise exception 'language confirmation did not persist atomically';
  end if;
  update public.profiles set lang_primary='bn',onboarding_language_confirmed=true
  where id=current_setting('qa.language.other')::uuid;
  get diagnostics affected=row_count;
  if affected<>0 then raise exception 'cross-account profile update allowed'; end if;
  if exists(select from public.profiles where id=current_setting('qa.language.other')::uuid) then
    raise exception 'cross-account profile readable';
  end if;
  begin
    update public.profiles set is_premium=true where id=auth.uid();
    raise exception 'premium escalation allowed';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.profiles set lang_primary='not_an_active_language',onboarding_language_confirmed=true where id=auth.uid();
    raise exception 'invalid language accepted';
  exception when insufficient_privilege or foreign_key_violation then null;
  end;
  if not exists(select from public.profiles where id=auth.uid() and lang_primary='es'
      and lang_secondary='it' and onboarding_language_confirmed) then
    raise exception 'failed update modified confirmed preferences';
  end if;
end $$;
reset role;
rollback;
