# Thanuwa: Phase 0 analysis and production plan

Status: **draft for approval.** No code has been written yet.
Source analysed: `Thanuwa_guitar_school_2.html` (1,075 lines, ~140 KB, 41 `innerHTML` writes, 20 `tz-` localStorage keys).

---

## 1. What the prototype actually contains

| Area       | Prototype code                                                                                                                                                                                                                | Notes for the port                                                                  |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Shell      | sticky header, `#nav`, mobile `#tabbar`, footer, waves, SVG sprite (mascot, sun, palm, cloud, note, vinyl, lv0–lv5, 9 tool icons)                                                                                             | Sprite stays inline (it is small and used everywhere).                              |
| Theme      | 5 accents (`data-accent`), `light-dark()` tokens, `:root[data-theme]` hook (no UI sets it yet)                                                                                                                                | Keep tokens verbatim. Add a fallback, see 3.1.                                      |
| Theory     | `NOTES/SH/IDX`, `CHORD_RE`, `CH` (41 shapes), `EASY_ALT`, `EASY`, E/A barre templates, `shapeFor`, `transposeChord`, `capoFind`, `nameFromShape`, `levelOf`                                                                   | Pure functions. Easy to type and unit-test.                                         |
| ChordPro   | `parseCP`, `songChords`, `renderSheet` (lyric lines and bar grids), `toCho`, `toText`, `convertAbove`                                                                                                                         | Split the parser from the renderer.                                                 |
| Audio      | Karplus-Strong buffers (cached per MIDI note), `strumShape`, `arpShape`, `mute`, `click`, look-ahead schedulers (`setInterval` 25 ms) for play-along, metronome and strum trainer                                             | Merge the three schedulers into one transport.                                      |
| Learn      | `LEVELS` (6 levels × 5 lessons = 30, ids `0a`–`5e`), `PROBS` (10 fixes), XP 20 per tick                                                                                                                                       | Content becomes i18n JSON. Lesson ids stay.                                         |
| Songs      | `STARTERS` (4 originals), `POPULAR` (16 chords-only), filters/sort, player panel, transpose, capo tip, easy shapes, font size, favourites, likes, .cho/.txt/copy, play-along with speed                                       | Curated songs move into the DB as `editorial` and are also bundled for offline use. |
| Add song   | form, template, chords-only template, convert chords-above-lyrics, live preview, rights checkbox, DB write or local fallback                                                                                                  | Gets a moderation queue.                                                            |
| Chords     | 4 collections, free search, chord namer SVG                                                                                                                                                                                   |                                                                                     |
| Practice   | tuner (reference tones + loop), metronome (+tap tempo, 6/8 accents), strum trainer (8 patterns × 8 progressions), one-minute changes (+Space key), ear trainer (3 levels), fretboard quiz, capo finder, practice log + streak |                                                                                     |
| Community  | classes (city filter, form), requests (votes), chords-wanted (static `WANTED`)                                                                                                                                                |                                                                                     |
| Engagement | XP, 8 badges, today's plan (10/20/30 min), streak, confetti, toasts                                                                                                                                                           |                                                                                     |
| Guidance   | onboarding (3 steps, can pre-complete levels), 8 tours (home, learn, songs, player, add, chords, practice, community), settings modal                                                                                         |                                                                                     |

### Prototype-only code to remove or replace

1. `window.claude?.use?.('db')`: songs/requests/classes `onSnapshot`, `doc().set/update`.
2. `window.claude?.use?.('downloads')`: replace with a Blob + `<a download>` (and the Web Share API on mobile).
3. The `self.claude?.hot` module script at the end.
4. Two more you didn't list: `addEventListener('claude:export', …)` and `<meta name="claude:search">`. Both go too, and the meta gets a real `description`.

### Bugs and risks found while reading (all fixed during the port unless noted)

1. **`light-dark()` has no fallback.** It needs Chrome 123+ / Safari 17.5+. On older iOS, or old WebViews that never update, every colour token is invalid and the site loses its palette. That matters for budget Android and older iPhones in Sri Lanka. Fix: PostCSS (`postcss-preset-env`) emits a `prefers-color-scheme` fallback. Same for `color-mix()`.
2. **Sinhala and `convertAbove`.** Chords are inserted at UTF-16 code-unit offsets (`y.slice(0,o)`), which can split a grapheme cluster (a consonant from its vowel sign, or a ZWJ conjunct such as ප්‍ර) and break rendering. Fix: snap insert points to grapheme boundaries with `Intl.Segmenter`. Add tests with Sinhala fixtures.
3. **Likes and votes are read-modify-write from the client** (`likes:(cur.likes||0)+1`), so concurrent clicks are lost and anyone can set any number. Dedupe is per device (`tz-liked`, `tz-voted`). Fix: per-user rows plus counter triggers.
4. **Display labels used as data keys.** Pattern names (`'Pop D-DU-UDU (4/4)'`), languages (`'Sinhala'`), filter chips (`'My songbook ★'`) and the onboarding goal are stored and compared as English labels. Translation would break them. Fix: stable ids (`pop`, `baila`, `si`, `fav`…), with a migration map for stored values.
5. **Song ids.** Favourites, recents and lesson links (`song:'b-grace'`) use ids like `p-kawada`. SEO wants slugs. Fix: a `legacy_id` column plus slugs (`/songs/kawada-ho`), and local data is migrated.
6. **Keyboard and screen-reader gaps.** `.cbox` has `tabindex=0` but Enter/Space do nothing. Chord spans in the sheet, strip and mini diagrams can't be focused. The chord namer and fretboard SVGs only respond to the mouse. Modals have no focus trap or focus return, and Esc doesn't close settings/welcome. `#toast` isn't a live region. The tour card has `role=dialog` but no label or `aria-modal`.
7. **Audio keeps running across pages.** The metronome, strum trainer and tuner loop keep going after navigation. That may be intended, but there's no global stop. I'll keep the behaviour and add a mini "now playing" stop control.
8. **Scheduler throttling.** `setInterval` slows down in background tabs and on low-end phones. Fix: a worker clock with the same look-ahead.
9. **Play-along timing.** Every chord, even a mid-line lyric chord, gets one full pattern cycle (a bar), so lyric sheets drift from the real song. I'll keep this as the default and add optional per-line bar counts later (Phase 5).
10. Small things: an empty `if` in `wRender`, the `pa.on=true;paStop()` hack, a `'|'` in a request title breaks `data-want` splitting, 10–11 px tab labels at <400 px (contrast/size). The `#community` Space-key check uses the hash and will need updating for path routing.

---

## 2. Architecture plan

### 2.1 Stack decision (with reasons)

| Concern       | Choice                                                                                                                                                        | Why                                                                                                                                                                                                                                                                                                                                                    |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Build         | **Vite + TypeScript (strict)**                                                                                                                                | As requested.                                                                                                                                                                                                                                                                                                                                          |
| UI            | **Preact + `@preact/signals`** (~5 KB)                                                                                                                        | The prototype is almost all string templates written with `innerHTML`. JSX escapes by default, which makes "never innerHTML user data" true by construction rather than by discipline. Signals map 1:1 onto the prototype's module-level state (`xp`, `cur`, `tr`, `easy`…). Vanilla TS would mean re-implementing a templating and escaping layer.    |
| Routing       | **`preact-iso`** (lazy routes and pre-rendering built in), **path URLs** instead of hashes                                                                    | `/songs/kawada-ho` needs real paths. An inline script redirects old `#learn`-style links.                                                                                                                                                                                                                                                              |
| Pre-render    | `@preact/preset-vite` prerender at build time, using a route list generated from approved songs                                                               | Static HTML per song for SEO and fast first paint, then hydration. New approvals trigger a debounced rebuild (see 2.6). Unknown slugs fall back to client-side fetch, so nothing 404s while waiting.                                                                                                                                                   |
| ChordPro      | **Our own typed parser** (the prototype's, hardened) and **not ChordSheetJS by default**                                                                      | Our renderer is custom (bar grids, tappable chord spans that play-along indexes, Sinhala segments), and the parser is ~40 lines. ChordSheetJS is much heavier for little gain. I'll measure its gzipped cost in Phase 1 and switch if you prefer. Output stays ChordPro-compatible (`{title}`, `{key}`, `{capo}`, `{tempo}`, `{c:}`, `{soc}`/`{sov}`). |
| Backend       | **Supabase** (Postgres + Auth + RLS), region **Mumbai (ap-south-1)**, the closest to Sri Lanka                                                                | As requested.                                                                                                                                                                                                                                                                                                                                          |
| Data access   | Typed client from `supabase gen types`. Anonymous reads use the PostgREST client only, and the auth client is lazy-loaded on sign-in or when a session exists | Keeps the first-load bundle small.                                                                                                                                                                                                                                                                                                                     |
| Hosting       | **Cloudflare Pages** (recommended)                                                                                                                            | Free, unmetered bandwidth (Vercel's free tier caps bandwidth), automatic preview deploys per branch/PR, a CDN close to Sri Lanka, headers/redirects via `_headers`/`_redirects`. Vercel works too, and nothing here locks us in.                                                                                                                       |
| PWA           | `vite-plugin-pwa` (Workbox) + `idb-keyval`                                                                                                                    | See 2.7.                                                                                                                                                                                                                                                                                                                                               |
| Tests         | Vitest, Playwright, **pgTAP via `supabase test db`** for RLS                                                                                                  | RLS is the security boundary, so it gets its own tests.                                                                                                                                                                                                                                                                                                |
| Observability | Umami (privacy-friendly, cookieless, self-host or cloud), Sentry (lazy-loaded, no PII, sampled)                                                               | Plausible is fine too but paid.                                                                                                                                                                                                                                                                                                                        |

### 2.2 Repository layout

```
thanuwa/
├─ index.html                     # shell markup + inline sprite + hash→path redirect
├─ prototype/thanuwa_index.html   # untouched reference for visual comparison
├─ public/                        # icons, manifest images, robots.txt, _headers, _redirects
├─ src/
│  ├─ main.tsx  app.tsx  routes.tsx
│  ├─ styles/                     # tokens.css (verbatim), base.css, shell.css,
│  │                              # home.css learn.css songs.css … (copied per <style> block)
│  ├─ i18n/  en.json si.json ta.json  index.ts (typed keys, Intl.PluralRules)
│  ├─ content/                    # ids + structure only, text lives in i18n
│  │   levels.ts problems.ts patterns.ts progressions.ts chord-collections.ts
│  │   tours.ts onboarding.ts badges.ts starter-songs.ts cities.ts
│  ├─ theory/                     # pure, 100% unit-tested
│  │   notes.ts chord-name.ts (CHORD_RE, parse) shapes.ts (CH, EASY_ALT, templates)
│  │   shape-for.ts transpose.ts capo.ts namer.ts difficulty.ts
│  ├─ chordpro/  parse.ts  convert-above.ts  export.ts (cho/txt)  model.ts
│  ├─ audio/
│  │   context.ts  karplus.ts  sampler.ts  voices.ts (strum/arp/mute/click)
│  │   transport.ts + clock.worker.ts      # one scheduler for metronome/strum/play-along
│  │   tuner/ mic.ts  pitch.worklet.ts  yin.ts
│  ├─ state/                      # signals + persistence
│  │   storage.ts (typed tz- key registry)  progress.ts  settings.ts  songbook.ts
│  │   sync.ts (local ⇄ account, first sign-in migration)
│  ├─ data/  supabase.ts  songs.ts  requests.ts  classes.ts  reports.ts  moderation.ts
│  │         adapter.ts (interface)  local-adapter.ts  supabase-adapter.ts
│  ├─ ui/    Btn Chip Card Band Wave Modal(focus trap) Panel Toast Confetti Ring
│  │         ChordDiagram Neck Fretboard Seg …
│  └─ features/
│      home/ learn/ songs/(Grid, Card, Player, PlayAlong, AddSong, Sheet)
│      chords/(Grid, Namer) practice/(Tuner, Metronome, StrumTrainer, Changes,
│      EarTrainer, FretQuiz, CapoFinder, PracticeLog) community/(Classes, Requests,
│      Wanted) tours/ onboarding/ settings/ auth/ admin/
├─ supabase/  config.toml  migrations/*.sql  seed.sql  tests/*.test.sql  functions/
├─ scripts/   build-routes.ts  og-images.ts (satori + resvg)  sitemap.ts
├─ tests/     e2e/*.spec.ts   visual/*.spec.ts (+ baselines from the prototype)
└─ .github/workflows/ ci.yml  lighthouse.yml
```

### 2.3 Keeping the look pixel-close

- CSS is copied **verbatim** from each inline `<style>` block into per-feature files. Only selectors that `#id` hooks need are touched. No redesign, no CSS-in-JS.
- Markup keeps the same element/class structure, so the CSS still applies.
- **Visual regression:** Playwright screenshots the _prototype file itself_ (with `claude` stubbed so it runs in offline mode) as the baseline at 360 and 1280 px, for each page plus the player, add panel, welcome, settings and a tour step. The new build is diffed against it (`toHaveScreenshot`, small threshold, animations disabled). Differences we intend (e.g. a "Pending review" chip) get reviewed and re-baselined explicitly.

### 2.4 State, storage and migration

- `storage.ts` keeps reading the **same 20 `tz-` keys** (`accent, badges, changes, classes, done, earbest, fav, liked, log, mysongs, prof, recent, reqs, seen, sfilter, shared, today, tours, voted, xp`), behind a typed, versioned wrapper (`tz-v`, schema 2).
- Value migrations run once: label to id (patterns, languages, filter chip, goal) and legacy song id to slug (fav, recent).
- **Signed-out users keep everything working offline**, exactly like the prototype's offline mode, including "saved on this device" songs.
- **First sign-in on a device:** the RPC `merge_local_progress(payload)` merges in one transaction. Lessons and badges: union. Practice days: per-day max (so two devices aren't double counted). Change scores: append and dedupe. XP and ear-best: max. Favourites: union. The device then records `tz-synced:<uid>`. After that, writes go to the server optimistically and are mirrored locally for offline use. Local-only songs are offered for submission ("Send to review?").

### 2.5 Audio architecture

- **Transport:** one look-ahead scheduler whose tick comes from a Worker, so background tabs aren't throttled. It is used by the metronome, strum trainer and play-along. Visual updates come from a `requestAnimationFrame` loop reading the scheduled-event queue, replacing dozens of `setTimeout`s.
- **Voices:** Karplus-Strong stays as the instant, zero-download default (tuned: per-string damping, a body filter, slight detune per string, humanised strum spread). An optional **sampled guitar** (a few notes per octave, re-pitched, Opus or AAC, about 300–600 KB) loads lazily and is cached by the service worker. It is never loaded on Save-Data.
- **Play-along:** follows the song's tempo and pattern id (as now), plus a count-in bar, speed 50–120%, tap-tempo to set the BPM, loop of a section, and pause/resume.
- **Mic tuner:** `getUserMedia` → AudioWorklet → YIN (with a parabolic-interpolation fallback to autocorrelation) gives a needle UI of ±50 cents, auto string detection, an adjustable A4 (432–446 Hz) and a noise gate. If permission is denied or unavailable, the current reference tones remain as a tab.

### 2.6 SEO, sharing and pre-rendering

- Pre-rendered routes: `/`, `/learn`, `/songs`, `/songs/:slug` (each approved song), `/chords`, `/practice`, `/community`. Optional later: `/chords/:name` pages (e.g. "Ebm chord"), which are a strong search target.
- Each song page gets a `<title>`, meta description, canonical URL, Open Graph and Twitter tags, and an **OG image generated at build** (satori + resvg, in the vinyl-card style).
- JSON-LD: `WebSite` + `SearchAction` site-wide, `MusicComposition` per song, `Course` for the learning path.
- `sitemap.xml` and `robots.txt` are generated at build.
- **Rebuild on approval:** `pg_cron` runs every 30 min; if songs were approved since the last build, `pg_net` POSTs the Cloudflare deploy hook. The hook URL lives in Supabase Vault, never in the repo.
- Slugs for Sinhala titles: the add-song form gets an optional "Title in English letters" field (`title_latin`), with transliteration as the fallback. Moderators can edit slugs before approval.

### 2.7 PWA and caching

- Precache: the app shell, route chunks, sprite, fonts, starter and curated songs JSON, lesson content.
- Runtime caching: song list API is stale-while-revalidate; song pages are network-first with a cache fallback; audio samples and OG images are cache-first.
- **Offline songbook:** favourites and the last 20 opened songs are stored whole in IndexedDB, so they open in airplane mode. All practice tools work offline (except the mic tuner, which needs no network anyway).
- An "Update available" toast in the existing toast style. An installable manifest with maskable mascot icons, `lang`, `theme_color` and iOS meta tags.

### 2.8 Performance budget (mobile, Moto G-class, slow 4G)

- Initial JS ≤ 70 KB gzipped (Preact, router, shell, home). Every other route, panel, the tours, onboarding, admin, the Supabase auth client and Sentry are lazy-loaded.
- Fonts: self-hosted via `@fontsource` (Lilita One, Nunito variable, Noto Sans Sinhala), with `unicode-range` subsets, `font-display: swap`, size-adjusted fallbacks to avoid layout shift, and only the Lilita and Nunito Latin subsets preloaded.
- Lighthouse CI in GitHub Actions fails the build below 90 on any of the four categories.

### 2.9 Security baseline

- A lint rule bans `innerHTML`, `outerHTML`, `insertAdjacentHTML` and `dangerouslySetInnerHTML`. The one allowed exception is the static, build-time sprite.
- URLs are validated (`https:` only for video/contact links, contact links get `rel="noopener nofollow ugc"`).
- A strict CSP via `_headers` (no inline script except the hashed redirect snippet), plus `Permissions-Policy: microphone=(self)`.
- Server-side length and format checks in Postgres `check` constraints, mirrored client-side.
- The anon key is public by design. **All authorisation is in RLS.** The service-role key never ships to the client or to CI builds.

---

## 3. Database schema and RLS

### 3.1 Design notes

- Content moves through `pending → approved | rejected`, plus `taken_down` (moderator only, cannot be edited back by the owner).
- Counters (`like_count`, `vote_count`) are maintained by `SECURITY DEFINER` triggers. Guard triggers stop non-moderators from setting moderation or counter columns. A guard is skipped when `current_user` isn't `authenticated`/`anon`, which is how the counter triggers (running as owner) get through.
- RLS `WITH CHECK` runs _after_ BEFORE triggers, so the guard can force `owner_id = auth.uid()` and the policy then verifies it.
- Rate limits are BEFORE INSERT triggers (moderators are exempt). Sign-up and OTP are additionally protected by Supabase Auth CAPTCHA (Cloudflare Turnstile).
- Lesson content stays in the app (versioned with the code and i18n). Only _progress_ is in the DB.

### 3.2 Migration `0001_core.sql`

```sql
create extension if not exists citext;
create extension if not exists pg_trgm;

-- ---------- enums ----------
create type user_role       as enum ('user','moderator','admin');
create type content_status  as enum ('pending','approved','rejected','taken_down');
create type song_kind       as enum ('lyrics_chords','chords_only');
create type song_source     as enum ('editorial','community');
create type song_lang       as enum ('si','en','ta','instrumental');
create type class_mode      as enum ('physical','online','both');
create type class_level     as enum ('beginner','all','intermediate','advanced');
create type request_status  as enum ('open','fulfilled','removed');
create type report_target   as enum ('song','class','request');
create type report_reason   as enum ('copyright','wrong_chords','spam','offensive','personal_info','other');
create type report_status   as enum ('open','resolved','dismissed');

-- ---------- profiles ----------
create table profiles (
  id            uuid primary key references auth.users on delete cascade,
  display_name  text check (char_length(display_name) <= 60),
  role          user_role not null default 'user',
  is_banned     boolean   not null default false,
  created_at    timestamptz not null default now()
);
-- profile row created by trigger on auth.users insert (handle_new_user)

create view public_profiles as select id, display_name from profiles;   -- safe public subset

create function is_moderator() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles
                 where id = auth.uid() and role in ('moderator','admin') and not is_banned)
$$;
create function can_contribute() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and not is_banned)
$$;

-- ---------- songs ----------
create table songs (
  id               uuid primary key default gen_random_uuid(),
  slug             citext unique not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  legacy_id        text unique,                       -- 'p-kawada', 'b-grace' …
  title            text not null check (char_length(title) between 1 and 120),
  title_latin      text check (char_length(title_latin) <= 120),
  artist           text not null default '' check (char_length(artist) <= 120),
  lang             song_lang not null,
  key              text check (char_length(key) <= 8),
  capo             smallint not null default 0 check (capo between 0 and 11),
  tempo            smallint check (tempo between 40 and 220),
  strum_pattern    text check (strum_pattern ~ '^[a-z0-9-]{1,24}$'),
  kind             song_kind not null,
  body             text not null check (char_length(body) between 1 and 20000),
  video_url        text check (video_url ~ '^https://'),
  credit_name      text check (char_length(credit_name) <= 60),   -- "Your name" field
  source           song_source not null default 'community',
  rights_confirmed boolean not null default false,
  owner_id         uuid references profiles on delete set null,
  status           content_status not null default 'pending',
  popularity       int not null default 0,                         -- editorial ranking
  like_count       int not null default 0,
  moderation_note  text,
  reviewed_by      uuid references profiles,
  reviewed_at      timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  check (source = 'editorial' or rights_confirmed)
);
create index songs_listing on songs (status, popularity desc, created_at desc);
create index songs_search  on songs using gin
  ((title || ' ' || coalesce(title_latin,'') || ' ' || artist) gin_trgm_ops);
create index songs_owner   on songs (owner_id);

create table song_revisions (                -- audit trail for edits and takedowns
  id         bigint generated always as identity primary key,
  song_id    uuid not null references songs on delete cascade,
  body       text not null,
  edited_by  uuid references profiles,
  created_at timestamptz not null default now()
);

create table song_likes (
  song_id    uuid references songs on delete cascade,
  user_id    uuid references profiles on delete cascade default auth.uid(),
  created_at timestamptz not null default now(),
  primary key (song_id, user_id)
);

-- ---------- requests (also powers "Chords wanted" via featured_label) ----------
create table song_requests (
  id                uuid primary key default gen_random_uuid(),
  title             text not null check (char_length(title) between 2 and 120),
  created_by        uuid references profiles on delete set null default auth.uid(),
  status            request_status not null default 'open',
  featured_label    text check (char_length(featured_label) <= 30),  -- 'Trending now', 'Classic'…
  fulfilled_song_id uuid references songs on delete set null,
  vote_count        int not null default 0,
  created_at        timestamptz not null default now()
);
create table request_votes (
  request_id uuid references song_requests on delete cascade,
  user_id    uuid references profiles on delete cascade default auth.uid(),
  created_at timestamptz not null default now(),
  primary key (request_id, user_id)
);

-- ---------- classes ----------
create table cities (id text primary key, sort smallint not null);   -- names come from i18n
create table classes (
  id              uuid primary key default gen_random_uuid(),
  owner_id        uuid references profiles on delete cascade,
  name            text not null check (char_length(name) between 2 and 80),
  city            text not null references cities,
  mode            class_mode not null,
  level           class_level not null,
  fee_lkr         int check (fee_lkr between 0 and 1000000),
  contact         text not null check (char_length(contact) between 3 and 120),
  about           text check (char_length(about) <= 240),
  status          content_status not null default 'pending',
  moderation_note text,
  reviewed_by     uuid references profiles,
  reviewed_at     timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index classes_listing on classes (status, city, created_at desc);

-- ---------- reports and moderation ----------
create table reports (
  id          uuid primary key default gen_random_uuid(),
  target_type report_target not null,
  target_id   uuid not null,
  reporter_id uuid not null references profiles on delete cascade default auth.uid(),
  reason      report_reason not null,
  details     text check (char_length(details) <= 500),
  status      report_status not null default 'open',
  created_at  timestamptz not null default now(),
  unique (target_type, target_id, reporter_id)
);
create table moderation_log (
  id          bigint generated always as identity primary key,
  actor_id    uuid references profiles,
  action      text not null,          -- approve | reject | take_down | restore | edit | ban
  target_type report_target,
  target_id   uuid,
  note        text,
  created_at  timestamptz not null default now()
);

-- ---------- user progress (mirrors tz- keys) ----------
create table user_progress (
  user_id      uuid primary key references profiles on delete cascade default auth.uid(),
  xp           int not null default 0 check (xp >= 0),
  badges       text[] not null default '{}',
  ear_best     int not null default 0,
  shared_count int not null default 0,
  onboarding   jsonb,                 -- {lvl, goal, mins}      ← tz-prof
  settings     jsonb not null default '{}',  -- accent, tours, seen, songFilter, locale
  today_plan   jsonb,                 -- {d, done[]}            ← tz-today
  updated_at   timestamptz not null default now()
);
create table lesson_completions (
  user_id uuid references profiles on delete cascade default auth.uid(),
  lesson_id text check (lesson_id ~ '^[0-9][a-z]$'),
  completed_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);
create table practice_days (                      -- ← tz-log
  user_id uuid references profiles on delete cascade default auth.uid(),
  day date, minutes int not null check (minutes between 0 and 1440),
  primary key (user_id, day)
);
create table change_scores (                      -- ← tz-changes
  id bigint generated always as identity primary key,
  user_id uuid not null references profiles on delete cascade default auth.uid(),
  pair text not null check (char_length(pair) <= 20),
  day date not null, changes int not null check (changes between 0 and 300),
  unique (user_id, pair, day, changes)
);
create table favourites (                          -- ← tz-fav
  user_id uuid references profiles on delete cascade default auth.uid(),
  song_id uuid references songs on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, song_id)
);
```

### 3.3 Guard, counter and rate-limit triggers (`0002_triggers.sql`, abridged)

```sql
-- Non-moderators can't set moderation, ownership or counter columns; edits go back to review.
create function songs_guard() returns trigger language plpgsql as $$   -- SECURITY INVOKER on purpose
begin
  if current_user not in ('authenticated','anon') or is_moderator() then
    new.updated_at := now(); return new;
  end if;
  if tg_op = 'INSERT' then
    new.owner_id := auth.uid(); new.status := 'pending'; new.source := 'community';
    new.like_count := 0; new.popularity := 0; new.legacy_id := null;
    new.reviewed_by := null; new.reviewed_at := null; new.moderation_note := null;
  else
    if old.status = 'taken_down' then raise exception 'taken_down' using errcode = 'P0001'; end if;
    new.id := old.id; new.owner_id := old.owner_id; new.source := old.source; new.slug := old.slug;
    new.like_count := old.like_count; new.popularity := old.popularity; new.legacy_id := old.legacy_id;
    new.reviewed_by := old.reviewed_by; new.reviewed_at := old.reviewed_at;
    new.status := 'pending';                                   -- any owner edit is re-reviewed
  end if;
  new.updated_at := now(); return new;
end $$;
create trigger a_songs_guard before insert or update on songs for each row execute function songs_guard();
-- same pattern: classes_guard, requests_guard (forces status 'open', featured_label null, vote_count 0)

create function bump_like() returns trigger language plpgsql security definer set search_path=public as $$
begin
  update songs set like_count = like_count + case when tg_op='INSERT' then 1 else -1 end
   where id = coalesce(new.song_id, old.song_id);
  return null;
end $$;
create trigger song_likes_count after insert or delete on song_likes for each row execute function bump_like();
-- same for request_votes → song_requests.vote_count; the creator's vote is auto-inserted after a request insert

create function rate_limit() returns trigger language plpgsql security definer set search_path=public as $$
declare n int;
begin
  if is_moderator() then return new; end if;
  execute format('select count(*) from %I where %I = auth.uid() and created_at > now() - $1::interval',
                 tg_table_name, tg_argv[0]) into n using tg_argv[2];
  if n >= tg_argv[1]::int then raise exception 'rate_limited' using errcode = 'P0001'; end if;
  return new;
end $$;
create trigger b_songs_rl    before insert on songs         for each row execute function rate_limit('owner_id','5','1 day');
create trigger b_classes_rl  before insert on classes       for each row execute function rate_limit('owner_id','3','1 day');
create trigger b_requests_rl before insert on song_requests for each row execute function rate_limit('created_by','10','1 day');
create trigger b_reports_rl  before insert on reports       for each row execute function rate_limit('reporter_id','20','1 day');

-- Optional auto-hide: 3 distinct open copyright/offensive reports put approved content back to 'pending'.
```

### 3.4 RLS policies (`0003_rls.sql`)

```sql
alter table profiles enable row level security;  -- and every other table below

-- profiles
create policy p_self_read   on profiles for select using (id = auth.uid() or is_moderator());
create policy p_self_update on profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
revoke update on profiles from authenticated;
grant  update (display_name) on profiles to authenticated;        -- role and is_banned only via admin RPC

-- songs: anyone reads approved; owners see their own; moderators see all
create policy s_read   on songs for select using (status = 'approved' or owner_id = auth.uid() or is_moderator());
create policy s_insert on songs for insert to authenticated with check (owner_id = auth.uid() and can_contribute());
create policy s_update on songs for update to authenticated
  using (owner_id = auth.uid() or is_moderator()) with check (owner_id = auth.uid() or is_moderator());
create policy s_delete on songs for delete to authenticated using (owner_id = auth.uid() or is_moderator());

create policy sr_read on song_revisions for select using (is_moderator() or exists
  (select 1 from songs s where s.id = song_id and s.owner_id = auth.uid()));
-- revisions are written only by trigger (security definer); no insert/update/delete policies

-- likes (one per user, only on approved songs)
create policy l_read   on song_likes for select to authenticated using (user_id = auth.uid());
create policy l_insert on song_likes for insert to authenticated with check (user_id = auth.uid() and can_contribute()
  and exists (select 1 from songs s where s.id = song_id and s.status = 'approved'));
create policy l_delete on song_likes for delete to authenticated using (user_id = auth.uid());

-- requests: visible unless removed; signed-in users create; owner/moderator edit or delete
create policy r_read   on song_requests for select using (status <> 'removed' or is_moderator());
create policy r_insert on song_requests for insert to authenticated with check (created_by = auth.uid() and can_contribute());
create policy r_update on song_requests for update to authenticated
  using (created_by = auth.uid() or is_moderator()) with check (created_by = auth.uid() or is_moderator());
create policy r_delete on song_requests for delete to authenticated using (created_by = auth.uid() or is_moderator());
create policy v_read   on request_votes for select to authenticated using (user_id = auth.uid());
create policy v_insert on request_votes for insert to authenticated with check (user_id = auth.uid() and can_contribute());
create policy v_delete on request_votes for delete to authenticated using (user_id = auth.uid());

-- classes: same shape as songs
create policy c_read   on classes for select using (status = 'approved' or owner_id = auth.uid() or is_moderator());
create policy c_insert on classes for insert to authenticated with check (owner_id = auth.uid() and can_contribute());
create policy c_update on classes for update to authenticated
  using (owner_id = auth.uid() or is_moderator()) with check (owner_id = auth.uid() or is_moderator());
create policy c_delete on classes for delete to authenticated using (owner_id = auth.uid() or is_moderator());
create policy city_read on cities for select using (true);

-- reports: reporters see their own; moderators see and resolve all
create policy rep_insert on reports for insert to authenticated with check (reporter_id = auth.uid());
create policy rep_read   on reports for select to authenticated using (reporter_id = auth.uid() or is_moderator());
create policy rep_update on reports for update to authenticated using (is_moderator()) with check (is_moderator());

create policy ml_read on moderation_log for select to authenticated using (is_moderator());   -- writes via RPC only

-- personal progress: owner only, all operations
create policy own on user_progress      for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own on lesson_completions for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own on practice_days      for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own on change_scores      for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own on favourites         for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
```

### 3.5 RPCs

- `moderate(target report_target, id uuid, action text, note text, patch jsonb default null)`, SECURITY DEFINER. Checks `is_moderator()`. Can approve, reject, take down, restore, or edit with a patch (moderators can fix chords or slugs before approving). Writes `song_revisions` and `moderation_log`, and resolves the target's open reports on takedown.
- `set_role(user uuid, role user_role)` and `ban(user uuid, banned bool)`: admin only.
- `merge_local_progress(payload jsonb)`: SECURITY INVOKER (RLS applies). Uses the merge rules in 2.4.
- `add_xp(n int, reason text)`: clamps `n` to 0–60 per call. XP is personal and there are no leaderboards, so tamper-resistance beyond that isn't worth the complexity.

### 3.6 RLS tests (pgTAP, `supabase/tests/`)

For each role (anon, user A, user B, moderator, banned user) the tests check read visibility per status, inserts that try to forge `owner_id`, `status`, `like_count` or `popularity`, edits by non-owners, an owner editing approved content (must go back to pending), editing taken-down content, double likes and votes, rate limits, and that progress tables are private.

---

## 4. Moderation, copyright and safety

- **Flow:** a signed-in user submits → `pending`. The user sees their own song with a "Pending review" chip, and a toast says "Sent for review". Moderators approve, edit, reject (with a note shown to the owner) or take down. Approved content appears for everyone.
- **Admin page** `/admin` (lazy-loaded, role-gated in the UI, enforced by RLS and RPCs) has tabs: Pending songs (side-by-side raw text and rendered sheet, a lyric-line counter, and a duplicate check by title/artist trigram similarity) · Pending classes · Reports · Requests (feature/unfeature as "Chords wanted", mark fulfilled) · Users (role, ban) · Log.
- **Report button** on song player, class cards and requests (reason + optional details). Signed in only, one per user per item.
- **Copyright:** editorial popular songs stay `chords_only`. A DB check function rejects any `chords_only` body that contains lyric text (only chords, bar lines and section directives are allowed). The rights checkbox stays mandatory (enforced by a DB constraint). Submissions with more than ~8 lyric lines are auto-flagged as "check lyric length". Takedowns are instant, keep the revisions, and a `takedown@thanuwa.lk` contact goes in the footer. _(This is a practical policy, not legal advice. A short review by a Sri Lankan IP lawyer before launch is worth it.)_
- **Abuse:** Turnstile CAPTCHA on sign-in/OTP, DB rate limits, Supabase Auth rate limits, ban flag, `ugc nofollow` links.

### Copy changes this forces (needs your OK)

| Where                                      | Now                                                      | Proposed                                                                                                              |
| ------------------------------------------ | -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Add-song tour, step 4                      | "Your song appears for everyone, and you earn 30 XP."    | "Moderators check it, then it appears for everyone. You earn 30 XP when it's approved."                               |
| Toast after publish                        | "Published to Songs"                                     | "Sent for review. Thanks!"                                                                                            |
| Class form                                 | "Everything here is shown to everyone…"                  | "…shown to everyone once a moderator approves it."                                                                    |
| Publish/Post/Ask/Like/Vote when signed out | (worked anonymously)                                     | Opens the sign-in sheet: "Sign in to share with the community". Saving on this device still works without an account. |
| DB status line                             | "Connecting to the shared library…" / "Offline preview…" | The same lines, with real states.                                                                                     |

---

## 5. Auth

- Providers: **Google**, **email OTP** (a 6-digit code, which works better than magic links in in-app browsers), **phone OTP** (SMS).
- Phone OTP in Sri Lanka: international SMS through Twilio and similar is costly per message and a target for SMS-pumping fraud. Recommendation: Supabase's **Send SMS Auth Hook** pointed at a local gateway (e.g. Notify.lk / Dialog / Mobitel bulk SMS), plus Turnstile, plus per-number limits. Phone OTP could start restricted to +94 numbers.
- The sign-in UI is a bottom sheet in the existing panel style, opened from Settings ("Your account") and from contribution actions. The header stays unchanged (pixel-close). The avatar or initial sits inside the settings button only when signed in, and that needs your OK.

---

## 6. i18n

- From Phase 1, every UI string goes through `t('key')` with `en.json`, including lessons, problems, tours, onboarding and badges. Doing it during the port is far cheaper than touching every component a second time.
- `si.json` follows in Phase 6, with `ta.json` set up (keys present, English fallback). Keys are type-checked against `en.json`, and plurals use `Intl.PluralRules`.
- Language switcher in Settings, defaulting from `navigator.language`. URL prefixes (`/si/…`) only if we later want Sinhala-UI pages indexed separately (+ `hreflang`). Not needed at first, because song content is already in its own language.
- Sinhala UI copy needs a native-speaker reviewer. I can draft it, but someone fluent must approve it.

---

## 7. Phased roadmap

Each phase ends with a demo build (a preview URL from Phase 1c onwards), a summary of what changed, run instructions and what's next. Each bullet is roughly one reviewable commit.

### Phase 1: Faithful port, offline-first (no backend) — about the largest phase

1a. Scaffold: Vite + TS strict + Preact, ESLint (incl. the no-innerHTML rule) + Prettier, Vitest, Playwright, `.editorconfig`, README skeleton, `.env.example`.
1b. CI: GitHub Actions running lint, typecheck, unit tests and build on every PR.
1c. **Visual baseline:** run the prototype in Playwright (stubbed `claude`) and commit baseline screenshots at 360 and 1280 px.
1d. `theory/` + tests (transpose, capo finder, chord naming, shapeFor, difficulty). Tests are characterisation tests: the prototype's own functions generate the golden outputs, so behaviour is proven identical.
1e. `chordpro/` + tests (parser, chords-above-lyrics converter incl. the Sinhala grapheme fix, .cho/.txt export).
1f. `audio/` port (Karplus-Strong voices, the existing schedulers wrapped in one transport API).
1g. `state/storage` with the same `tz-` keys, plus the label→id migration and tests.
1h. Shell (header, nav, tabbar, footer, sprite, waves, toast, confetti, theme), path routing and hash redirects, and the `Modal` and `Panel` components with focus traps.
1i–1n. Pages, one commit each: Home · Learn · Songs (grid, player, play-along, add-song) · Chords (grid, namer) · Practice (8 tools) · Community (local adapter).
1o. Tours, onboarding and settings, with keyboard and screen-reader fixes.
1p. Visual diff to green (or intentional differences documented), plus Playwright e2e at 360 and 1280 px for the main flows.
**Milestone M1:** the new app matches the prototype visually and functionally in offline mode; tests and CI green; a Cloudflare Pages preview deploy (once you connect the account).

### Phase 2: Supabase and auth

Migrations 0001–0003, seed (cities, 20 curated songs with `legacy_id`s, `WANTED` → featured requests), pgTAP RLS suite in CI, generated types, `SupabaseAdapter` (songs/requests/classes, likes and votes via rows), Google + email OTP + phone OTP sign-in sheet, progress sync + first-sign-in merge, staging and production projects.
**M2:** sign in on two devices and progress follows you; RLS suite green.

### Phase 3: Moderation and copyright safety

Pending flow and owner status chips, `/admin` (queue, edit-before-approve, reject with note, take down, reports, users, log), report button, rate-limit UX (friendly toasts), chords-only lint check, lyric-length flagging, takedown contact, CSP and security headers.
**M3:** a moderator can run the queue end to end; abuse tests pass.

### Phase 4: SEO, PWA and performance

Pre-rendered routes + per-song pages, OG images, sitemap/robots, JSON-LD, rebuild-on-approve cron, self-hosted fonts, lazy routes and bundle budget, `vite-plugin-pwa` (installable, offline songbook, update toast), Lighthouse CI ≥ 90 ×4 at mobile settings.
**M4:** Lighthouse ≥ 90 in CI; a song link shared on WhatsApp/Facebook shows a rich preview; the app works in airplane mode.

### Phase 5: Audio upgrades

Worker-clock transport, rAF visuals, tuned synth, optional sampled guitar (lazy, cached), play-along count-in/loop/tap-tempo/speed slider, **mic tuner** (AudioWorklet + YIN, needle UI, A4 calibration, reference-tone fallback). Pitch-detector unit tests use synthetic signals (±2 cents on sine and Karplus-Strong tones).
**M5:** the tuner works on Android Chrome and iOS Safari; timing stays steady in background tabs.

### Phase 6: i18n

`si.json` (draft → native review), `ta.json` scaffolding, language switcher, Sinhala typography checks (line-height, Noto Sans Sinhala weights), e2e in both languages.
**M6:** a full Sinhala UI.

### Phase 7: Accessibility, observability, launch

An axe-core check in Playwright on every page, keyboard-only play-through of tours, modals, chord diagrams (accessible names like "G major: string 6 fret 3, …"), games and the namer (arrow-key grid). AA contrast audit with fixes kept visually close. Umami, Sentry (lazy, no PII, source maps uploaded from CI), privacy page, `thanuwa.lk` DNS, launch checklist.
**M7:** launch.

---

## 8. Environment variables (to be documented in README.md)

| Variable                                                                 | Where                   | Secret?                              | Purpose                  |
| ------------------------------------------------------------------------ | ----------------------- | ------------------------------------ | ------------------------ |
| `VITE_SUPABASE_URL`                                                      | `.env`, Pages env       | no                                   | Project URL              |
| `VITE_SUPABASE_ANON_KEY`                                                 | `.env`, Pages env       | no (public by design, RLS-protected) | Client key               |
| `VITE_TURNSTILE_SITE_KEY`                                                | `.env`, Pages env       | no                                   | CAPTCHA widget           |
| `VITE_UMAMI_WEBSITE_ID`, `VITE_UMAMI_SRC`                                | Pages env               | no                                   | Analytics                |
| `VITE_SENTRY_DSN`                                                        | Pages env               | no                                   | Error reporting          |
| `SENTRY_AUTH_TOKEN`                                                      | GitHub Actions secret   | **yes**                              | Source-map upload        |
| `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`, `SUPABASE_PROJECT_REF`  | GitHub Actions secrets  | **yes**                              | Apply migrations from CI |
| Google OAuth client id/secret, SMS gateway credentials, Turnstile secret | Supabase dashboard only | **yes**                              | Never in the repo        |
| Cloudflare deploy-hook URL                                               | Supabase Vault          | **yes**                              | Rebuild on approval      |

The service-role key is not needed by the app, the build or CI, and is never committed.

---

## 9. Decisions I need from you

1. **Repository:** there's no git repo in this session yet. Should I create one (e.g. `thanuwa`), or use an existing one?
2. **Stack:** Preact + preact-iso + build-time pre-rendering, Cloudflare Pages, own ChordPro parser. OK?
3. **URLs:** move from `#songs` to `/songs` (old links redirect). OK?
4. **Sign-in requirement:** browsing, all tools and the on-device songbook stay anonymous; publishing, liking, voting, requesting and reporting need sign-in. OK?
5. **Copy changes** in §4 for the moderation flow. OK?
6. **Phone OTP:** willing to use a local SMS gateway via an Auth Hook (needs an account with Notify.lk or similar)? Or start with Google + email only?
7. **Existing data:** is there community content in the prototype's shared storage that should be exported and imported?
8. **Translations and samples:** who reviews Sinhala/Tamil copy? Do you have recorded guitar samples, or should I source CC0 ones?
