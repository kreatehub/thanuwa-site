-- Contact form: anyone can send a message; only moderators can read and close them.
create table contact_messages (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  user_id uuid references auth.users on delete set null default auth.uid(),
  name text not null check (char_length(name) between 1 and 80),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$' and char_length(email) <= 200),
  topic text not null check (topic in ('question', 'feedback', 'bug', 'song', 'rights', 'teach', 'other')),
  body text not null check (char_length(body) between 10 and 4000),
  handled boolean not null default false
);
create index contact_messages_open on contact_messages (created_at desc) where not handled;

alter table contact_messages enable row level security;
create policy contact_send on contact_messages for insert to anon, authenticated
  with check (not handled and (user_id is null or user_id = auth.uid()));
create policy contact_read on contact_messages for select to authenticated using (is_moderator());
create policy contact_close on contact_messages for update to authenticated using (is_moderator()) with check (is_moderator());

revoke all on contact_messages from anon, authenticated;
grant insert (name, email, topic, body) on contact_messages to anon, authenticated;
grant select, update (handled) on contact_messages to authenticated;

-- At most 5 messages a day from one email address, and 200 a day in all (spam protection).
create function contact_rate_limit() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from contact_messages where lower(email) = lower(new.email) and created_at > now() - interval '1 day') >= 5
     or (select count(*) from contact_messages where created_at > now() - interval '1 day') >= 200 then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger b_contact_rl before insert on contact_messages for each row execute function contact_rate_limit();
