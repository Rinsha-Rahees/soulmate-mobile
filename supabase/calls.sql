-- ============================================================================
-- SoulMate — in-app voice calls (WebRTC, signalled through Supabase)
-- Run once in the Supabase SQL editor (safe to re-run).
--
--   calls         one row per call attempt. Holds the WebRTC offer/answer and
--                 the lifecycle status (ringing -> accepted -> ended, or
--                 declined / missed). Both phones watch it via Realtime.
--   call_signals  ICE candidates exchanged while the call connects.
--
-- Only the two people in the conversation (i.e. matched users) can create or
-- see a call. A trigger writes a one-line summary ("Missed voice call",
-- "Voice call · 3:12") into the chat when a call finishes.
-- ============================================================================

create table if not exists calls (
  id uuid primary key default uuid_generate_v4(),
  conversation_id uuid references conversations(id) on delete cascade not null,
  caller_id uuid references auth.users(id) on delete cascade not null,
  callee_id uuid references auth.users(id) on delete cascade not null,
  status text not null default 'ringing'
    check (status in ('ringing', 'accepted', 'declined', 'missed', 'ended')),
  offer jsonb,
  answer jsonb,
  created_at timestamptz not null default now(),
  answered_at timestamptz,
  ended_at timestamptz
);

create index if not exists idx_calls_callee on calls(callee_id, status, created_at desc);
create index if not exists idx_calls_caller on calls(caller_id, created_at desc);
create index if not exists idx_calls_conversation on calls(conversation_id, created_at desc);

create table if not exists call_signals (
  id bigint generated always as identity primary key,
  call_id uuid references calls(id) on delete cascade not null,
  sender_id uuid references auth.users(id) on delete cascade not null,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_call_signals_call on call_signals(call_id, id);

alter table calls enable row level security;
alter table call_signals enable row level security;

-- Realtime sends the full old/new row on UPDATE (offer/answer are large jsonb
-- values that would otherwise be omitted from "unchanged" columns).
alter table calls replica identity full;

-- calls: participants can read; only the caller can start a call, and only
-- inside a conversation they belong to with the other person as callee.
drop policy if exists "calls_select_participant" on calls;
create policy "calls_select_participant"
  on calls for select
  using (auth.uid() = caller_id or auth.uid() = callee_id);

drop policy if exists "calls_insert_caller" on calls;
create policy "calls_insert_caller"
  on calls for insert
  with check (
    auth.uid() = caller_id
    and status = 'ringing'
    and exists (
      select 1 from conversations c
      where c.id = conversation_id
        and ((c.user_a = caller_id and c.user_b = callee_id)
          or (c.user_b = caller_id and c.user_a = callee_id))
    )
    and not exists (
      select 1 from blocks b
      where (b.blocker_id = caller_id and b.blocked_id = callee_id)
         or (b.blocker_id = callee_id and b.blocked_id = caller_id)
    )
  );

drop policy if exists "calls_update_participant" on calls;
create policy "calls_update_participant"
  on calls for update
  using (auth.uid() = caller_id or auth.uid() = callee_id)
  with check (auth.uid() = caller_id or auth.uid() = callee_id);

-- call_signals: participants of the call read; insert only as yourself.
drop policy if exists "call_signals_select_participant" on call_signals;
create policy "call_signals_select_participant"
  on call_signals for select
  using (exists (
    select 1 from calls c
    where c.id = call_id and (auth.uid() = c.caller_id or auth.uid() = c.callee_id)
  ));

drop policy if exists "call_signals_insert_self" on call_signals;
create policy "call_signals_insert_self"
  on call_signals for insert
  with check (
    auth.uid() = sender_id
    and exists (
      select 1 from calls c
      where c.id = call_id and (auth.uid() = c.caller_id or auth.uid() = c.callee_id)
    )
  );

-- Chat summary line when a call finishes (posted as the caller).
create or replace function log_call_in_chat() returns trigger as $$
declare
  secs int;
  label text;
begin
  if NEW.status = OLD.status then
    return NEW;
  end if;

  if NEW.status = 'missed' then
    label := 'Missed voice call';
  elsif NEW.status = 'declined' then
    label := 'Voice call declined';
  elsif NEW.status = 'ended' and OLD.status = 'accepted' then
    secs := greatest(0, extract(epoch from (coalesce(NEW.ended_at, now()) - coalesce(NEW.answered_at, NEW.created_at)))::int);
    label := format('Voice call · %s:%s', secs / 60, lpad((secs % 60)::text, 2, '0'));
  else
    return NEW;
  end if;

  insert into messages (conversation_id, sender_id, content)
  values (NEW.conversation_id, NEW.caller_id, label);
  return NEW;
end;
$$ language plpgsql security definer;

drop trigger if exists trg_log_call_in_chat on calls;
create trigger trg_log_call_in_chat
  after update of status on calls
  for each row execute function log_call_in_chat();

-- Realtime: both tables must be in the publication.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'calls'
  ) then
    alter publication supabase_realtime add table calls;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'call_signals'
  ) then
    alter publication supabase_realtime add table call_signals;
  end if;
end $$;
