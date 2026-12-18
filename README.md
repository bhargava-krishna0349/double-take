# Double Take

[Open Double Take](https://double-take-cinema.goofygazelle128.chatgpt.site) on your phone. Explore sample profiles, then use **Sign in** to keep reviews and connect with other adult members.

## How to use the app

1. Choose **Add review**. Pick a film, tap a star for a full rating or tap that star again for a half star. You can select up to three reactions and write a private note.
2. Choose **Join discovery** and confirm you are at least 18 to appear to people who reviewed some of the same films. You can also keep your profile private.
3. In **Discover**, tap an illustration or its film posters to compare ratings. Swipe left to pass or right to like. A real invitation requires confirmation. The curved undo button brings back a passed profile. Sample profiles are fictional.
4. **Matches** groups incoming likes, mutual matches, sent likes and samples. Both people must agree to exchange handles before either one sees a handle. Continue the conversation outside this app. The match screen suggests an opening question.
5. Tap your avatar for privacy settings, a choice of eight illustrated personas, sign-out and home-screen instructions. On iPhone, open Safari and choose Share, then Add to Home Screen. In Android Chrome, use the menu and choose Add to Home screen or Install app. Internet is required for member features.

## Returning to Double Take

Create a Double Take account with a Gmail address and a unique password of at least 12 characters. Enter the six-digit code from your inbox. Returning members sign in with email and password. Sessions last until the access token expires. Signing out clears the browser cookie. Previous ChatGPT profiles remain separate in D1. Do not link them without proof of both identities.

## Vercel deployment

Import this branch as Next.js with Node 22 or later. Use npm ci, npm run build and .next. Run npm test for the local SQLite and simulated authentication tests. Run npm run dev for local development.

The server defaults to the Double Take Supabase project and its public publishable key. Override SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY together to use another project. Never supply a service role key here.

The deployed double-take Edge Function checks the bearer token with Auth before reading or changing profiles. The private Postgres tables in supabase/schema.sql are already provisioned. For a fresh project, apply that migration once and deploy the files produced by node scripts/edge-bundle.mjs with index.ts as entrypoint. Regenerate whenever the shared service, film data or scoring model changes. Cloudflare D1 records are separate.

Before opening registration to the public, configure custom SMTP in Supabase and include {{ .Token }} in the Confirm signup email. Keep email confirmation enabled, use six digits and 600 seconds, set the site URL to the production domain and test with a Gmail inbox.
