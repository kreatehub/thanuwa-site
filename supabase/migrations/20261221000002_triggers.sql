-- Guard, counter, revision and rate-limit triggers (docs/PLAN.md §3.3).
-- Guards are SECURITY INVOKER on purpose: they are skipped when the caller isn't the API role
-- (anon/authenticated), which is how SECURITY DEFINER counter triggers and RPCs get through.

create function songs_guard() returns trigger language plpgsql set search_path = public as $$
begin
  if current_user not in ('authenticated','anon') or is_moderator() then
    new.updated_at := now(); return new;
  end if;
  if tg_op = 'INSERT' then
    new.owner_id := auth.uid(); new.status := 'pending'; new.source := 'community';
    new.like_count := 0; new.popularity := 0; new.legacy_id := null; new.review_flags := '{}';
    new.reviewed_by := null; new.reviewed_at := null; new.moderation_note := null;
  else
    if old.status = 'taken_down' then raise exception 'taken_down' using errcode = 'P0001'; end if;
    new.id := old.id; new.owner_id := old.owner_id; new.source := old.source; new.slug := old.slug;
    new.like_count := old.like_count; new.popularity := old.popularity; new.legacy_id := old.legacy_id;
    new.reviewed_by := old.reviewed_by; new.reviewed_at := old.reviewed_at;
    new.moderation_note := old.moderation_note; new.created_at := old.created_at;
    new.review_flags := old.review_flags;
    new.status := 'pending';                       -- any owner edit is reviewed again
  end if;
  new.updated_at := now(); return new;
end $$;
create trigger a_songs_guard before insert or update on songs
  for each row execute function songs_guard();

create function classes_guard() returns trigger language plpgsql set search_path = public as $$
begin
  if current_user not in ('authenticated','anon') or is_moderator() then
    new.updated_at := now(); return new;
  end if;
  if tg_op = 'INSERT' then
    new.owner_id := auth.uid(); new.status := 'pending';
    new.reviewed_by := null; new.reviewed_at := null; new.moderation_note := null;
  else
    if old.status = 'taken_down' then raise exception 'taken_down' using errcode = 'P0001'; end if;
    new.id := old.id; new.owner_id := old.owner_id; new.created_at := old.created_at;
    new.reviewed_by := old.reviewed_by; new.reviewed_at := old.reviewed_at;
    new.moderation_note := old.moderation_note;
    new.status := 'pending';
  end if;
  new.updated_at := now(); return new;
end $$;
create trigger a_classes_guard before insert or update on classes
  for each row execute function classes_guard();

create function requests_guard() returns trigger language plpgsql set search_path = public as $$
begin
  if current_user not in ('authenticated','anon') or is_moderator() then return new; end if;
  if tg_op = 'INSERT' then
    new.created_by := auth.uid(); new.status := 'open'; new.featured_label := null;
    new.vote_count := 0; new.fulfilled_song_id := null;
  else
    new.id := old.id; new.created_by := old.created_by; new.status := old.status;
    new.featured_label := old.featured_label; new.vote_count := old.vote_count;
    new.fulfilled_song_id := old.fulfilled_song_id; new.created_at := old.created_at;
  end if;
  return new;
end $$;
create trigger a_requests_guard before insert or update on song_requests
  for each row execute function requests_guard();

create function reports_guard() returns trigger language plpgsql set search_path = public as $$
begin
  if current_user not in ('authenticated','anon') or is_moderator() then return new; end if;
  new.reporter_id := auth.uid(); new.status := 'open';
  return new;
end $$;
create trigger a_reports_guard before insert on reports
  for each row execute function reports_guard();

-- ---------- counters ----------
create function bump_like() returns trigger language plpgsql security definer set search_path = public as $$
begin
  update songs set like_count = greatest(0, like_count + case when tg_op = 'INSERT' then 1 else -1 end)
   where id = coalesce(new.song_id, old.song_id);
  return null;
end $$;
create trigger song_likes_count after insert or delete on song_likes
  for each row execute function bump_like();

create function bump_vote() returns trigger language plpgsql security definer set search_path = public as $$
begin
  update song_requests set vote_count = greatest(0, vote_count + case when tg_op = 'INSERT' then 1 else -1 end)
   where id = coalesce(new.request_id, old.request_id);
  return null;
end $$;
create trigger request_votes_count after insert or delete on request_votes
  for each row execute function bump_vote();

-- The person who asks for a song votes for it.
create function request_creator_vote() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.created_by is not null then
    insert into request_votes (request_id, user_id) values (new.id, new.created_by) on conflict do nothing;
  end if;
  return null;
end $$;
create trigger request_creator_vote after insert on song_requests
  for each row execute function request_creator_vote();

-- ---------- revisions ----------
create function song_revision() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or new.body is distinct from old.body then
    insert into song_revisions (song_id, body, edited_by) values (new.id, new.body, auth.uid());
  end if;
  return null;
end $$;
create trigger song_revision after insert or update on songs
  for each row execute function song_revision();

-- ---------- rate limits (moderators exempt) ----------
create function rate_limit() returns trigger language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if auth.uid() is null or is_moderator() then return new; end if;
  execute format('select count(*) from %I where %I = $1 and created_at > now() - $2::interval',
                 tg_table_name, tg_argv[0]) into n using auth.uid(), tg_argv[2];
  if n >= tg_argv[1]::int then raise exception 'rate_limited' using errcode = 'P0001'; end if;
  return new;
end $$;
create trigger b_songs_rl    before insert on songs         for each row execute function rate_limit('owner_id','5','1 day');
create trigger b_classes_rl  before insert on classes       for each row execute function rate_limit('owner_id','3','1 day');
create trigger b_requests_rl before insert on song_requests for each row execute function rate_limit('created_by','10','1 day');
create trigger b_reports_rl  before insert on reports       for each row execute function rate_limit('reporter_id','20','1 day');
