# Godless Duo web beta — godlessduo.com

The web application is built from the same Expo source as the Android and iOS applications. All clients use the existing Supabase project and the existing `profiles.user_id` relationship to Supabase Auth. Google and email OTP use that same identity. A new user completes the existing onboarding flow, while a returning user opens the saved profile. Supabase links verified identities sharing the same email address automatically.

The browser layout adapts to the available width. On phones, the app uses the original bottom navigation and single-column screens. On larger screens, it has a sidebar, a split sign-in screen, wider discovery and profile layouts, a multi-column Likes grid and two-pane conversations.

## 1. Apply the database privacy update

Prepare the new web build and updated APK before switching the database policies. Older APKs query the original profiles table for discovery and use public photo URLs, so their discovery screens and photos require the updated APK after this change.

1. Open your existing project in the [Supabase dashboard](https://supabase.com/dashboard/project/cduskeqauftxckebcbug).
2. Go to **SQL Editor → New query**.
3. Open [supabase/web_beta_security.sql](supabase/web_beta_security.sql) in this repository, copy its complete contents into the editor and click **Run**. It updates access permissions and creates the discovery view, while preserving existing accounts and data.
4. The first result should be `false, false, false, true` for the four permission checks. The final query displays the Storage bucket settings.
5. Go to **Storage → profile-photos → bucket settings** and ensure the bucket is **Private**. Also confirm `verification-selfies` is Private.
6. In Authentication, confirm anonymous sign-ins are disabled. Email and Google are the supported login methods.

The updated clients generate expiring, permission-checked photo links. Other signed-in users can see the discoverable profile, including age, and the income filter is evaluated in the database. Exact birth dates and raw income values are only available from the owner's profile. Income filters can still reveal a matching income range, as intended by the existing filter feature.

If setting up a completely new database, first apply `supabase/schema.sql` and `supabase/reference_data.sql`, followed by `supabase/web_beta_security.sql`.

## 2. Configure Google login

### Google Cloud

1. Open [Google Auth Platform](https://console.cloud.google.com/auth/overview). Select or create the GodlessDuo project.
2. Configure Branding and Audience. Choose **External** for users outside your organization, and add the Gmail addresses of your testers while the app is in testing mode.
3. In **Clients → Create client**, select **Web application**.
4. Add these authorized JavaScript origins as needed.

   - `https://godlessduo.com`
   - `http://localhost:8081` for local browser testing

5. Add the following URL under **Authorized redirect URIs**.

   ```text
   https://cduskeqauftxckebcbug.supabase.co/auth/v1/callback
   ```

6. Create the client and copy the Client ID and Client Secret.

The APK uses the operating system's browser and Supabase's OAuth flow, so the same OAuth web client works for both the web app and the sideloaded APK. A Google Play listing is unnecessary.

### Supabase

1. Go to **Authentication → Sign In / Providers → Google**.
2. Enable the Google provider and paste the Google Client ID and Client Secret. Save them there.
3. Go to **Authentication → URL Configuration**. Set the Site URL to `https://godlessduo.com`.
4. Add the following exact redirect URLs.

   ```text
   https://godlessduo.com/auth/callback
   http://localhost:8081/auth/callback
   soulmate://auth/callback
   ```

   If testing a Cloudflare Pages preview URL or another local port, add that exact origin plus `/auth/callback` as well.

5. Keep the existing email provider and Resend SMTP settings active. Keep the email templates containing `{{ .Token }}` for six-digit OTP.
6. When ready for people outside the Google testing list, complete Google's Audience and branding publishing requirements and publish the OAuth consent configuration.

Google's secret and Resend's key belong in their respective dashboard/Supabase settings. The frontend only uses the public Supabase project URL and publishable or legacy anon key.

References — [Google provider configuration](https://supabase.com/docs/guides/auth/social-sign-in/auth-google), [Supabase redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls), [identity linking](https://supabase.com/docs/guides/auth/auth-identity-linking).

## 3. Test locally

Run the following commands from the repository root in PowerShell.

```powershell
npm.cmd ci
npm.cmd run web
```

Open the local URL displayed by Expo (normally `http://localhost:8081`). Use your existing `.env` for the two `EXPO_PUBLIC_SUPABASE_*` variables.

Run this command to export the production app.

```powershell
npm.cmd run build:web
```

The output is `dist/`. The manifest, install icons, web HTML, offline page handler and all application assets are included.

## 4. Deploy on Cloudflare Pages

Push the changes in this repository to GitHub, then open **Workers & Pages → Create application → Pages → Import an existing Git repository**. Select `Rinsha-Rahees/soulmate-mobile`.

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Framework preset | None |
| Root directory | Repository root (blank) |
| Build command | `npm run build:web` |
| Build output directory | `dist` |
| Environment variable | `NODE_VERSION=22` |
| Environment variable | `EXPO_PUBLIC_SUPABASE_URL=https://cduskeqauftxckebcbug.supabase.co` |
| Environment variable | `EXPO_PUBLIC_SUPABASE_ANON_KEY` = existing project's public anon or publishable key |

Set these variables for the desired production and preview builds. Run the first deployment and open its `pages.dev` URL. The static app uses the Pages SPA fallback to handle `/auth/callback`; keep the root free of a custom `404.html`.

From the Pages project, open **Custom domains → Set up a custom domain**, enter `godlessduo.com`, and follow Cloudflare's DNS prompts. Replace the old apex website A record if Cloudflare identifies it as conflicting with the Pages connection. The existing Hostinger MX, SPF, DKIM, DMARC and Resend DNS records serve the email system and should remain in place.

References — [Pages build configuration](https://developers.cloudflare.com/pages/configuration/build-configuration/), [custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/), [SPA routing](https://developers.cloudflare.com/pages/configuration/serving-pages/).

## 5. Test the same account on both platforms

Use an existing verified email address first.

- Sign in with email OTP on the web and confirm the existing profile, photos, likes and conversations appear.
- Sign out. Choose Continue with Google and select the Google account with the same verified email. Confirm the same profile appears.
- Change one profile field. Sign in from the updated Android APK with the same Google account. Confirm the updated profile, matches and chat appear.
- Create a fresh test user with Google, finish onboarding including photo upload, then sign in again on the second platform. Confirm this user also retains the same profile.
- Test discovery filters, likes, matching, messages, editing, blocking and reporting from two separate test accounts. Voice calls remain disabled on web.
- Test reload, browser close/reopen, sign-out, cancelled Google sign-in and a second account on the same browser.

For a new native preview APK, use the existing Expo/EAS preview build profile. The new APK needs to contain the browser authentication module and the updated data-access code.

To install the web app, open `https://godlessduo.com` in Android Chrome and choose **Install app** or **Add to Home screen**. On iPhone Safari, use the Share menu and **Add to Home Screen**. Sign-in and all server-backed features require a network connection.

## Existing beta limitations

The current selfie verification flow simulates verification and can set a test badge without an independent identity check. The screen and privacy policy identify this as a beta workflow. Automatic selfie deletion and a genuine review process are still needed before treating these badges as trustworthy in a public dating service.

The migration must be executed in the actual Supabase project and live Google authentication must be tested using your configured OAuth client. Local verification uses simulated database identities and OAuth responses. Test the installed web app in both Android Chrome and iPhone Safari on real devices before inviting public users.

## Public business and policy pages

The web build generates accessible, login-free pages from `src/content/publicPages.json`. Review the business contact details, the privacy disclosures and the current free-beta payment policies before deploying. The same content is accessible in the native app through Help & legal and onboarding.

| Page | Public URL |
| --- | --- |
| About us | `https://godlessduo.com/about/` |
| Contact us | `https://godlessduo.com/contact/` |
| Privacy | `https://godlessduo.com/privacy/` |
| Terms and conditions | `https://godlessduo.com/terms/` |
| Pricing | `https://godlessduo.com/pricing/` |
| Cancellation and refunds | `https://godlessduo.com/refund-policy/` |
| Digital delivery | `https://godlessduo.com/delivery-policy/` |
| Community guidelines | `https://godlessduo.com/community-guidelines/` |
| Account deletion | `https://godlessduo.com/delete-account/` |

The account deletion page opens an email request to the support mailbox. During the beta, the operator must verify each requester's account ownership and handle the request manually. For an approved deletion, identify the correct user UUID in Supabase Authentication, remove that user's files from the profile-photos and verification-selfies buckets via the Storage dashboard or API, then permanently delete the confirmed Auth user using the Authentication dashboard. The schema's user foreign keys cascade to related profile, swipe, match, conversation and message records. Review any legitimate safety or legal retention requirements, ensure associated data and support records are handled appropriately, and inform the user when processing is complete. Outstanding access tokens can remain usable until expiration, so take this into account when confirming completion.

References — [Supabase user deletion](https://supabase.com/docs/guides/auth/managing-user-data#deleting-users), [Storage object deletion](https://supabase.com/docs/guides/storage/management/delete-objects), [Google Play user data requirements](https://support.google.com/googleplay/android-developer/answer/10144311).

Before paid memberships are offered, confirm that the selected payment provider accepts the actual dating and matchmaking business model, decide final prices and renewal conditions, and publish the actual cancellation, refund and delivery timelines. The beta policy pages describe the present free service.
