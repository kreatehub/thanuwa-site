-- Thanuwa core schema (docs/PLAN.md §3.2).
create extension if not exists citext;
create extension if not exists pg_trgm;

-- ---------- enums ----------
create type user_role       as enum ('user','moderator','admin');
create type content_status  as enum ('pending','approved','rejected','taken_down');
create type song_kind       as enum ('lyrics_chords','chords_only');
create type song_source     as enum ('starter','editorial','community');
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
  avatar_url    text check (avatar_url ~ '^https://'),
  city          text check (char_length(city) <= 40),
  bio           text check (char_length(bio) <= 280),
  role          user_role not null default 'user',
  is_banned     boolean   not null default false,
  created_at    timestamptz not null default now()
);

-- Safe public subset: shown as "by <name>" on songs and classes.
create view public_profiles with (security_invoker = false) as
  select id, display_name, avatar_url from profiles where not is_banned;

create function is_moderator() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles
                 where id = auth.uid() and role in ('moderator','admin') and not is_banned)
$$;
create function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin' and not is_banned)
$$;
create function can_contribute() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and not is_banned)
$$;

-- ---------- songs ----------
create table songs (
  id               uuid primary key default gen_random_uuid(),
  slug             citext unique not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  legacy_id        text unique,
  title            text not null check (char_length(title) between 1 and 120),
  title_latin      text check (char_length(title_latin) <= 120),
  artist           text not null default '' check (char_length(artist) <= 120),
  lang             song_lang not null,
  key              text check (char_length(key) <= 8),
  capo             smallint not null default 0 check (capo between 0 and 11),
  tempo            smallint check (tempo between 40 and 220),
  strum_pattern    text check (strum_pattern ~ '^[a-z0-9-]{1,24}$'),
  kind             song_kind not null default 'lyrics_chords',
  body             text not null check (char_length(body) between 1 and 20000),
  video_url        text check (video_url ~ '^https://'),
  credit_name      text check (char_length(credit_name) <= 60),
  source           song_source not null default 'community',
  rights_confirmed boolean not null default false,
  owner_id         uuid references profiles on delete set null,
  status           content_status not null default 'pending',
  popularity       int not null default 0,
  like_count       int not null default 0,
  moderation_note  text,
  review_flags     text[] not null default '{}',
  reviewed_by      uuid references profiles,
  reviewed_at      timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  check (source <> 'community' or rights_confirmed)
);
create index songs_listing on songs (status, popularity desc, created_at desc);
create index songs_search  on songs using gin
  ((title || ' ' || coalesce(title_latin,'') || ' ' || artist) gin_trgm_ops);
create index songs_owner   on songs (owner_id);

create table song_revisions (
  id         bigint generated always as identity primary key,
  song_id    uuid not null references songs on delete cascade,
  body       text not null,
  edited_by  uuid references profiles on delete set null,
  created_at timestamptz not null default now()
);

create table song_likes (
  song_id    uuid references songs on delete cascade,
  user_id    uuid references profiles on delete cascade default auth.uid(),
  created_at timestamptz not null default now(),
  primary key (song_id, user_id)
);

-- ---------- requests ----------
create table song_requests (
  id                uuid primary key default gen_random_uuid(),
  title             text not null check (char_length(title) between 2 and 120),
  created_by        uuid references profiles on delete set null default auth.uid(),
  status            request_status not null default 'open',
  featured_label    text check (char_length(featured_label) <= 30),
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
create table cities (id text primary key, sort smallint not null);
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
  actor_id    uuid references profiles on delete set null,
  action      text not null,
  target_type report_target,
  target_id   uuid,
  note        text,
  created_at  timestamptz not null default now()
);

-- ---------- personal progress (mirrors the tz- keys in the browser) ----------
create table user_progress (
  user_id      uuid primary key references profiles on delete cascade default auth.uid(),
  xp           int not null default 0 check (xp between 0 and 1000000),
  badges       text[] not null default '{}',
  ear_best     int not null default 0 check (ear_best between 0 and 100000),
  shared_count int not null default 0 check (shared_count between 0 and 100000),
  onboarding   jsonb,
  settings     jsonb not null default '{}',
  today_plan   jsonb,
  updated_at   timestamptz not null default now()
);
create table lesson_completions (
  user_id      uuid references profiles on delete cascade default auth.uid(),
  lesson_id    text check (lesson_id ~ '^[0-9][a-z]$'),
  completed_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);
create table practice_days (
  user_id uuid references profiles on delete cascade default auth.uid(),
  day     date,
  minutes int not null check (minutes between 0 and 1440),
  primary key (user_id, day)
);
create table change_scores (
  id      bigint generated always as identity primary key,
  user_id uuid not null references profiles on delete cascade default auth.uid(),
  pair    text not null check (char_length(pair) <= 20),
  day     date not null,
  changes int not null check (changes between 0 and 300),
  unique (user_id, pair, day, changes)
);
create table favourites (
  user_id    uuid references profiles on delete cascade default auth.uid(),
  song_id    uuid references songs on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, song_id)
);

-- ---------- new users get a profile and a progress row ----------
create function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}');
  name text := coalesce(meta->>'full_name', meta->>'name', split_part(coalesce(new.email, ''), '@', 1));
  pic  text := meta->>'avatar_url';
begin
  insert into profiles (id, display_name, avatar_url)
  values (new.id, nullif(left(name, 60), ''), case when pic ~ '^https://' then pic end);
  insert into user_progress (user_id) values (new.id);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();
