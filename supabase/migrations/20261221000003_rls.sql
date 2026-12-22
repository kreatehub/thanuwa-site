-- Row level security (docs/PLAN.md §3.4).
alter table profiles           enable row level security;
alter table songs              enable row level security;
alter table song_revisions     enable row level security;
alter table song_likes         enable row level security;
alter table song_requests      enable row level security;
alter table request_votes      enable row level security;
alter table cities             enable row level security;
alter table classes            enable row level security;
alter table reports            enable row level security;
alter table moderation_log     enable row level security;
alter table user_progress      enable row level security;
alter table lesson_completions enable row level security;
alter table practice_days      enable row level security;
alter table change_scores      enable row level security;
alter table favourites         enable row level security;

-- profiles: you see and edit your own; only some columns are editable
create policy p_self_read   on profiles for select using (id = auth.uid() or is_moderator());
create policy p_self_update on profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
revoke insert, update, delete on profiles from anon, authenticated;
grant update (display_name, avatar_url, city, bio) on profiles to authenticated;
revoke all on public_profiles from anon, authenticated;
grant select on public_profiles to anon, authenticated;

-- songs: anyone reads approved; owners see their own; moderators see all
create policy s_read   on songs for select using (status = 'approved' or owner_id = auth.uid() or is_moderator());
create policy s_insert on songs for insert to authenticated with check (owner_id = auth.uid() and can_contribute());
create policy s_update on songs for update to authenticated
  using ((owner_id = auth.uid() and can_contribute()) or is_moderator())
  with check (owner_id = auth.uid() or is_moderator());
create policy s_delete on songs for delete to authenticated using (owner_id = auth.uid() or is_moderator());

create policy sr_read on song_revisions for select to authenticated using (is_moderator() or exists
  (select 1 from songs s where s.id = song_id and s.owner_id = auth.uid()));

-- likes: one per user, only on approved songs
create policy l_read   on song_likes for select to authenticated using (user_id = auth.uid());
create policy l_insert on song_likes for insert to authenticated with check (user_id = auth.uid() and can_contribute()
  and exists (select 1 from songs s where s.id = song_id and s.status = 'approved'));
create policy l_delete on song_likes for delete to authenticated using (user_id = auth.uid());
revoke update on song_likes from anon, authenticated;

-- requests
create policy r_read   on song_requests for select using (status <> 'removed' or is_moderator());
create policy r_insert on song_requests for insert to authenticated with check (created_by = auth.uid() and can_contribute());
create policy r_update on song_requests for update to authenticated
  using (created_by = auth.uid() or is_moderator()) with check (created_by = auth.uid() or is_moderator());
create policy r_delete on song_requests for delete to authenticated using (created_by = auth.uid() or is_moderator());
create policy v_read   on request_votes for select to authenticated using (user_id = auth.uid());
create policy v_insert on request_votes for insert to authenticated with check (user_id = auth.uid() and can_contribute()
  and exists (select 1 from song_requests r where r.id = request_id and r.status = 'open'));
create policy v_delete on request_votes for delete to authenticated using (user_id = auth.uid());
revoke update on request_votes from anon, authenticated;

-- classes
create policy c_read   on classes for select using (status = 'approved' or owner_id = auth.uid() or is_moderator());
create policy c_insert on classes for insert to authenticated with check (owner_id = auth.uid() and can_contribute());
create policy c_update on classes for update to authenticated
  using ((owner_id = auth.uid() and can_contribute()) or is_moderator())
  with check (owner_id = auth.uid() or is_moderator());
create policy c_delete on classes for delete to authenticated using (owner_id = auth.uid() or is_moderator());
create policy city_read on cities for select using (true);
revoke insert, update, delete on cities from anon, authenticated;

-- reports
create policy rep_insert on reports for insert to authenticated with check (reporter_id = auth.uid() and can_contribute());
create policy rep_read   on reports for select to authenticated using (reporter_id = auth.uid() or is_moderator());
create policy rep_update on reports for update to authenticated using (is_moderator()) with check (is_moderator());

-- moderation log: read by moderators, written by RPCs only
create policy ml_read on moderation_log for select to authenticated using (is_moderator());
revoke insert, update, delete on moderation_log, song_revisions from anon, authenticated;

-- personal progress: owner only
create policy own on user_progress      for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own on lesson_completions for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own on practice_days      for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own on change_scores      for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own on favourites         for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on user_progress, lesson_completions, practice_days, change_scores, favourites from anon;
