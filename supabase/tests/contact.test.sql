begin;
select plan(6);

-- a visitor can send a message
set local role anon;
select lives_ok($$insert into contact_messages (name, email, topic, body) values ('Kasun', 'kasun@example.com', 'question', 'How do I tune to Drop D?')$$, 'visitors can send a message');
select throws_ok($$insert into contact_messages (name, email, topic, body) values ('K', 'not-an-email', 'question', 'Hello there friends')$$, '23514', null, 'a bad email is refused');
select throws_ok('select count(*) from contact_messages', '42501', null, 'visitors cannot read messages');
select throws_ok($$insert into contact_messages (name, email, topic, body, handled) values ('K', 'k@example.com', 'bug', 'Something broke here', true)$$, '42501', null, 'visitors cannot set handled');
reset role;

-- five a day per address
insert into contact_messages (name, email, topic, body)
  select 'Spam', 'spam@example.com', 'other', 'Buy cheap guitars now' from generate_series(1, 5);
set local role anon;
select throws_ok($$insert into contact_messages (name, email, topic, body) values ('Spam', 'SPAM@example.com', 'other', 'Buy cheap guitars now')$$, 'P0001', 'rate_limited', 'the sixth message in a day is refused');
reset role;

-- moderators read them
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000c1', 'mod-contact@example.com');
update profiles set role = 'moderator' where id = '00000000-0000-0000-0000-0000000000c1';
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}';
select ok((select count(*) from contact_messages where email = 'kasun@example.com') = 1, 'moderators can read messages');
reset role;

select * from finish();
rollback;
