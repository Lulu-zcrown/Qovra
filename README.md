# Qovra

Qovra is a private support app for people living with HIV. It covers medication reminders, refills with
delivery or pickup, telehealth (doctors, booking, chat, peer support, video calls) and mental health
resources. It is built with Expo (React Native), so one codebase runs on iPhone and Android.

## Try it on your phone

1. Install [Node.js](https://nodejs.org) (the LTS version) on your computer.
2. Install the **Expo Go** app on your phone from the App Store or Google Play.
3. In this folder, run:

   ```bash
   npm install
   npx expo start
   ```

4. Scan the QR code that appears with your phone's camera (iPhone) or the Expo Go app (Android).

You can also press `w` to open it in a web browser.

## Local mode (no setup needed)

If you don't add any keys, the app runs in **local mode**. Everything is saved only on that phone.

- Sign up with any email and password. The verification code is always **1234**.
- On the Account tab, tap **Add sample data for a demo** to fill the app with example medicines,
  orders, an appointment and messages.
- Refill orders move along by themselves so you can see the whole journey: approved after about
  15 seconds, on the way after 40 seconds, and arrived after 90 seconds. Pickup orders are ready
  after 30 seconds.

## Connecting a real backend (Supabase)

Supabase stores accounts and data online so people can sign in on any phone.

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor**, paste everything from `supabase/schema.sql`, and run it. It creates the tables
   and privacy rules (each person can only ever see their own records). It is safe to run again.
3. In **Authentication > Providers**, keep Email on and turn on **Anonymous sign-ins** (used by
   "Continue anonymously").
4. In **Authentication > Email Templates**, edit the "Magic Link" template so it includes
   `{{ .Token }}`. That sends people a 6 digit code instead of a link.
5. Copy `.env.example` to `.env` and fill in the two values from **Project Settings > API**.
6. Restart `npx expo start`.

### How the pharmacy updates an order

Until there is a pharmacy dashboard, staff can open **Table Editor > orders** in Supabase and change the
`status` column. The app updates the person's screen. The allowed values are `pending`, `approved`,
`in_transit`, `arrived`, `delivered`, `ready` (pickup), `picked_up` and `cancelled`.

## Privacy features

- A 4 digit PIN locks the app, and it locks again after a minute in the background.
- Reminders never show medicine names on the lock screen.
- Every screen is behind sign-in and the PIN, including links that open the app directly.
- People can use the app anonymously with an avatar instead of a photo.

## What still uses sample content

These parts look and behave like the design but need a real service before launch:

- **Video calls** show your own camera only. A provider such as Daily or Agora is needed for real calls.
- **Doctor replies** in chat are automatic examples. Real doctors need a staff app or dashboard.
- **Rider location** on the tracking map is illustrated, not live GPS.
- **Doctors, pharmacies and articles** come from `src/data/catalog.ts`.
- **Google and Apple sign-in** and **scanning a medicine label** are not connected yet.

## Publishing to the app stores

Use [EAS Build](https://docs.expo.dev/build/introduction/) (`npx eas build`) to make the iPhone and
Android builds, then submit them with `npx eas submit`. You'll need an Apple Developer account and a
Google Play Developer account.

## Landing page

The `website` folder holds the Qovra landing page. See `website/README.md`.

## Where things are

- `src/app/` holds the screens. The folder names match the app's sections.
- `src/components/` holds shared pieces such as buttons, cards and the tab bar.
- `src/theme/tokens.ts` holds colours, fonts and spacing taken from the Figma design.
- `src/lib/store.tsx` handles sign-in and saving data, locally or in Supabase.
- `supabase/schema.sql` is the database setup.
- `website/` is the landing page.
