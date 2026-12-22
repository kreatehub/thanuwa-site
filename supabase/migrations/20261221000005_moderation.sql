-- Copyright and moderation helpers (docs/PLAN.md §4).

/** Lines that carry lyrics: not empty, not a {directive}, and not only chords and bar symbols. */
create function lyric_line_count(body text) returns int
language sql immutable set search_path = public as $$
  select count(*)::int from regexp_split_to_table(coalesce(body, ''), '\r?\n') line
   where btrim(line) <> ''
     and btrim(line) !~ '^\{.*\}$'
     and btrim(regexp_replace(line, '\[[^\]]*\]', '', 'g')) !~ '^[\s|.:/x0-9%-]*$'
$$;

-- "Chords only" songs (the curated popular ones) must never hold lyric text.
alter table songs add constraint chords_only_has_no_lyrics
  check (kind <> 'chords_only' or lyric_line_count(body) = 0) not valid;
alter table songs validate constraint chords_only_has_no_lyrics;

/** Flags that help moderators: long lyrics (copyright) and possible duplicates. */
create function songs_flags() returns trigger
language plpgsql security definer set search_path = public as $$
declare flags text[] := '{}';
begin
  if new.source <> 'community' then return new; end if;
  if lyric_line_count(new.body) > 8 then flags := array_append(flags, 'long_lyrics'); end if;
  if exists (select 1 from songs s
              where s.id <> new.id and s.status = 'approved'
                and similarity(lower(s.title || ' ' || s.artist), lower(new.title || ' ' || new.artist)) > 0.55) then
    flags := array_append(flags, 'possible_duplicate');
  end if;
  if new.video_url is not null and new.video_url !~ '^https://(www\.)?(youtube\.com|youtu\.be|m\.youtube\.com)/' then
    flags := array_append(flags, 'unknown_link');
  end if;
  -- keep a "reported" flag until a moderator acts
  if 'reported' = any(new.review_flags) and new.status = 'pending' then
    flags := array_append(flags, 'reported');
  end if;
  new.review_flags := flags;
  return new;
end $$;
create trigger c_songs_flags before insert or update of title, artist, body, video_url, status on songs
  for each row execute function songs_flags();

/** Three open copyright/offensive reports from different people hide shared content until reviewed. */
create function reports_autohide() returns trigger
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  select count(distinct reporter_id) into n from reports
   where target_type = new.target_type and target_id = new.target_id and status = 'open'
     and reason in ('copyright','offensive','personal_info');
  if n >= 3 then
    if new.target_type = 'song' then
      update songs set status = 'pending', review_flags = array(select distinct unnest(array_append(review_flags, 'reported')))
       where id = new.target_id and status = 'approved' and source = 'community';
    elsif new.target_type = 'class' then
      update classes set status = 'pending' where id = new.target_id and status = 'approved';
    end if;
  end if;
  return null;
end $$;
create trigger reports_autohide after insert on reports for each row execute function reports_autohide();

/** Moderators: approved songs with a similar title, for the duplicate check. */
create function similar_songs(song uuid)
returns table (id uuid, slug text, title text, artist text, score real)
language sql stable security definer set search_path = public as $$
  select s.id, s.slug::text, s.title, s.artist,
         similarity(lower(s.title || ' ' || s.artist), lower(t.title || ' ' || t.artist)) score
    from songs t join songs s on s.id <> t.id and s.status = 'approved'
   where t.id = song and is_moderator()
   order by score desc limit 5
$$;
revoke execute on function similar_songs from anon;

/** Moderators: what was reported, with a title to show. */
create view report_queue with (security_invoker = true) as
  select r.id, r.target_type, r.target_id, r.reason, r.details, r.status, r.created_at,
         coalesce(s.title, c.name, q.title) as target_title,
         coalesce(s.slug::text, null) as target_slug,
         coalesce(s.status::text, c.status::text, q.status::text) as target_status,
         (select count(*) from reports r2 where r2.target_type = r.target_type and r2.target_id = r.target_id
             and r2.status = 'open')::int as open_reports
    from reports r
    left join songs s on r.target_type = 'song' and s.id = r.target_id
    left join classes c on r.target_type = 'class' and c.id = r.target_id
    left join song_requests q on r.target_type = 'request' and q.id = r.target_id;
revoke all on report_queue from anon;
grant select on report_queue to authenticated;
