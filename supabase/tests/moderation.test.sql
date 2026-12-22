-- Copyright and moderation rules (docs/PLAN.md §4).
begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'u1@example.lk'),
  ('00000000-0000-0000-0000-0000000000a2', 'u2@example.lk'),
  ('00000000-0000-0000-0000-0000000000a3', 'u3@example.lk'),
  ('00000000-0000-0000-0000-0000000000a4', 'u4@example.lk'),
  ('00000000-0000-0000-0000-0000000000a5', 'mod@example.lk');
update profiles set role = 'moderator' where id = '00000000-0000-0000-0000-0000000000a5';

create function pg_temp.as_user(uid text) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;

select is(lyric_line_count(E'{c: Verse}\n[G] [C] | [D] [G]\n\n[Em]  .  .  [C]'), 0, 'chord charts have no lyric lines');
select is(lyric_line_count(E'[G]Hello [C]world\nSecond line\n{c: Chorus}\n[D]'), 2, 'lyric lines are counted');

select throws_ok($$insert into songs (slug, title, lang, body, kind, source) values ('x-chords', 'X', 'en', E'[G]Some words here', 'chords_only', 'editorial')$$,
  '23514', null, 'a chords-only song cannot hold lyrics');

select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
insert into songs (slug, title, artist, lang, body, rights_confirmed)
values ('long-one', 'Long One', 'Someone', 'en',
        E'[G]one\n[G]two\n[G]three\n[G]four\n[G]five\n[G]six\n[G]seven\n[G]eight\n[G]nine', true);
select ok((select 'long_lyrics' = any(review_flags) from songs where slug = 'long-one'), 'long lyrics are flagged for review');

insert into songs (slug, title, artist, lang, body, rights_confirmed)
values ('kawada-again', 'Kawada Ho', 'Bathiya and Santhush', 'si', '[Dm]la', true);
select ok((select 'possible_duplicate' = any(review_flags) from songs where slug = 'kawada-again'),
  'a song like an approved one is flagged as a possible duplicate');

insert into songs (slug, title, lang, body, rights_confirmed, video_url)
values ('odd-link', 'Odd Link', 'en', '[G]la', true, 'https://example.com/x');
select ok((select 'unknown_link' = any(review_flags) from songs where slug = 'odd-link'), 'non-YouTube links are flagged');

select pg_temp.as_user('00000000-0000-0000-0000-0000000000a2');
select is((select count(*)::int from similar_songs((select id from songs where slug = 'amazing-grace'))), 0,
  'only moderators can run the duplicate check');

-- Three reports hide an approved community song until a moderator looks at it.
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a5');
select moderate('song', (select id from songs where slug = 'long-one'), 'approve');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a2');
insert into reports (target_type, target_id, reason) select 'song', id, 'copyright' from songs where slug = 'long-one';
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a3');
insert into reports (target_type, target_id, reason) select 'song', id, 'copyright' from songs where slug = 'long-one';
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a5');
select is((select status::text from songs where slug = 'long-one'), 'approved', 'two reports are not enough to hide a song');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a4');
insert into reports (target_type, target_id, reason) select 'song', id, 'offensive' from songs where slug = 'long-one';
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a5');
select results_eq($$select status::text, 'reported' = any(review_flags) from songs where slug = 'long-one'$$,
  $$values ('pending', true)$$, 'three reports from different people hide the song and mark it');
select is((select count(*)::int from report_queue where target_title = 'Long One' and open_reports = 3), 3,
  'moderators see reports with the song title');
select moderate('song', (select id from songs where slug = 'long-one'), 'restore', 'Checked: original lyrics');
select is((select count(*)::int from reports where status = 'open' and target_id = (select id from songs where slug = 'long-one')), 0, 'restoring dismisses the open reports');

select pg_temp.as_user('00000000-0000-0000-0000-0000000000a2');
select is((select count(*)::int from report_queue), 1, 'users see only their own reports in the queue');

select * from finish();
rollback;
