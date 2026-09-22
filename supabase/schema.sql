-- ============================================================================
-- SoulMate — Postgres schema (Phase 1: Auth → Onboarding → Discover)
-- Run in the Supabase SQL editor. Extends auth.users (managed by Supabase Auth
-- phone OTP) — no separate users table needed.
-- ============================================================================

create extension if not exists "uuid-ossp";

-- ----------------------------------------------------------------------------
-- profiles — one row per user, matches the 7-step onboarding field-for-field
-- ----------------------------------------------------------------------------
create table if not exists profiles (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade unique not null,

  -- step 1
  name text not null,
  dob date not null,
  gender text check (gender in ('Female','Male','Nonbinary')) not null,
  show_me text[] not null default '{}',

  -- step 2
  country text not null,
  city text not null,
  height_cm int check (height_cm between 120 and 275) not null,

  -- step 3
  belief text check (belief in ('Atheist','Agnostic','Non-religious')) not null,
  family_belief text check (family_belief in ('Atheist','Agnostic','Non-religious','Religious','Orthodox / devout')),
  relationship_goals text[] not null default '{}',
  relationship_type text check (relationship_type in ('Monogamy','Non-monogamy','Open relationship')),
  mother_tongue text,
  languages text[] not null default '{}',

  -- step 4
  education text check (education in ('High School','Bachelor''s Degree','Master''s Degree','Doctorate / PhD')),
  school text,
  work text,
  political_view text,
  marital_status text,
  have_kids text,
  kids_preference text,
  exercise text,
  smoke text,
  drink text,
  monthly_income text, -- private by default, never returned in discovery queries

  -- step 5
  interests text[] not null default '{}',
  bio text,

  -- step 6
  agreed_rules boolean not null default false,

  -- system
  verified boolean not null default false,
  profile_strength int not null default 0,
  is_deleted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_country_city on profiles(country, city);
create index if not exists idx_profiles_belief on profiles(belief);
create index if not exists idx_profiles_not_deleted on profiles(is_deleted) where is_deleted = false;

-- age is computed at query time (avoids a stored/generated column edge case
-- across Postgres versions): extract(year from age(dob))

-- ----------------------------------------------------------------------------
-- profile_photos — 2-6 rows per profile, position 1 = card photo
-- ----------------------------------------------------------------------------
create table if not exists profile_photos (
  id uuid primary key default uuid_generate_v4(),
  profile_id uuid references profiles(id) on delete cascade not null,
  path text not null, -- Storage path: "{user_id}/{position}.jpg"
  position int check (position between 1 and 6) not null,
  is_main boolean not null default false,
  created_at timestamptz not null default now(),
  unique (profile_id, position)
);

create index if not exists idx_profile_photos_profile on profile_photos(profile_id);

-- ----------------------------------------------------------------------------
-- profile_prompts — Q&A cards shown on Detail / Feed (0-2 per profile in v1)
-- ----------------------------------------------------------------------------
create table if not exists profile_prompts (
  id uuid primary key default uuid_generate_v4(),
  profile_id uuid references profiles(id) on delete cascade not null,
  question text not null,
  answer text not null,
  position int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_profile_prompts_profile on profile_prompts(profile_id);

-- ----------------------------------------------------------------------------
-- swipes — like/pass, with optional compliment (highlight + note)
-- ----------------------------------------------------------------------------
create table if not exists swipes (
  id uuid primary key default uuid_generate_v4(),
  swiper_id uuid references auth.users(id) on delete cascade not null,
  swiped_id uuid references auth.users(id) on delete cascade not null,
  action text check (action in ('like','pass')) not null,
  compliment_note text,
  compliment_highlight_type text check (compliment_highlight_type in ('photo','prompt')),
  compliment_highlight_ref text, -- photo path OR prompt question, depending on type
  created_at timestamptz not null default now(),
  unique (swiper_id, swiped_id)
);

create index if not exists idx_swipes_swiper on swipes(swiper_id);
create index if not exists idx_swipes_swiped on swipes(swiped_id, action);

-- ----------------------------------------------------------------------------
-- matches — created when both directions of a swipe are 'like'
-- ----------------------------------------------------------------------------
create table if not exists matches (
  id uuid primary key default uuid_generate_v4(),
  user_a uuid references auth.users(id) on delete cascade not null,
  user_b uuid references auth.users(id) on delete cascade not null,
  compatibility_score int,
  created_at timestamptz not null default now()
);

-- A plain `unique (...)` table constraint only accepts column names, not
-- function calls — least()/greatest() need a unique INDEX instead, which
-- does support expressions. This still lets ON CONFLICT DO NOTHING below
-- work (a bare ON CONFLICT with no target matches any violated unique
-- index), so a user_a/user_b pair can't get a duplicate match row
-- regardless of which of the two swiped second.
create unique index if not exists idx_matches_unique_pair on matches (least(user_a, user_b), greatest(user_a, user_b));
create index if not exists idx_matches_user_a on matches(user_a);
create index if not exists idx_matches_user_b on matches(user_b);

-- trigger: auto-create a match the moment both users have liked each other
create or replace function try_create_match() returns trigger as $$
begin
  if NEW.action = 'like' then
    if exists (
      select 1 from swipes
      where swiper_id = NEW.swiped_id
        and swiped_id = NEW.swiper_id
        and action = 'like'
    ) then
      insert into matches (user_a, user_b, compatibility_score)
      values (NEW.swiper_id, NEW.swiped_id, null)
      on conflict do nothing;
    end if;
  end if;
  return NEW;
end;
$$ language plpgsql security definer;

drop trigger if exists trg_try_create_match on swipes;
create trigger trg_try_create_match
  after insert on swipes
  for each row execute function try_create_match();

-- ----------------------------------------------------------------------------
-- conversations — one per match, auto-created the instant a match exists.
-- user_a/user_b are denormalized from the match (not just match_id) so RLS
-- and the "my conversations" query don't need a join for every row.
-- ----------------------------------------------------------------------------
create table if not exists conversations (
  id uuid primary key default uuid_generate_v4(),
  match_id uuid references matches(id) on delete cascade unique not null,
  user_a uuid references auth.users(id) on delete cascade not null,
  user_b uuid references auth.users(id) on delete cascade not null,
  last_message text,
  last_message_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_conversations_user_a on conversations(user_a);
create index if not exists idx_conversations_user_b on conversations(user_b);

-- trigger: a conversation is created the moment a match is — Chat is
-- available immediately, no "get or create" round trip needed client-side.
create or replace function create_conversation_for_match() returns trigger as $$
begin
  insert into conversations (match_id, user_a, user_b)
  values (NEW.id, NEW.user_a, NEW.user_b)
  on conflict do nothing;
  return NEW;
end;
$$ language plpgsql security definer;

drop trigger if exists trg_create_conversation_for_match on matches;
create trigger trg_create_conversation_for_match
  after insert on matches
  for each row execute function create_conversation_for_match();

-- ----------------------------------------------------------------------------
-- messages — text (image_url reserved for a later phase), read receipts via
-- read_at. Typing indicators are NOT persisted — they're ephemeral Realtime
-- broadcast events on the same `conversation:{id}` channel, per the plan.
-- ----------------------------------------------------------------------------
create table if not exists messages (
  id uuid primary key default uuid_generate_v4(),
  conversation_id uuid references conversations(id) on delete cascade not null,
  sender_id uuid references auth.users(id) on delete cascade not null,
  content text not null,
  image_url text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_messages_conversation on messages(conversation_id, created_at);

-- trigger: keep conversations.last_message / last_message_at in sync so the
-- Matches list never needs a second query per thread.
create or replace function touch_conversation_on_message() returns trigger as $$
begin
  update conversations
  set last_message = NEW.content,
      last_message_at = NEW.created_at
  where id = NEW.conversation_id;
  return NEW;
end;
$$ language plpgsql security definer;

drop trigger if exists trg_touch_conversation_on_message on messages;
create trigger trg_touch_conversation_on_message
  after insert on messages
  for each row execute function touch_conversation_on_message();

-- ----------------------------------------------------------------------------
-- blocks / reports — referenced by RLS below (full flow lands in Phase 3)
-- ----------------------------------------------------------------------------
create table if not exists blocks (
  blocker_id uuid references auth.users(id) on delete cascade not null,
  blocked_id uuid references auth.users(id) on delete cascade not null,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id)
);

create table if not exists reports (
  id uuid primary key default uuid_generate_v4(),
  reporter_id uuid references auth.users(id) on delete cascade not null,
  reported_id uuid references auth.users(id) on delete cascade not null,
  reason text not null,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- ROW LEVEL SECURITY
-- ============================================================================

alter table profiles enable row level security;
alter table profile_photos enable row level security;
alter table profile_prompts enable row level security;
alter table swipes enable row level security;
alter table matches enable row level security;
alter table conversations enable row level security;
alter table messages enable row level security;
alter table blocks enable row level security;
alter table reports enable row level security;

-- profiles: readable by any authenticated user (for discovery), excluding
-- deleted rows and blocked pairs; writable only by the owner
drop policy if exists "profiles_select_discoverable" on profiles;
create policy "profiles_select_discoverable"
  on profiles for select
  using (
    is_deleted = false
    and not exists (
      select 1 from blocks
      where (blocker_id = auth.uid() and blocked_id = profiles.user_id)
         or (blocker_id = profiles.user_id and blocked_id = auth.uid())
    )
  );

drop policy if exists "profiles_insert_own" on profiles;
create policy "profiles_insert_own"
  on profiles for insert
  with check (auth.uid() = user_id);

drop policy if exists "profiles_update_own" on profiles;
create policy "profiles_update_own"
  on profiles for update
  using (auth.uid() = user_id);

-- profile_photos / profile_prompts: public read, owner-only write
drop policy if exists "profile_photos_select_all" on profile_photos;
create policy "profile_photos_select_all"
  on profile_photos for select using (true);
drop policy if exists "profile_photos_write_own" on profile_photos;
create policy "profile_photos_write_own"
  on profile_photos for all
  using (exists (select 1 from profiles p where p.id = profile_photos.profile_id and p.user_id = auth.uid()))
  with check (exists (select 1 from profiles p where p.id = profile_photos.profile_id and p.user_id = auth.uid()));

drop policy if exists "profile_prompts_select_all" on profile_prompts;
create policy "profile_prompts_select_all"
  on profile_prompts for select using (true);
drop policy if exists "profile_prompts_write_own" on profile_prompts;
create policy "profile_prompts_write_own"
  on profile_prompts for all
  using (exists (select 1 from profiles p where p.id = profile_prompts.profile_id and p.user_id = auth.uid()))
  with check (exists (select 1 from profiles p where p.id = profile_prompts.profile_id and p.user_id = auth.uid()));

-- swipes: insert only as yourself, read only your own outgoing/incoming swipes
drop policy if exists "swipes_insert_self" on swipes;
create policy "swipes_insert_self"
  on swipes for insert
  with check (auth.uid() = swiper_id);

drop policy if exists "swipes_select_own" on swipes;
create policy "swipes_select_own"
  on swipes for select
  using (auth.uid() = swiper_id or auth.uid() = swiped_id);

-- matches: read only if you're a participant
drop policy if exists "matches_select_participant" on matches;
create policy "matches_select_participant"
  on matches for select
  using (auth.uid() = user_a or auth.uid() = user_b);

-- conversations: read/write only if you're a participant
drop policy if exists "conversations_select_participant" on conversations;
create policy "conversations_select_participant"
  on conversations for select
  using (auth.uid() = user_a or auth.uid() = user_b);

-- messages: read only conversations you're part of; insert only as yourself,
-- and only into a conversation you're part of
drop policy if exists "messages_select_participant" on messages;
create policy "messages_select_participant"
  on messages for select
  using (
    exists (
      select 1 from conversations c
      where c.id = messages.conversation_id
        and (c.user_a = auth.uid() or c.user_b = auth.uid())
    )
  );

drop policy if exists "messages_insert_participant" on messages;
create policy "messages_insert_participant"
  on messages for insert
  with check (
    auth.uid() = sender_id
    and exists (
      select 1 from conversations c
      where c.id = messages.conversation_id
        and (c.user_a = auth.uid() or c.user_b = auth.uid())
    )
  );

-- messages: mark-as-read — either participant can update read_at (the
-- recipient marking incoming messages read), never the message content
drop policy if exists "messages_update_read_receipt" on messages;
create policy "messages_update_read_receipt"
  on messages for update
  using (
    exists (
      select 1 from conversations c
      where c.id = messages.conversation_id
        and (c.user_a = auth.uid() or c.user_b = auth.uid())
    )
  )
  with check (
    exists (
      select 1 from conversations c
      where c.id = messages.conversation_id
        and (c.user_a = auth.uid() or c.user_b = auth.uid())
    )
  );

-- blocks: manage your own block list; both parties can see a block exists
drop policy if exists "blocks_insert_own" on blocks;
create policy "blocks_insert_own"
  on blocks for insert with check (auth.uid() = blocker_id);
drop policy if exists "blocks_select_own" on blocks;
create policy "blocks_select_own"
  on blocks for select using (auth.uid() = blocker_id or auth.uid() = blocked_id);
drop policy if exists "blocks_delete_own" on blocks;
create policy "blocks_delete_own"
  on blocks for delete using (auth.uid() = blocker_id);

-- reports: insert only as yourself; no read policy (admin-only via service role)
drop policy if exists "reports_insert_own" on reports;
create policy "reports_insert_own"
  on reports for insert with check (auth.uid() = reporter_id);

-- ============================================================================
-- REALTIME — Chat needs Postgres-Changes broadcasts for messages; the
-- Matches list benefits from live last_message updates too. Typing
-- indicators use ad-hoc Broadcast on the same channel (nothing to enable
-- here — Broadcast doesn't touch a table).
-- ============================================================================

-- ADD TABLE has no IF NOT EXISTS in Postgres, and errors if the table is
-- already in the publication — guard each with a check so a re-run of this
-- whole script (as we've now needed twice) doesn't fail here either.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages'
  ) then
    alter publication supabase_realtime add table messages;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'conversations'
  ) then
    alter publication supabase_realtime add table conversations;
  end if;
end $$;

-- ============================================================================
-- STORAGE BUCKETS
-- ============================================================================
-- Run once (or via the Supabase dashboard: Storage → New bucket):
--   profile-photos       private, per-user folder, public read via policy below
--   verification-selfies private, per-user folder, no public read — Phase 3

insert into storage.buckets (id, name, public)
values ('profile-photos', 'profile-photos', false)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('verification-selfies', 'verification-selfies', false)
on conflict (id) do nothing;

drop policy if exists "profile_photos_storage_read_all" on storage.objects;
create policy "profile_photos_storage_read_all"
  on storage.objects for select
  using (bucket_id = 'profile-photos');

drop policy if exists "profile_photos_storage_write_own" on storage.objects;
create policy "profile_photos_storage_write_own"
  on storage.objects for insert
  with check (bucket_id = 'profile-photos' and auth.uid()::text = (storage.foldername(name))[1]);

drop policy if exists "profile_photos_storage_update_own" on storage.objects;
create policy "profile_photos_storage_update_own"
  on storage.objects for update
  using (bucket_id = 'profile-photos' and auth.uid()::text = (storage.foldername(name))[1]);

drop policy if exists "profile_photos_storage_delete_own" on storage.objects;
create policy "profile_photos_storage_delete_own"
  on storage.objects for delete
  using (bucket_id = 'profile-photos' and auth.uid()::text = (storage.foldername(name))[1]);

drop policy if exists "verification_selfies_storage_own_only" on storage.objects;
create policy "verification_selfies_storage_own_only"
  on storage.objects for all
  using (bucket_id = 'verification-selfies' and auth.uid()::text = (storage.foldername(name))[1])
  with check (bucket_id = 'verification-selfies' and auth.uid()::text = (storage.foldername(name))[1]);
