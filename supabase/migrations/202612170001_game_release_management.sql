-- Apply explicitly to the Play Amplified Supabase project after review.
create table if not exists public.pa_game_releases (
  game_id text primary key,
  policy jsonb not null,
  revision integer not null check (revision > 0),
  updated_by uuid not null,
  updated_at timestamptz not null default now()
);
create table if not exists public.pa_game_release_audit (
  id bigint generated always as identity primary key,
  game_id text not null,
  revision integer not null,
  previous_policy jsonb,
  new_policy jsonb not null,
  actor_id uuid not null,
  changed_at timestamptz not null default now(),
  unique(game_id, revision)
);
alter table public.pa_game_releases enable row level security;
alter table public.pa_game_release_audit enable row level security;
revoke all on public.pa_game_releases, public.pa_game_release_audit from anon, authenticated;
revoke all on public.pa_game_release_audit from service_role;
grant select, insert, update on public.pa_game_releases to service_role;
grant select, insert on public.pa_game_release_audit to service_role;
grant usage, select on sequence public.pa_game_release_audit_id_seq to service_role;

create or replace function public.pa_update_game_release(
  p_game_id text, p_policy jsonb, p_expected_revision integer, p_actor uuid, p_default jsonb
) returns integer language plpgsql security definer set search_path = public, pg_temp as $$
declare old_row public.pa_game_releases%rowtype; next_revision integer; saved_policy jsonb;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_game_id, 0));
  select * into old_row from public.pa_game_releases where game_id = p_game_id;
  if coalesce(old_row.revision, 0) <> p_expected_revision then
    raise exception 'release revision conflict' using errcode = '40001';
  end if;
  next_revision := coalesce(old_row.revision, 0) + 1;
  saved_policy := jsonb_set(p_policy, '{revision}', to_jsonb(next_revision));
  insert into public.pa_game_releases(game_id, policy, revision, updated_by)
    values(p_game_id, saved_policy, next_revision, p_actor)
    on conflict (game_id) do update set policy=excluded.policy, revision=excluded.revision,
      updated_by=excluded.updated_by, updated_at=now();
  insert into public.pa_game_release_audit(game_id, revision, previous_policy, new_policy, actor_id)
    values(p_game_id, next_revision, coalesce(old_row.policy, p_default), saved_policy, p_actor);
  return next_revision;
end $$;
revoke all on function public.pa_update_game_release(text,jsonb,integer,uuid,jsonb) from public, anon, authenticated;
grant execute on function public.pa_update_game_release(text,jsonb,integer,uuid,jsonb) to service_role;
