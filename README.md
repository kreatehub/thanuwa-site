# Thanuwa

Free guitar lessons, Sinhala and English songs, and practice tools for Sri Lanka.
This repository turns the single-file prototype (`prototype/thanuwa_index.html`) into a production web app.
See [`docs/PLAN.md`](docs/PLAN.md) for the architecture, database schema and roadmap.

## Run locally

Requires Node.js 22 or newer.

```bash
npm install
```

```bash
npm run dev
```

Then open http://localhost:5173.

## Scripts

| Command                   | What it does                                                                               |
| ------------------------- | ------------------------------------------------------------------------------------------ |
| `npm run dev`             | Development server with hot reload                                                         |
| `npm run build`           | Type-check, build to `dist/`, then pre-render every page and song, share images, sitemap   |
| `npm run build:preview`   | Build a private preview to `dist-preview/` (relative paths, opens from any folder or link) |
| `npm run preview`         | Serve the production build on port 4173                                                    |
| `npm run lint`            | ESLint and Prettier check                                                                  |
| `npm run format`          | Format all files with Prettier                                                             |
| `npm test`                | Unit and prototype-parity tests (Vitest)                                                   |
| `npm run e2e`             | Playwright end-to-end and visual tests (builds must exist: run `npm run build` first)      |
| `npm run visual:baseline` | Re-record the reference screenshots from the prototype                                     |
| `npm run icons`           | Redraw the app icons in `public/` from the mascot                                          |

## Visual comparison with the prototype

`tests/visual/__screenshots__/` holds screenshots of the original prototype at 360 px and 1280 px.
The `app-*` Playwright projects render the new app and must match them within 1% of pixels.

Font rendering differs between machines, so CI re-records these screenshots from
`prototype/thanuwa_index.html` on its own runner before comparing. On your own machine, run
`npm run visual:baseline` once before `npm run e2e` if the visual tests fail on every page.

## Private preview

`npm run build:preview` builds into `dist-preview/` with a relative base path. The app works out its
prefix from the address it is loaded at, so the build can be opened from any folder or private link.
The current private preview is a Claude artifact visible only to its owner.

## Hosting (GitHub Pages)

`.github/workflows/deploy.yml` publishes the site to `https://kreatehub.github.io/thanuwa-site/` after every
green CI run on `main` (or by hand: Actions → "Deploy to GitHub Pages" → Run workflow).

- One-time set-up: repository **Settings → Pages → Build and deployment → Source: GitHub Actions**.
  GitHub Pages needs a public repository, or a paid plan for a private one.
- The build uses the base path `/thanuwa/`. All app code uses root paths such as `/songs`; `src/base.ts`
  adds and removes the prefix. With a custom domain (e.g. thanuwa.lk) the base path becomes `/`
  automatically.
- Every page and song is pre-rendered (`learn.html`, `songs/kawada-ho.html`, …), which GitHub Pages
  serves at `/thanuwa/learn` and `/thanuwa/songs/kawada-ho`. The workflow also copies `index.html` to
  `404.html`, so a song shared after the last build still opens.
- Repository variables (Settings → Secrets and variables → Actions → Variables) named like the
  environment variables below are passed to the build.
- Cloudflare Pages or Netlify work the same way, for free, with a private repository: build command
  `npm run build`, output folder `dist`, and the same environment variables.

## Search engines, link previews and offline use

`npm run build` writes a real HTML file for every page and every song (`dist/learn.html`,
`dist/songs/kawada-ho.html`, …) with its own title, description, canonical link, Open Graph and
Twitter tags, and schema.org data (`MusicComposition` for songs, `Course` for the lesson path). It
also draws a 1200×630 share image per song in `dist/og/`, and writes `sitemap.xml` and `robots.txt`.
When the build has a Supabase project, approved community songs are pre-rendered too, so rebuild
the site now and then (or from a Supabase database webhook on approval) to add new songs to search.

The app is installable (web app manifest, icons from the mascot) and works offline: a service worker
keeps the app, fonts and the last songs fetched. When a new version is deployed, a "new version is
ready" banner offers to load it. Fonts are self-hosted, so no request leaves for Google Fonts.

Lighthouse (mobile, local build): performance 92–98, accessibility 98–100, best practices 100, SEO 100.

## Tuner and audio

The tuner listens through the microphone (tap **Use microphone** on the Practice page). Pitch is
measured with the YIN method on the audio thread (an AudioWorklet), about 45 times a second; the
needle shows how many cents sharp or flat you are, which string you are on, and which way to turn
the peg. Concert pitch can be set from A = 432 to 444 Hz. Sound never leaves the device. When the
microphone is refused or missing, the reference tones are still there.

The plucked-string synth is now in tune to within a cent (it was up to 30 cents off on high notes),
and the metronome, strum trainer and play-along keep time in background tabs (their clock runs in
a Worker).

## Languages

The interface is in English, Sinhala (සිංහල) and Tamil (தமிழ்); pick one in Settings → Language.
The choice is remembered on the device and sets the page's `lang`, so screen readers and fonts
follow it. Sinhala and Tamil strings load only when chosen.

- `src/i18n/en.json` is the source. `si.json` is a **draft** covering navigation, home, songs, the
  player, chords, practice tools, the welcome setup and settings; lessons, tours, sign-in and the
  moderation pages still show in English. `ta.json` covers navigation and settings only.
- A missing string falls back to English, never to a raw key.
- Plurals use `Intl.PluralRules`: write `{ "one": "{n} change", "other": "{n} changes" }`.
- `npm test` checks that translations only use keys English has and keep every `{placeholder}`.
- Before launch, a native speaker should review `si.json` and translate the rest of `ta.json`.

## Website pages and demo accounts

Besides the six main sections, every page links in its footer to **About**, **FAQ**, **Contact**,
**Privacy** and **Terms**, and unknown addresses show a friendly **404** page. The contact form stores
messages in the database (moderators read them in Admin → Messages; 5 a day per address). Without a
database it opens the visitor's email app, addressed to `VITE_CONTACT_EMAIL`.

Without a database (the public demo), **sign up, log in, profiles, log out and delete account still
work**: the sign-in code is shown on screen instead of being emailed, and accounts are kept in the
visitor's browser. The sign-in sheet says so. Connect Supabase and the same screens use real accounts.

## Marketing videos

`marketing/` holds seven captioned videos recorded from the real site (TikTok, Reels, Shorts and a
YouTube tutorial) with post captions, hashtags and a posting plan. `npm run videos` records them again.

## Environment variables

None are required: without them the app runs entirely on the device, like the prototype. Copy
`.env.example` to `.env.local` to turn features on. Never commit `.env` files or secrets.

| Variable                  | Secret?                                                | Purpose                                                                                           |
| ------------------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| `VITE_SUPABASE_URL`       | No                                                     | Supabase project URL. Turns on accounts and the shared library                                    |
| `VITE_SUPABASE_ANON_KEY`  | No (public by design, protected by Row Level Security) | Supabase client key                                                                               |
| `VITE_AUTH_PROVIDERS`     | No                                                     | Sign-in methods to show: `google,email,phone` (default all)                                       |
| `VITE_TURNSTILE_SITE_KEY` | No                                                     | Cloudflare Turnstile CAPTCHA on sign-in codes                                                     |
| `VITE_SITE_URL`           | No                                                     | Public address for canonical links, sitemap and share cards (default `https://thanuwa.lk`)        |
| `BASE_PATH`               | No (build only)                                        | Serve from a sub-path, e.g. `/thanuwa/` on GitHub Pages (default `/`)                             |
| `VITE_UMAMI_SRC`          | No                                                     | Umami script address, e.g. `https://cloud.umami.is/script.js`. With the id, turns on visit counts |
| `VITE_UMAMI_WEBSITE_ID`   | No                                                     | Umami website id                                                                                  |
| `VITE_SENTRY_DSN`         | No (public by design)                                  | Sentry project DSN. Turns on error reports                                                        |
| `VITE_CONTACT_EMAIL`      | No                                                     | Address the contact page shows and sends to (default `hello@thanuwa.lk`)                          |
| `VITE_RELEASE`            | No                                                     | Release name attached to error reports, e.g. the git commit                                       |

Secrets never go in the app or this repository. They live in the Supabase dashboard (Google OAuth client
secret, SMS gateway credentials, Turnstile secret key) or in GitHub Actions secrets
(`SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`, `SUPABASE_PROJECT_REF` for applying migrations). The
Supabase service-role key is not used anywhere.

## Accessibility, analytics and error reports

- Every page, the song player and the settings, add-song and welcome dialogs are checked with axe
  (WCAG 2.1 A and AA) in the browser tests. Lighthouse accessibility is 98–100.
- **Analytics (Umami)** count page visits and a few anonymous events (`xp` with the reason, such as
  `lesson`). No cookies, no IP addresses, Do Not Track respected, search words left out.
- **Error reports (Sentry)** collect no user fields, cookies, headers, request bodies or query strings,
  and email addresses and phone numbers are blanked out of error text before sending.
- Both load only after the page is idle, and only when their variables are set. With either one, or
  accounts, switched on, the footer links to `/privacy`, which describes only the services that are on.

## Launch checklist

1. Create the Supabase project (see below) and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
2. Choose hosting: Cloudflare Pages (free, works with this private repository) is recommended; GitHub Pages
   needs the repository to be public or a paid plan.
3. Point `thanuwa.lk` at it (a CNAME at your DNS provider) and set `VITE_SITE_URL=https://thanuwa.lk`.
4. Optional: Umami and Sentry accounts, then their variables.
5. Have a native speaker review `src/i18n/si.json` and complete `ta.json`.
6. Have a Sri Lankan IP lawyer look over the copyright policy and takedown process.
7. Submit `https://thanuwa.lk/sitemap.xml` in Google Search Console.

## Accounts and the database (Supabase)

### Run it locally

Needs Docker.

```bash
npm run db:start          # local Supabase: database, auth, API and a test mailbox at http://127.0.0.1:54324
npm run db:test           # 54 access-rule checks (pgTAP)
npm run build:backend-test && npm run e2e:backend   # sign-in, sync, sharing and moderation in a browser
```

For `npm run dev` with accounts, put the URL and anon key printed by `npm run db:start` in `.env.local`.
Sign-in codes sent by email show up in the local mailbox (Mailpit). The phone number `077 000 0000` always
gets the code `123456` locally.

- `supabase/migrations/`: tables, triggers, Row Level Security and functions. Plan: `docs/PLAN.md` §3.
- `supabase/seed.sql`: cities and the 20 curated songs, generated from `src/content` by `npm run db:seed`
  (a unit test fails if it is out of date).
- `npm run db:types` regenerates `src/data/database.types.ts` after a schema change.

### How accounts work

- Browsing, every practice tool and the on-device songbook need no account.
- Sharing a song, listing a class, requesting a song, liking, voting and reporting ask you to sign in
  (Google, a 6-digit email code, or an SMS code). The action finishes on its own after sign-in, and
  "Save on this device only" is always offered where it makes sense.
- Progress (lessons, XP, streak, badges, practice log, scores, songbook, theme) is merged with the account
  on the first sign-in on a device, then saved within a couple of seconds of each change, and loaded on
  each visit. Signing out clears it from the device; it stays in the account.
- Profile page `/me`: name, city, a short bio, stats, badges, shared songs with their review status,
  songbook, sign-out and account deletion.

### Moderation and copyright

- New songs and classes start as **pending**: only their author (with a "Pending review" chip) and
  moderators see them. Editing an approved song sends it back for review. Taken-down songs can't be edited.
- Moderation page `/admin` (moderators only, enforced by the database): pending songs with the raw text
  beside the rendered sheet, a lyric-line count, automatic flags (long lyrics, possible duplicate,
  non-YouTube link, reported), a duplicate check, edit-before-approve, and approve / reject (with a note to
  the author) / take down. Tabs for classes, reports, requests (feature as "Chords wanted", fulfil, remove),
  users (roles for admins, ban) and a log of every action.
- A **Report** button on shared songs, classes and requests. Three copyright, offensive or privacy reports
  from different people hide the item until a moderator looks at it.
- Curated "chords only" songs can never hold lyrics (a database check). The sharing checkbox is required
  by the database. Rights holders are pointed to `takedown@thanuwa.lk` in the footer and report dialog.
- Daily limits: 5 songs, 3 classes, 10 requests and 20 reports per person (moderators exempt).

This is a practical policy, not legal advice; a short review by a Sri Lankan IP lawyer before launch is
worth it.

### Set up a real Supabase project

1. Create a project at supabase.com (region: Mumbai, closest to Sri Lanka).
2. Apply the schema: `npx supabase link --project-ref <ref>` then `npx supabase db push`, then run
   `supabase/seed.sql` in the SQL editor once.
3. Auth → URL configuration: site URL `https://thanuwa.lk` (or your preview URL) and add it to the redirect
   allow-list.
4. Auth → Email templates → Magic link: paste `supabase/templates/sign_in_code.html` so emails show the
   6-digit code. Set up custom SMTP (Auth → SMTP) before launch; the built-in sender is only for testing.
5. Auth → Providers → Google: create an OAuth client in Google Cloud (authorised redirect URI
   `https://<ref>.supabase.co/auth/v1/callback`) and paste its id and secret.
6. Phone sign-in: SMS to Sri Lankan numbers through Twilio is costly. Use Auth → Hooks → Send SMS pointed
   at a local gateway (e.g. Notify.lk), or leave phone out of `VITE_AUTH_PROVIDERS` until then.
7. Optional: Cloudflare Turnstile. Put the secret in Auth → Bot and abuse protection, and the site key in
   `VITE_TURNSTILE_SITE_KEY`.
8. Make yourself an admin in the SQL editor:
   `update profiles set role = 'admin' where id = (select id from auth.users where email = 'you@example.com');`
