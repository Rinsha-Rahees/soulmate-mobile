-- Run in the existing Supabase project after preparing the updated clients.
-- This migration retains every existing account, profile, match and message.
-- Set profile-photos to Private in Storage after applying this migration.

begin;

create schema if not exists app_private;
revoke all on schema app_private from public, anon;
grant usage on schema app_private to authenticated;

-- A narrowly scoped, non-exposed function permits profile children and
-- storage policies to check the parent without exposing private columns.
create or replace function app_private.can_view_profile(target_profile_id uuid, photo_path text default null)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select (select auth.uid()) is not null and exists (
    select 1 from public.profiles p
    where p.id = target_profile_id
      and (photo_path is null or split_part(photo_path, '/', 1) = p.user_id::text)
      and (
        p.user_id = (select auth.uid())
        or (
          not p.is_deleted
          and not exists (
            select 1 from public.blocks b
            where (b.blocker_id = (select auth.uid()) and b.blocked_id = p.user_id)
               or (b.blocker_id = p.user_id and b.blocked_id = (select auth.uid()))
          )
        )
      )
  );
$$;
revoke all on function app_private.can_view_profile(uuid, text) from public, anon;
grant execute on function app_private.can_view_profile(uuid, text) to authenticated;

-- This deliberately owner-executed, security-barrier view exposes an explicit
-- field list and checks the requesting user, deletion and both block directions.
-- The actual birth date and income range remain in the owner-only table.
create or replace view public.discoverable_profiles
with (security_barrier = true, security_invoker = false)
as
select
  p.id, p.user_id, p.name,
  extract(year from age(current_date, p.dob))::integer as age,
  p.gender, p.show_me, p.country, p.city, p.height_cm,
  p.belief, p.family_belief, p.relationship_goals, p.relationship_type,
  p.mother_tongue, p.languages, p.education, p.school, p.work,
  p.political_view, p.marital_status, p.have_kids, p.kids_preference,
  p.exercise, p.smoke, p.drink, p.interests, p.bio, p.agreed_rules,
  p.verified, p.profile_strength, p.is_deleted, p.created_at, p.updated_at,
  coalesce((
    select jsonb_agg(jsonb_build_object(
      'path', ph.path, 'position', ph.position, 'is_main', ph.is_main
    ) order by ph.position)
    from public.profile_photos ph
    where ph.profile_id = p.id and split_part(ph.path, '/', 1) = p.user_id::text
  ), '[]'::jsonb) as profile_photos,
  coalesce((
    select jsonb_agg(jsonb_build_object(
      'question', pr.question, 'answer', pr.answer, 'position', pr.position
    ) order by pr.position)
    from public.profile_prompts pr where pr.profile_id = p.id
  ), '[]'::jsonb) as profile_prompts
from public.profiles p
where not p.is_deleted
  and (select auth.uid()) is not null
  and app_private.can_view_profile(p.id);

revoke all on public.discoverable_profiles from public, anon, authenticated;
grant select on public.discoverable_profiles to authenticated;

-- Preserve the existing income-range filter without returning the income
-- value. The private function only returns rows from the safe view.
create or replace function app_private.discoverable_profiles_for_income(income_ranges text[])
returns setof public.discoverable_profiles
language sql stable security definer
set search_path = ''
as $$
  select d.*
  from public.discoverable_profiles d
  join public.profiles p on p.id = d.id
  where (select auth.uid()) is not null
    and p.monthly_income = any(income_ranges);
$$;
revoke all on function app_private.discoverable_profiles_for_income(text[]) from public, anon;
grant execute on function app_private.discoverable_profiles_for_income(text[]) to authenticated;

create or replace function public.discoverable_profiles_for_income(income_ranges text[])
returns setof public.discoverable_profiles
language sql stable security invoker
set search_path = ''
as $$
  select * from app_private.discoverable_profiles_for_income(income_ranges);
$$;
revoke all on function public.discoverable_profiles_for_income(text[]) from public, anon;
grant execute on function public.discoverable_profiles_for_income(text[]) to authenticated;

alter table public.profiles enable row level security;
alter table public.profile_photos enable row level security;
alter table public.profile_prompts enable row level security;

revoke select on public.profiles, public.profile_photos, public.profile_prompts from public, anon;
grant select on public.profiles, public.profile_photos, public.profile_prompts to authenticated;

drop policy if exists profiles_select_discoverable on public.profiles;
drop policy if exists profiles_select_owner on public.profiles;
drop policy if exists profiles_private_read_guard on public.profiles;
create policy profiles_select_owner on public.profiles
  for select to authenticated using ((select auth.uid()) = user_id);
create policy profiles_private_read_guard on public.profiles as restrictive
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own on public.profiles
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists profile_photos_select_all on public.profile_photos;
drop policy if exists profile_photos_select_visible on public.profile_photos;
drop policy if exists profile_photos_read_guard on public.profile_photos;
create policy profile_photos_select_visible on public.profile_photos
  for select to authenticated using (app_private.can_view_profile(profile_id, path));
create policy profile_photos_read_guard on public.profile_photos as restrictive
  for select to authenticated using (app_private.can_view_profile(profile_id, path));

drop policy if exists profile_photos_write_own on public.profile_photos;
create policy profile_photos_write_own on public.profile_photos
  for all to authenticated
  using (exists (select 1 from public.profiles p
    where p.id = profile_id and p.user_id = (select auth.uid())))
  with check (
    split_part(path, '/', 1) = (select auth.uid())::text
    and exists (select 1 from public.profiles p
      where p.id = profile_id and p.user_id = (select auth.uid()))
  );

drop policy if exists profile_prompts_select_all on public.profile_prompts;
drop policy if exists profile_prompts_select_visible on public.profile_prompts;
drop policy if exists profile_prompts_read_guard on public.profile_prompts;
create policy profile_prompts_select_visible on public.profile_prompts
  for select to authenticated using (app_private.can_view_profile(profile_id));
create policy profile_prompts_read_guard on public.profile_prompts as restrictive
  for select to authenticated using (app_private.can_view_profile(profile_id));

drop policy if exists profile_photos_storage_read_all on storage.objects;
drop policy if exists profile_photos_storage_read_visible on storage.objects;
drop policy if exists profile_photos_storage_read_guard on storage.objects;
create policy profile_photos_storage_read_visible on storage.objects
  for select to authenticated using (
    bucket_id = 'profile-photos'
    and (
      (select auth.uid())::text = (storage.foldername(name))[1]
      or exists (select 1 from public.profile_photos ph where ph.path = storage.objects.name)
    )
  );
-- Restrict any other permissive Storage read policies for this bucket only.
create policy profile_photos_storage_read_guard on storage.objects as restrictive
  for select to authenticated using (
    bucket_id <> 'profile-photos'
    or (select auth.uid())::text = (storage.foldername(name))[1]
    or exists (select 1 from public.profile_photos ph where ph.path = storage.objects.name)
  );
drop policy if exists profile_photos_storage_deny_anon on storage.objects;
create policy profile_photos_storage_deny_anon on storage.objects as restrictive
  for select to anon using (bucket_id <> 'profile-photos');

commit;

-- Confirm these are false, false, false and true, respectively.
select
  has_table_privilege('anon', 'public.profiles', 'SELECT') as anon_can_read_profiles,
  has_table_privilege('anon', 'public.profile_photos', 'SELECT') as anon_can_read_photo_metadata,
  has_table_privilege('anon', 'public.discoverable_profiles', 'SELECT') as anon_can_read_discovery,
  has_table_privilege('authenticated', 'public.discoverable_profiles', 'SELECT') as authenticated_can_read_discovery;

-- The dashboard must show public = false for both buckets.
select id, public from storage.buckets
where id in ('profile-photos', 'verification-selfies');
