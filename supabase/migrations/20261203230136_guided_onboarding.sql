create schema onboarding_private;
revoke all on schema onboarding_private from public,anon,authenticated;
create table onboarding_private.rollouts(version int primary key,activated_at timestamptz not null default now());
create table onboarding_private.progress(
 account uuid references auth.users on delete cascade, version int not null, state text not null check(state in('in_progress','skipped','completed')),
 step int not null check(step between 1 and 4),updated_at timestamptz not null default now(),primary key(account,version)
);
create function onboarding_private.activate() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.name='onboarding_v1' and new.is_active then insert into onboarding_private.rollouts(version) values(1) on conflict do nothing; end if;
 return new;
end $$;
create trigger first_onboarding_activation after insert or update on public.feature_flags for each row execute function onboarding_private.activate();
insert into public.feature_flags(name,is_active) values('onboarding_v1',false);
create function public.my_onboarding() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('eligible',exists(select from onboarding_private.rollouts r, public.feature_flags f where
 f.name='onboarding_v1' and f.is_active and r.version=1 and u.created_at>=r.activated_at) and coalesce(p.state,'in_progress')='in_progress',
 'step',coalesce(p.step,1),'state',p.state)
 from auth.users u left join onboarding_private.progress p on p.account=u.id and p.version=1 where u.id=auth.uid()
$$;
create function public.save_my_onboarding(new_state text,new_step int) returns void language plpgsql security definer set search_path='' as $$
begin
 insert into onboarding_private.progress(account,version,state,step) values(auth.uid(),1,new_state,new_step)
 on conflict(account,version) do update set state=excluded.state,step=excluded.step,updated_at=now()
 where onboarding_private.progress.state='in_progress';
end $$;
revoke all on function public.my_onboarding(),public.save_my_onboarding(text,int) from public,anon;
grant execute on function public.my_onboarding(),public.save_my_onboarding(text,int) to authenticated;
