# Haven

Haven is a student lodging app for FUTO: browse real lodges, follow agents, save places, and get a push notification the moment an agent you follow publishes a new property. Agents manage their own listings from inside the app.

Built with Expo (SDK 58) + Expo Router, Supabase (Postgres, Auth, Storage, Realtime, RLS) and React Query.

## What you need

- Node.js and npm
- A Supabase project (fresh and empty)
- Google Cloud OAuth clients for native Google Sign-In
- An Expo account / EAS project for development builds and push notifications

## 1. Environment

Copy `.env.example` to `.env.local` and fill in:

```bash
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_KEY=sb_publishable_...
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=...apps.googleusercontent.com
EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=...apps.googleusercontent.com
EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME=com.googleusercontent.apps...
```

`EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` is required on both platforms. The iOS client ID and reversed URL scheme are required for iOS.

`.env.local` is gitignored and is **not** uploaded by EAS. Add the same variables to the EAS project environment (Project settings → Environment variables, or `eas env:create`) before running `eas build`.

## 2. Database

Run **all of `sql.txt`** in the Supabase SQL Editor. It creates the schema, RLS policies, storage buckets, realtime publication (`lodges` + `lodge_media` only), follower notifications and the Expo push trigger.

No seed data is inserted. Sign in, become an agent from the Properties screen, and publish the first listing.

## 3. Google sign-in

In **Supabase → Authentication → Providers → Google**:

- Enable Google.
- Client IDs: `WEB,ANDROID,IOS` — the web client ID must be first.
- Enable **“Skip nonce check”** (required by `@react-native-google-signin/google-signin`).
- Paste the Web Client Secret.

In Google Cloud, create OAuth clients for:

- **Web** — used by Supabase to verify the ID token.
- **Android** — package `com.haven.lodges` plus the SHA-1 of the keystore EAS uses.
- **iOS** — bundle ID `com.haven.lodges`.

The app uses `GoogleSignin.signIn()` → ID token → `supabase.auth.signInWithIdToken`. There is no browser redirect and no PKCE flow.

## 4. Run it

```bash
npm install
npx expo run:ios      # or: npx expo run:android
```

Google Sign-In and remote push **do not work in Expo Go** — use a development build (`eas build --profile development` for a device/TestFlight build).

## 5. Push notifications

Push is sent from Postgres itself: a trigger writes a notification row per follower, then a second trigger calls the Expo Push API through `pg_net`. No custom server is needed.

- Tokens are stored in `push_tokens` when a signed-in user enables notifications.
- Upload push credentials to EAS before testing: an APNs key for iOS and an FCM V1 service account key for Android.
- Tapping a notification deep-links to the property. The notification database toggle controls delivery.

## Checks

```bash
npx tsc --noEmit
npx expo lint
npx expo-doctor
```
