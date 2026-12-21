# Godless Duo — Implementation Plan v2 (Design-Accurate)

**Supersedes the previous plan.** The earlier plan assumed a generic 13-step onboarding and a generic feature set. This version is derived screen-by-screen from `SoulMate.dc.html` — the actual interactive prototype — matching exact copy, fields, states, and flows. The uploaded backend doc ("BE - Supabase Implementation - Dating App") is intentionally ignored per your instruction; only the stack you specified below is used.

---

## 1. Confirmed Stack

| Layer | Choice |
|---|---|
| Frontend | React Native (Expo) |
| Backend | Supabase — Postgres + Auth + Realtime + Storage |
| Edge Functions | Matching/compatibility scoring, recommendation feed, content moderation |
| Storage | Supabase Storage (profile images), served via Supabase CDN |
| Realtime | Supabase Realtime — messages, typing indicators, match notifications |
| Access control | Postgres Row Level Security (RLS) on every table |

### Architecture Flow

```
Expo RN Client
     ↓
Supabase Auth (Phone OTP → JWT, auto-refresh, SecureStore-persisted session)
     ↓
Postgres via PostgREST (every query RLS-checked against auth.uid())
     ↓
Realtime channels (message delivery · typing broadcast · match notify)
     ↓
Edge Functions (compatibility scoring · recommendation feed · moderation)
     ↓
Storage (signed upload → CDN-served images)
```

---

## 2. State Management — answering your question directly

**Why not React Query alone?** React Query is purpose-built for *server* state — data that originates from a fetch and needs caching, pagination, retries, and background sync. It has no first-class concept of pure client state that never touches an API (a multi-step onboarding draft, which modal sheet is open, filter selections before you hit "Show profiles"). You *can* jam that into the query cache with `setQueryData` and no queryFn, but that's working against the tool, not with it.

**Why not Redux Toolkit?** Two separate questions hide inside this one:

- *For server state* — RTK Query solves exactly the same problem as React Query: caching, invalidation, pagination, optimistic updates. Running both in the same app means two competing cache layers for the same Supabase data. That's not a stack, that's a bug waiting to happen. Pick one; React Query is the more mature, more widely adopted choice for this pattern and is what the rest of this plan uses.
- *For the leftover client state* — once React Query owns everything that comes from Supabase, what's left is genuinely small: auth-session hydration flag, the 7-step onboarding draft, saved discovery filters, and which bottom-sheet is open. Redux Toolkit could hold that too, but it costs you: a `Provider` wrapping the tree, slices + reducers + typed selectors for four small pieces of state, and ~15–40kb of bundle weight bought to solve a problem this small doesn't have. Redux's actual selling points — enforced unidirectional flow across large teams, time-travel debugging for complex interdependent state graphs — don't apply to four independent, mostly-persisted stores.

**The chosen split:**

- **React Query** — everything from Supabase: profile fetch/update, discovery feed (paginated), likes list, matches list, message history (initial page load), all swipe/like/compliment mutations with optimistic updates. This is non-negotiable for holding up under concurrent load — it's what gives you caching, retry-with-backoff, and stale-while-revalidate for free.
- **Supabase Realtime** — not a state library, but the live layer: `postgres_changes` subscriptions patch the React Query cache directly on message insert and match insert; `broadcast` events carry typing indicators (ephemeral, never written to a table).
- **Zustand** (4 small, mostly-persisted stores) — client-only state with no server origin that must survive across screens or app restarts:
  - `authStore` — session hydration flag, mirrors the Supabase session (SecureStore-backed)
  - `onboardingStore` — the 7-step draft (AsyncStorage-persisted, so a killed app doesn't lose onboarding progress)
  - `filterStore` — discovery filter selections (AsyncStorage-persisted — a filter you set should stick)
  - `uiStore` — which bottom-sheet is open (compliment / filter / match-celebration), since it's triggered from more than one screen
- **Local component state** (`useState`/`useReducer` + Reanimated shared values) — swipe-card drag position and rotation, chat input draft, the attach/call dropdown toggles. These are screen-local; lifting them to a global store would only add re-render surface with no benefit.

No Redux Toolkit anywhere in this stack. React Query owns server state, Zustand owns the small residual client state, and nothing duplicates anything else's job.

---

## 3. Screen-by-Screen Spec (exactly as designed)

### Onboarding — 7 steps (index 0–6), progress bar + "N of 7"

| Step | Title | Fields |
|---|---|---|
| 0 | Account | Country-code picker (searchable bottom sheet), phone input, "Send me the code" → reveals 6-digit OTP field + resend link |
| 1 | The basics | Full name, DOB (separate D/M/Y fields, age auto-computed live), "I am" (single-select: Female/Male/Nonbinary), "Show me" (multi-select preference) |
| 2 | Place and height | Country (search + chips), City (search + chips), Height — scrollable ruler wheel 120–275cm with cm/ft readout and ± nudge buttons, tick feedback per cm |
| 3 | Where you stand | "I identify as" (single-select: Atheist/Agnostic/Non-religious — the core identity field, shown on the card), Family's beliefs (single-select, shown only on full profile), "Looking for" (multi-select, up to 3), Relationship type (single-select), Mother tongue (search + chips, single), Languages spoken (search + chips, multi) |
| 4 | The details people filter on | Education, School/University (text), Work (text), Political view, Marital status, Kids (have/don't have + preference), Exercise, Smoke, Drink, Monthly income (private by default) |
| 5 | Interests, photos, bio | Interest chips — exactly 5 required, "About me" textarea |
| 6 | Photos | 2–6 photo grid (slot 1 badged "Your card"), safety notice, community-rules agreement checkbox (required to finish) |

**Edit mode**: reached via Profile → "Edit profile & answers", re-enters this same flow at step 1 with name/DOB rendered as locked, read-only cards ("Contact support to change"), progress shows "N of 6" (phone step skipped), and the final CTA reads "Save changes" instead of "Start meeting people".

### Discover (Home)
- Header: logo, Stack/Feed segmented toggle, filter button
- **Stack view**: pointer-draggable card, rotation tied to drag distance, LIKE/NOPE stamp opacity ramps with drag, belief + match% badges, name/age/verified tick, city · distance · height, value tags, "See full profile" → Detail, bottom bar (Pass / Compliment / Like)
- **Feed view**: same candidate rendered as a vertical scroll mixing photo cards and prompt-answer cards, like/compliment per card, "Not for me — next profile"
- **Compliment sheet**: pick one highlight (a specific photo or prompt) + a note, "Send with like" — counts as a like
- **Match celebration**: full-screen takeover on mutual like — "Send a message" → Chat, "Keep swiping" → dismiss
- **Filter sheet** *(Phase 3)*: location, height range, gender, relationship type, mother tongue, languages, education, marital status, smoke, drink, income, belief, goals, distance, age — Reset / Show profiles

### Detail (full profile)
Hero photo, back, name/age/verified, city · distance, belief + match% badges, bio, second photo, prompt cards, interest tags, third photo, "The details" fact table (family beliefs, height, education, politics, marital, kids, exercise, drink, smoke, languages, relationship type, work), Block/report, floating bottom action bar (Pass/Compliment/Like)

### Likes
2-column grid of people who liked you, match%, compliment note preview where present, tap → Detail

### Matches
Horizontal "new matches" strip (yellow-ring avatars) + thread list (avatar, name, last message, time, unread count) → Chat

### Chat
Header: back, avatar, name, "Matched N days ago", call menu (audio/video), safety/report. Message bubbles (mine = green, theirs = outlined), a system hint bubble, input bar with attach menu (photo/video/voice note/GIF), send. **Realtime**: messages append live; typing indicator shows while the other person is composing.

### Profile (mine)
Avatar, name, city · height, profile-strength meter, "Get the verified badge" CTA → Verify flow, "Edit profile & answers" → onboarding in edit mode, belief chip, bio, interests, 6-slot photo grid

### Verify *(Phase 3)*
3 steps: pose instructions + selfie capture → checking/loading → success with badge animation → "Back to profile"

### Bottom tabs
Discover · Likes (unread badge) · Matches · Profile

---

## 4. Image Storage

Images are never Base64-in-Postgres — they live in **Supabase Storage** (S3-compatible object storage), with only a URL/path reference saved in the database. Two buckets, with different lifetimes and access rules:

**`profile-photos`** — the 2–6 photos from onboarding Step 6 and the Profile photo grid.
- Path convention: `{user_id}/{position}.jpg` (e.g. `4f2a.../1.jpg` for the "Your card" slot), so a re-upload at the same position overwrites cleanly instead of accumulating orphaned files.
- Client flow: `expo-image-picker` → crop to square → `expo-image-manipulator` resizes to a sane max (long edge ~1440px, matching the design's "1080×1080 or larger" minimum without shipping full-resolution camera files) and compresses to ~80% JPEG quality → `supabase.storage.from('profile-photos').upload(path, file, { upsert: true })`.
- The `profile_photos` table stores `{ profile_id, path, position, is_main }` — position 1 is always the card photo per the design's badge. Reordering photos is a metadata update (swap `position` values), not a re-upload.
- Storage RLS: bucket is private; policy allows `INSERT/UPDATE/DELETE` only where `auth.uid()::text = (storage.foldername(name))[1]` (your own folder), and `SELECT` for any authenticated user — discovery, Likes, Detail, and Chat all need to render other people's photos.
- Delivery: served through the Supabase CDN. For different contexts (card thumbnail vs. full-res Detail hero) use Supabase's Storage image-transformation endpoint (`?width=&height=&quality=`) to request an appropriately-sized render on the fly rather than storing separate resized copies.

**`verification-selfies`** — the Verify flow's pose selfie.
- Uploaded to a private, per-user path, passed to the `compare-selfie` step (Edge Function or manual review queue, per the phased plan), then **deleted** immediately after the comparison resolves — matching the design copy exactly ("We match it to your photos, then delete it. It is never shown on your profile."). Nothing here is ever linked from `profile_photos` or shown on a public profile.

Client-side rendering uses `expo-image` (disk + memory caching, blurhash-friendly) rather than the bare RN `Image` component, so repeat views of the same discovery deck don't re-fetch from the CDN.

## 5. Data Model (Postgres)

```
profiles            user_id, name, dob, gender, show_me[], country, city, height_cm,
                     belief, family_belief, relationship_goals[], relationship_type,
                     mother_tongue, languages[], education, school, work,
                     political_view, marital_status, have_kids, kids_preference,
                     exercise, smoke, drink, monthly_income, bio, agreed_rules,
                     verified, profile_strength, created_at, updated_at

profile_photos       profile_id, url, position, is_main
profile_prompts      profile_id, question, answer, position
profile_interests    profile_id, interest

swipes               swiper_id, swiped_id, action[like|pass],
                     compliment_note, compliment_highlight_type, compliment_highlight_ref

matches              user_a, user_b, compatibility_score, created_at
conversations        match_id, user_a, user_b, last_message, last_message_at
messages             conversation_id, sender_id, content, media_url, created_at, read_at

verifications        user_id, selfie_temp_url, status[pending|approved|rejected]
blocks               blocker_id, blocked_id
reports              reporter_id, reported_id, reason, created_at
```

Typing indicators are **not** a table — they're ephemeral `broadcast` events on a per-conversation Realtime channel, so they never hit disk or cause write amplification.

Match notifications use a native Realtime `postgres_changes` subscription on `matches` filtered to `user_a=me OR user_b=me` — no extra Edge Function needed for the in-app celebration. Push notifications (Phase 3) are a separate, DB-webhook-triggered Edge Function.

---

## 6. Edge Functions

- **get-recommendations** — cursor-paginated discovery queue: excludes already-swiped and blocked users, applies active filters, ranks by compatibility
- **calculate-compatibility** — computes match% from belief alignment, shared interests, goals overlap, distance; runs as part of recommendation generation, not per-swipe
- **moderate-content** — screens bio/prompt/message text against the community rules ("no proselytising, no outing, no screenshots out of context") before save/send
- **on-match-notify** *(Phase 3)* — DB-webhook-triggered push notification (FCM/APNs) on match insert

---

## 7. Realtime Channels

| Channel | Purpose |
|---|---|
| `conversation:{id}` | `postgres_changes` INSERT on `messages` (live delivery); `broadcast` `typing` / `stop_typing` events |
| `user:{id}` | `postgres_changes` INSERT on `matches` filtered to the user — drives the match-celebration overlay even when the *other* person's swipe completed the match |

---

## 8. RLS Summary

- `profiles` — any authenticated user can read non-deleted profiles (for discovery); a user can only insert/update their own row
- `profile_photos` / `profile_prompts` / `profile_interests` — same self-only write rule, public read
- `swipes` — insert only as self (`swiper_id = auth.uid()`), select only your own
- `matches` / `conversations` / `messages` — select/insert only where `auth.uid()` is a participant
- `blocks` — once present in either direction, both `profiles` reads and `get-recommendations` exclude that pair
- Storage — users can only write under their own `user_id/` folder path

---

## 9. Phased Build Order

### Phase 1 — Auth → Onboarding → Discover (basic swipe)
- Phone OTP via Supabase Auth, session persisted (SecureStore, auto-refresh)
- Full 7-step onboarding exactly as designed; on completion, writes `profiles` + photos (→ Storage) + prompts + interests
- Discover **stack view**: swipeable deck (simple SQL-backed feed for v1 — upgrade to `get-recommendations` Edge Function in Phase 3), like/pass → `swipes`, immediate mutual-match detection → match celebration modal ("Send a message" stubbed until Phase 2 chat exists)
- **Detail** (full profile) screen — required by "See full profile" in Discover
- **Feed view** toggle — same data source, low incremental cost, included here
- Compliment sheet, functioning as a like variant

### Phase 2 — Matches/Chat → Profiles
- **Likes** tab: incoming-likes grid with compliment previews, tap-through to Detail
- **Matches** tab: new-matches strip + thread list
- **Chat**: paginated history, send message, Realtime live delivery, typing indicator (broadcast), call-menu UI (stub the actual call), safety button (stub → Phase 3 report flow)
- Match celebration's "Send a message" now opens a real conversation
- **Profile** (mine): strength meter, "Edit profile" (re-enters onboarding in edit mode, name/DOB locked), photo grid management (add/replace/remove)

### Phase 3 — Filters, Safety, Verification
- Filter sheet fully wired into `get-recommendations`, persisted via `filterStore`
- Block/Report flow (from Detail and Chat) — RLS excludes blocked pairs both directions
- Selfie verification (3-step UI); recommend a manually-reviewed queue for MVP before automating photo-match comparison
- Push notifications (FCM/APNs) for matches/messages
- `moderate-content` wired into bio/prompt save and message send

---

## 10. What Changed From the Previous Plan

- Onboarding is **7 steps**, not 13, and matches the design field-for-field
- **No Redux Toolkit** anywhere — confirmed React Query (server state) + Zustand (small client state) split, with the reasoning above
- Filters move to **Phase 3**, not bundled into the Discover MVP
- Match detection, compliments, Stack/Feed toggle, and the full-profile Detail screen are real Phase 1 requirements the previous plan never had
- Verify flow, chat call-menu, and attach-menu are new, explicit requirements
