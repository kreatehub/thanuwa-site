-- Access rules (docs/PLAN.md §3.6): run with `npm run db:test` (supabase test db).
begin;
create extension if not exists pgtap with schema extensions;
select plan(55);

-- ---------- fixtures ----------
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.lk', '{"full_name":"Amaya"}'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.lk', '{}'),
  ('00000000-0000-0000-0000-00000000000c', 'mod@example.lk', '{"full_name":"Mod"}'),
  ('00000000-0000-0000-0000-00000000000d', 'banned@example.lk', '{}');
update profiles set role = 'moderator' where id = '00000000-0000-0000-0000-00000000000c';
update profiles set is_banned = true where id = '00000000-0000-0000-0000-00000000000d';

create function pg_temp.as_user(uid text) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;
create function pg_temp.as_anon() returns void language sql as $$
  select set_config('role', 'anon', true), set_config('request.jwt.claims', '{"role":"anon"}', true);
$$;
create function pg_temp.as_admin() returns void language sql as $$
  select set_config('role', 'postgres', true), set_config('request.jwt.claims', '', true);
$$;

-- ---------- profiles ----------
select is((select display_name from profiles where id = '00000000-0000-0000-0000-00000000000a'), 'Amaya',
  'new users get a profile named from their sign-in details');
select is((select display_name from profiles where id = '00000000-0000-0000-0000-00000000000b'), 'b',
  'without a name, the email name is used');
select ok(exists(select 1 from user_progress where user_id = '00000000-0000-0000-0000-00000000000a'),
  'new users get a progress row');

select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
select is((select count(*)::int from profiles), 1, 'users see only their own profile');
update profiles set display_name = 'Amaya P', bio = 'Learning Baila' where id = auth.uid();
select is((select display_name from profiles where id = auth.uid()), 'Amaya P', 'users can rename themselves');
select throws_ok($$update profiles set role = 'admin' where id = auth.uid()$$, '42501', null,
  'users cannot make themselves admins');
update profiles set display_name = 'hacked' where id = '00000000-0000-0000-0000-00000000000b';
select pg_temp.as_admin();
select is((select display_name from profiles where id = '00000000-0000-0000-0000-00000000000b'), 'b',
  'users cannot rename someone else');
select pg_temp.as_anon();
select is((select count(*)::int from public_profiles where id::text like '00000000-0000-0000-0000-00000000000_'), 3, 'anyone sees public names, except banned users');
select throws_ok($$select email from public_profiles$$, '42703', null, 'public names never include emails');

-- ---------- songs ----------
select pg_temp.as_anon();
select is((select count(*)::int from songs where legacy_id is not null), 20, 'visitors see the 20 approved curated songs');
select is((select count(*)::int from songs where status <> 'approved'), 0, 'visitors see no pending songs');
select throws_ok($$insert into songs (slug, title, lang, body, rights_confirmed) values ('x', 'X', 'en', '[G]x', true)$$,
  '42501', null, 'visitors cannot add songs');

select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
insert into songs (slug, title, lang, body, rights_confirmed, status, like_count, popularity, owner_id, source)
values ('my-song', 'My Song', 'si', '[G]la [C]la', true, 'approved', 999, 999,
        '00000000-0000-0000-0000-00000000000b', 'editorial');
select results_eq($$select status::text, like_count, popularity, owner_id::text, source::text from songs where slug = 'my-song'$$,
  $$values ('pending', 0, 0, '00000000-0000-0000-0000-00000000000a', 'community')$$,
  'new songs are pending and owned by their author, whatever the request says');
select throws_ok($$insert into songs (slug, title, lang, body, rights_confirmed) values ('no-rights', 'N', 'en', '[G]x', false)$$,
  '23514', null, 'the sharing note must be confirmed');

select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
select is((select count(*)::int from songs where slug = 'my-song'), 0, 'other users cannot see a pending song');
update songs set title = 'Stolen' where slug = 'amazing-grace';
select pg_temp.as_anon();
select is((select title from songs where slug = 'amazing-grace'), 'Amazing Grace', 'users cannot edit songs they do not own');

select pg_temp.as_user('00000000-0000-0000-0000-00000000000d');
select throws_ok($$insert into songs (slug, title, lang, body, rights_confirmed) values ('ban', 'B', 'en', '[G]x', true)$$,
  '42501', null, 'banned users cannot add songs');

select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
select is((select count(*)::int from songs where slug = 'my-song'), 1, 'moderators see pending songs');
select lives_ok($$select moderate('song', (select id from songs where slug = 'my-song'), 'approve', 'Looks good')$$,
  'moderators can approve');
select pg_temp.as_anon();
select is((select count(*)::int from songs where slug = 'my-song'), 1, 'approved songs are public');

select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
update songs set body = '[G]la [D]la' where slug = 'my-song';
select is((select status::text from songs where slug = 'my-song'), 'pending', 'editing an approved song sends it back to review');
select is((select count(*)::int from song_revisions where song_id = (select id from songs where slug = 'my-song')), 2,
  'owners see the revision history of their song');

select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
select lives_ok($$select moderate('song', (select id from songs where slug = 'my-song'), 'take_down', 'Copyright claim')$$,
  'moderators can take songs down');
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
select throws_ok($$update songs set title = 'Back' where slug = 'my-song'$$, 'P0001', 'taken_down',
  'owners cannot edit a taken-down song');
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
select throws_ok($$select moderate('song', (select id from songs where slug = 'amazing-grace'), 'take_down')$$,
  '42501', null, 'users cannot moderate');

-- ---------- likes ----------
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
insert into song_likes (song_id) select id from songs where slug = 'amazing-grace';
select is((select like_count from songs where slug = 'amazing-grace'), 1, 'a like is counted');
select throws_ok($$insert into song_likes (song_id) select id from songs where slug = 'amazing-grace'$$,
  '23505', null, 'one like per person');
select throws_ok($$insert into song_likes (song_id, user_id) select id, '00000000-0000-0000-0000-00000000000a' from songs where slug = 'kawada-ho'$$,
  '42501', null, 'users cannot like for someone else');
delete from song_likes where song_id = (select id from songs where slug = 'amazing-grace');
select is((select like_count from songs where slug = 'amazing-grace'), 0, 'unliking takes the like away');

-- ---------- requests and votes ----------
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
insert into song_requests (title, vote_count, featured_label, status) values ('Sanda Kan Kalare – Someone', 50, 'Hot', 'fulfilled');
select results_eq($$select vote_count, featured_label, status::text from song_requests where title = 'Sanda Kan Kalare – Someone'$$,
  $$values (1, null::text, 'open')$$, 'new requests start open with the author''s own vote');
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
insert into request_votes (request_id) select id from song_requests where title = 'Sanda Kan Kalare – Someone';
select is((select vote_count from song_requests where title = 'Sanda Kan Kalare – Someone'), 2, 'votes are counted');
select throws_ok($$insert into request_votes (request_id) select id from song_requests where title = 'Sanda Kan Kalare – Someone'$$, '23505', null, 'one vote per person');
update song_requests set title = 'Changed' where title = 'Sanda Kan Kalare – Someone';
select is((select count(*)::int from song_requests where title = 'Sanda Kan Kalare – Someone'), 1, 'users cannot edit other people''s requests');
select pg_temp.as_anon();
select is((select count(*)::int from song_requests where title = 'Sanda Kan Kalare – Someone'), 1, 'visitors see open requests');

-- ---------- classes ----------
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
insert into classes (name, city, mode, level, contact, status) values ('Kandy Strings', 'kandy', 'both', 'all', '077 123 4567', 'approved');
select is((select status::text from classes where name = 'Kandy Strings'), 'pending', 'new classes are pending');
select throws_ok($$insert into classes (name, city, mode, level, contact) values ('Lost City Guitar', 'atlantis', 'online', 'all', 'abc')$$,
  '23503', null, 'classes need a known city');
select pg_temp.as_anon();
select is((select count(*)::int from classes where name = 'Kandy Strings'), 0, 'pending classes are hidden from visitors');

-- ---------- reports ----------
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
insert into reports (target_type, target_id, reason, status)
  select 'song', id, 'copyright', 'resolved' from songs where slug = 'kawada-ho';
select is((select status::text from reports where reporter_id = auth.uid()), 'open', 'new reports are open');
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
select is((select count(*)::int from reports), 0, 'users see only their own reports');
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c');
select is((select count(*)::int from reports where reporter_id = '00000000-0000-0000-0000-00000000000b'), 1, 'moderators see all reports');
select is((select count(*)::int from moderation_log where actor_id = auth.uid()), 2, 'moderation actions are logged');

-- ---------- rate limits ----------
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
select lives_ok($$insert into song_requests (title) select 'Request ' || g from generate_series(1, 10) g$$,
  'ten requests a day are fine');
select throws_ok($$insert into song_requests (title) values ('One too many')$$, 'P0001', 'rate_limited',
  'the eleventh request in a day is refused');

-- ---------- personal progress ----------
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
select is((sync_progress('{"xp":120,"done":["0a","0b","zz"],"log":{"2026-12-20":15,"bad":5},
  "changes":{"G↔C":[{"d":"2026-12-20","n":24}]},"favourites":["b-grace","kawada-ho"],"badges":["first"],
  "onboarding":{"lvl":1,"goal":"si","mins":20}}'::jsonb)->'xp')::int, 120, 'progress is saved');
select is(get_progress()->'done', '["0a", "0b"]'::jsonb, 'invalid lesson ids are dropped');
select is(get_progress()->'log', '{"2026-12-20": 15}'::jsonb, 'invalid days are dropped');
select is((select jsonb_agg(x order by x) from jsonb_array_elements_text(get_progress()->'favourites') x), '["b-grace", "p-kawada"]'::jsonb, 'favourites resolve app ids and slugs');
select is((sync_progress('{"xp":40,"done":["0c"],"log":{"2026-12-20":5}}'::jsonb)->'done'),
  '["0a", "0b", "0c"]'::jsonb, 'a first sign-in on another device merges lessons');
select is((get_progress()->>'xp')::int, 120, 'merging keeps the higher XP');
select is((get_progress()->'log'->>'2026-12-20')::int, 15, 'merging keeps the longer practice day');
select is((sync_progress('{"xp":10,"done":["0a"],"log":{},"changes":{},"favourites":[]}'::jsonb, true)->'done'),
  '["0a"]'::jsonb, 'later saves replace, so un-ticking a lesson carries over');
select is((get_progress()->>'xp')::int, 10, 'resetting progress carries over');

select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
select is((get_progress()->>'xp')::int, 0, 'progress is private to each user');
select is((select count(*)::int from lesson_completions), 0, 'users cannot read other people''s lessons');
select pg_temp.as_anon();
select throws_ok($$select * from user_progress$$, '42501', null, 'visitors cannot read progress at all');

select * from finish();
rollback;
