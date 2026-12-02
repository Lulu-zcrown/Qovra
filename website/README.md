# Qovra landing page

A simple website that introduces Qovra. It works on desktop, iPad and phones.

## See it
Double-click `index.html` to open it in your browser.

## Put it online
Drag this whole `website` folder onto https://app.netlify.com/drop (free). You get a web address straight away.

## Save sign-up requests
The "Get a secure sign up link" form and the footer "Subscribe" box can save emails to Supabase:
1. Run `supabase/schema.sql` in your Supabase project (it creates the `signup_requests` table).
2. Open `config.js` and fill in `supabaseUrl` and `supabaseAnonKey` (Project Settings > API).
3. See the emails in Supabase under Table Editor > signup_requests. Visitors can add their email but can never read the list.

When the app is in the stores, paste the store links into `appStoreUrl` and `playStoreUrl` in `config.js`.

## Images
Add the photo for the "Healthcare & Community partners" section as `images/partners.jpg`. Until then a soft colour panel shows instead.
