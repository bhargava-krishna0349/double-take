# Double Take

[Open Double Take](https://double-take-cinema.goofygazelle128.chatgpt.site) on your phone. Explore sample profiles, then use **Sign in** to keep reviews and connect with other adult members.

## How to use the app

1. Choose **Add review**. Pick a film, tap a star for a full rating or tap that star again for a half star. You can select up to three reactions and write a private note.
2. Choose **Join discovery** and confirm you are at least 18 to appear to people who reviewed some of the same films. You can also keep your profile private.
3. In **Discover**, tap an illustration or its film posters to compare ratings. Swipe left to pass or right to like. A real invitation requires confirmation. The curved undo button brings back a passed profile. Sample profiles are fictional.
4. **Matches** groups incoming likes, mutual matches, sent likes and samples. Both people must agree to exchange handles before either one sees a handle. Continue the conversation outside this app. The match screen suggests an opening question.
5. Tap your avatar for privacy settings, a choice of eight illustrated personas, sign-out and home-screen instructions. On iPhone, open Safari and choose Share, then Add to Home Screen. In Android Chrome, use the menu and choose Add to Home screen or Install app. Internet is required for member features.

## Returning to Double Take

The main page and /login skip the sign-in screen during a valid Sites session. When the provider asks you to sign in again, use the same ChatGPT account. On that Site your profile, alias, avatar, ratings, private notes, likes, blocks and matches are tied to that account in D1. Deleting your data resets it. The app does not save credentials, create login cookies or override provider expiry. Filters, the last tab, skipped profiles and example matches use separate per-profile storage on each device. Sign out on a shared phone.

## Project layout

- app/ contains the public sample deck, protected discovery view, profile and review components, styles and the taste API.
- db/ and drizzle/ contain server-side access checks, queries, schema and migrations.
- public/ and films.json contain the film library, graphics, fonts, icons and web app manifest.
- ml/ contains the deployed logistic regression model, its training script, dependencies, evaluation and limitations. Its score estimates rating agreement using shared films. It was trained on synthetic pairs. It cannot establish romantic compatibility.
- scripts/ contains build helpers and tests. The worker/ entry point runs the Vinext application. The Sites project configuration is in .openai/hosting.json.

## Run the source locally

Use Node.js 24 and npm. Open a terminal in the folder that contains package.json and run these commands.

```sh
npm ci
npm test
npx tsc --noEmit
npm run build
npm run dev
```

Open the local address printed by Vite. The sample deck works without signing in. The sign-in and sign-out routes are provided by ChatGPT Sites in production. Use the live URL for real sign-in. The tests use separate in-memory profiles and SQLite to exercise the protected flows without requiring accounts. To prepare a new local D1 instance, run this after building.

```sh
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_unusual_whirlwind.sql
```

Generate later additive migrations with npm run db:generate and apply pending migrations in order. Sites runs the migrations on deployment. For a separate Site, use a fresh project identity and provision its own D1 binding named DB. A new Site has a separate database and user identities. The source archive contains no live member records, access tokens, browser data or dependencies.

## Security and privacy

The landing page shows only fictional profiles to signed-out visitors. The trusted hosting gateway supplies the site-specific oai-authenticated-user-id header. Never expose the Worker directly to clients able to set this header themselves. The app hashes that ID and ignores the visitor's full name and email. The protected /discover page uses the current identity. The API matches the authenticated visitor and an opaque profile ID to reject stale requests after account switches.

Discovery only shares the alias, illustration, and ratings and reactions for shared films. Private notes stay off match cards. Database operators can access stored records, including notes and offered handles. A withdrawn handle is hidden in the app, though recipients may have saved it already.

## Release considerations

Age is self-attested. Before a wider dating launch, plan for age assurance, rate limits, reporting, moderation and data retention. Confirm commercial rights for the posters listed in poster-sources.json or arrange licensed replacements. No external user datasets were bundled with this project.

## Open the bundled sample

After unzipping the download, open **Double Take Sample.html** in a web browser. The sample uses fictional accounts. Swipes and sample matches reset when you reload it. The sign-in button opens the hosted app and needs internet access. To rebuild the file from source after installing dependencies, run `node scripts/sample.mjs`. The file appears under outputs/.
