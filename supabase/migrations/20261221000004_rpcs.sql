-- Progress sync, account and moderation functions (docs/PLAN.md §3.5).

-- ---------- progress ----------
create function get_progress() returns jsonb
language sql stable security invoker set search_path = public as $$
  select jsonb_build_object(
    'xp',          coalesce(p.xp, 0),
    'badges',      to_jsonb(coalesce(p.badges, '{}')),
    'earBest',     coalesce(p.ear_best, 0),
    'sharedCount', coalesce(p.shared_count, 0),
    'onboarding',  p.onboarding,
    'settings',    coalesce(p.settings, '{}'),
    'todayPlan',   p.today_plan,
    'done',     coalesce((select jsonb_agg(lesson_id order by lesson_id) from lesson_completions where user_id = auth.uid()), '[]'),
    'log',      coalesce((select jsonb_object_agg(day::text, minutes) from practice_days where user_id = auth.uid()), '{}'),
    'changes',  coalesce((select jsonb_object_agg(pair, scores) from (
                   select pair, jsonb_agg(jsonb_build_object('d', day::text, 'n', changes) order by day, id) scores
                     from change_scores where user_id = auth.uid() group by pair) c), '{}'),
    'favourites', coalesce((select jsonb_agg(coalesce(s.legacy_id, s.id::text) order by f.created_at)
                   from favourites f join songs s on s.id = f.song_id where f.user_id = auth.uid()), '[]')
  )
  from (select auth.uid() uid) me left join user_progress p on p.user_id = me.uid
$$;

/**
 * Saves the browser's progress. With replace = false (first sign-in on a device) everything is
 * merged: the higher XP and scores win and lists are combined. With replace = true (later saves)
 * the browser's copy wins, so un-ticking a lesson or resetting progress carries over too.
 */
create function sync_progress(payload jsonb, replace boolean default false) returns jsonb
language plpgsql security invoker set search_path = public as $$
declare
  uid  uuid  := auth.uid();
  p    jsonb := coalesce(payload, '{}');
  done text[] := array(select x from jsonb_array_elements_text(coalesce(p->'done', '[]')) x where x ~ '^[0-9][a-z]$');
  favs text[] := array(select x from jsonb_array_elements_text(coalesce(p->'favourites', '[]')) x);
  bdg  text[] := array(select left(x, 40) from jsonb_array_elements_text(coalesce(p->'badges', '[]')) x limit 50);
  fav_ids uuid[];
begin
  if uid is null then raise exception 'not_signed_in' using errcode = '28000'; end if;
  if jsonb_typeof(p) <> 'object' then raise exception 'bad_payload' using errcode = '22023'; end if;
  insert into user_progress (user_id) values (uid) on conflict do nothing;
  select array_agg(id) into fav_ids from songs s
   where (s.legacy_id = any(favs) or s.id::text = any(favs) or s.slug::text = any(favs));
  fav_ids := coalesce(fav_ids, '{}');

  if replace then
    update user_progress set
      xp           = least(1000000, greatest(0, coalesce((p->>'xp')::int, xp))),
      badges       = bdg,
      ear_best     = least(100000, greatest(0, coalesce((p->>'earBest')::int, ear_best))),
      shared_count = least(100000, greatest(0, coalesce((p->>'sharedCount')::int, shared_count))),
      onboarding   = coalesce(p->'onboarding', onboarding),
      settings     = coalesce(p->'settings', settings),
      today_plan   = coalesce(p->'todayPlan', today_plan),
      updated_at   = now()
    where user_id = uid;
    delete from lesson_completions where user_id = uid and not (lesson_id = any(done));
    delete from practice_days where user_id = uid
      and not (day::text in (select jsonb_object_keys(coalesce(p->'log', '{}'))));
    delete from change_scores where user_id = uid;
    delete from favourites where user_id = uid and not (song_id = any(fav_ids));
  else
    update user_progress set
      xp           = least(1000000, greatest(xp, coalesce((p->>'xp')::int, 0))),
      badges       = array(select distinct unnest(badges || bdg)),
      ear_best     = least(100000, greatest(ear_best, coalesce((p->>'earBest')::int, 0))),
      shared_count = least(100000, greatest(shared_count, coalesce((p->>'sharedCount')::int, 0))),
      onboarding   = coalesce(onboarding, p->'onboarding'),
      settings     = coalesce(p->'settings', '{}') || settings,
      today_plan   = case when coalesce(p->'todayPlan'->>'d', '') > coalesce(today_plan->>'d', '')
                          then p->'todayPlan' else today_plan end,
      updated_at   = now()
    where user_id = uid;
  end if;

  insert into lesson_completions (user_id, lesson_id) select uid, x from unnest(done) x on conflict do nothing;

  insert into practice_days (user_id, day, minutes)
    select uid, k::date, least(1440, greatest(0, v::int))
      from jsonb_each_text(coalesce(p->'log', '{}')) l(k, v)
     where k ~ '^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$' and v ~ '^\d{1,4}$'
  on conflict (user_id, day) do update
    set minutes = case when replace then excluded.minutes else greatest(practice_days.minutes, excluded.minutes) end;

  insert into change_scores (user_id, pair, day, changes)
    select uid, left(c.pair, 20), (e->>'d')::date, least(300, greatest(0, (e->>'n')::int))
      from jsonb_each(coalesce(p->'changes', '{}')) c(pair, arr),
           jsonb_array_elements(case when jsonb_typeof(c.arr) = 'array' then c.arr else '[]' end) e
     where e->>'d' ~ '^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$' and e->>'n' ~ '^\d{1,3}$'
  on conflict do nothing;

  insert into favourites (user_id, song_id) select uid, x from unnest(fav_ids) x on conflict do nothing;

  return get_progress();
end $$;

-- ---------- account ----------
/** Deletes the signed-in user's account and personal data. Shared songs and classes stay, without a name. */
create function delete_my_account() returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'not_signed_in' using errcode = '28000'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke execute on function delete_my_account() from anon;

-- ---------- moderation ----------
create function moderate(target report_target, target_id uuid, action text, note text default null, patch jsonb default null)
returns void language plpgsql security definer set search_path = public as $$
declare st content_status;
begin
  if not is_moderator() then raise exception 'not_allowed' using errcode = '42501'; end if;
  if action not in ('approve','reject','take_down','restore','edit','remove','fulfil','feature') then
    raise exception 'bad_action' using errcode = '22023';
  end if;
  st := case action when 'approve' then 'approved' when 'restore' then 'approved'
                    when 'reject' then 'rejected' when 'take_down' then 'taken_down' end;
  if target = 'song' then
    update songs set
      status          = coalesce(st, status),
      moderation_note = coalesce(note, moderation_note),
      reviewed_by     = auth.uid(),
      reviewed_at     = now(),
      title           = coalesce(patch->>'title', title),
      artist          = coalesce(patch->>'artist', artist),
      body            = coalesce(patch->>'body', body),
      key             = coalesce(patch->>'key', key),
      slug            = coalesce(patch->>'slug', slug::text)::citext,
      kind            = coalesce((patch->>'kind')::song_kind, kind),
      popularity      = coalesce((patch->>'popularity')::int, popularity)
    where id = target_id;
  elsif target = 'class' then
    update classes set status = coalesce(st, status), moderation_note = coalesce(note, moderation_note),
                       reviewed_by = auth.uid(), reviewed_at = now()
    where id = target_id;
  else
    update song_requests set
      status = case action when 'remove' then 'removed'::request_status when 'take_down' then 'removed'
                           when 'fulfil' then 'fulfilled' when 'restore' then 'open' else status end,
      featured_label = case when action = 'feature' then nullif(left(note, 30), '') else featured_label end,
      fulfilled_song_id = coalesce((patch->>'song_id')::uuid, fulfilled_song_id)
    where id = target_id;
  end if;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  if action in ('take_down','approve','reject','remove','restore') then
    update reports set status = case when action in ('take_down','reject','remove') then 'resolved'::report_status
                                     else 'dismissed' end
     where target_type = target and reports.target_id = moderate.target_id and status = 'open';
  end if;
  insert into moderation_log (actor_id, action, target_type, target_id, note)
  values (auth.uid(), action, target, target_id, note);
end $$;

create function set_role(user_id uuid, new_role user_role) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'not_allowed' using errcode = '42501'; end if;
  update profiles set role = new_role where id = user_id;
  insert into moderation_log (actor_id, action, note) values (auth.uid(), 'role', user_id || ' → ' || new_role);
end $$;

create function set_banned(user_id uuid, banned boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_moderator() then raise exception 'not_allowed' using errcode = '42501'; end if;
  if exists (select 1 from profiles where id = user_id and role <> 'user') and not is_admin() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  update profiles set is_banned = banned where id = user_id;
  insert into moderation_log (actor_id, action, note)
  values (auth.uid(), case when banned then 'ban' else 'unban' end, user_id::text);
end $$;

/** Moderators look people up by name for the Users tab. */
create function find_users(q text) returns table (id uuid, display_name text, role user_role, is_banned boolean, email text, created_at timestamptz)
language sql stable security definer set search_path = public, auth as $$
  select p.id, p.display_name, p.role, p.is_banned, u.email::text, p.created_at
    from profiles p join auth.users u on u.id = p.id
   where is_moderator() and (q = '' or p.display_name ilike '%' || q || '%' or u.email ilike '%' || q || '%')
   order by p.created_at desc limit 50
$$;

revoke execute on function moderate, set_role, set_banned, find_users from anon;
