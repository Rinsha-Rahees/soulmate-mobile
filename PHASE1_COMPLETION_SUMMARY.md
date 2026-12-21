# Godless Duo — Phase 1 Complete

Phase 1 per the agreed build order — **Auth (OTP) → Onboarding → Home/Discover (basic swipe)** — is implemented end to end, matching `SoulMate.dc.html` screen-for-screen (colors, copy, fields, layout).

## What works right now

1. **Splash → Onboarding.** A brief branded splash hands off to `OnboardingFlow`, whose step 0 (`Step0Account`) *is* the phone/OTP screen — there's no separate auth screen, matching the design.
2. **7-step onboarding**, all design-accurate: Account (phone + OTP), Basics (name/DOB/gender/show me), Place & Height (country/city + the ruler-style height picker), Beliefs (belief/family belief/goals/relationship type/languages), Life Details (education/work/politics/marital/kids/exercise/smoke/drink/income), Interests & Bio (5 interests + bio), Photos (2–6 photo grid + community-rules agreement). Progress is saved to `AsyncStorage` as you go.
3. **Discover** — Stack and Feed view toggle, draggable swipe cards (Reanimated + Gesture Handler) with LIKE/NOPE stamps, Pass/Compliment/Like action bar, and a full-screen "It's mutual" match celebration the instant a mutual like completes (driven by a Postgres trigger that auto-creates the `matches` row).
4. **See full profile** — a Detail screen (hero photo, About, prompt cards, interests, "The details" facts table, floating action bar) reachable from either Discover view.
5. **Minimal Matches and Profile tabs** so the bottom tab bar is fully navigable — full Matches/Chat and the richer Profile screen are Phase 2/3 as agreed. Profile includes Sign Out for testing.
6. **Works before Supabase is configured** — Discover automatically falls back to 4 bundled demo profiles (Anaya, Rohan, Meera, Kabir — the same people from the design) whenever `EXPO_PUBLIC_SUPABASE_URL`/`EXPO_PUBLIC_SUPABASE_ANON_KEY` aren't set yet, so the whole flow is testable today.

## Navigation

- `RootNavigator` gates on **auth AND a submitted profile** — not auth alone — so someone who verified their OTP but hasn't finished all 7 onboarding steps stays inside `OnboardingFlow` instead of being dropped into the app.
- `AuthNavigator`: Splash → Onboarding.
- `AppNavigator`: bottom tabs — Discover (its own stack: Discover → Profile Detail), Matches, Profile.

## Fixed while wiring things together

The codebase had accumulated some gaps from earlier passes that would have broken the build; all are resolved:

- There was no root `App.tsx` (Expo's entry point requires one) — added, and it now loads every Nunito weight before anything renders, holding the native splash screen up until fonts are ready, and wraps the tree in `GestureHandlerRootView`/`SafeAreaProvider`.
- `app.json` pointed at an `assets/` folder that didn't exist — added a placeholder icon/splash/favicon/adaptive-icon so the app actually boots, and set the splash background to the design's green.
- `babel.config.js` used `babel-plugin-module-resolver` for the `@/...` import alias, but the package was never added to `package.json` — added, along with a few other runtime dependencies earlier steps used without declaring (`@react-navigation/bottom-tabs` was already present; `@react-native-async-storage/async-storage`, `react-native-svg`, and the `expo-*` image/font/haptics packages were added in the prior session).
- `authStore.ts` and `profileStore.ts`'s Zustand `persist` configs had type errors that would have failed a real build (a custom `SecureStore`-backed storage adapter wrapped incorrectly, and a `partialize` return type mismatch) — both fixed.
- Several stale/placeholder files (`matches.api.ts`, `messages.api.ts`, the old `SplashScreen`, old `AuthNavigator`/`AppNavigator`) referenced things that no longer exist (a 13-step onboarding, a `PhoneVerification`/`OTPVerification` screen pair, a `colors.surface.primary`-shaped theme) — rewritten to match the current design system and 7-step flow.
- `npx tsc --noEmit` is clean and `npx expo export` bundles the full app (1279 modules) without errors — both were run as verification after every fix above.

## Try it

```bash
npm install
npx expo start
```

Discover, swipe, and match with the demo profiles immediately — no Supabase setup required. To connect a real backend, copy `.env.example` to `.env`, fill in your Supabase project's URL/anon key, and run `supabase/schema.sql` against it.

## Next up (per the agreed order)

- **Phase 2:** Matches list, real-time Chat (typing indicators, message delivery), fuller Profiles.
- **Phase 3:** Filters, Safety (block/report), Verification (selfie match).
