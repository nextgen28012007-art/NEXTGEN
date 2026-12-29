begin;
select plan(16);

insert into auth.users (id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values
  ('a1000000-0000-4000-8000-000000000001','authenticated','authenticated','social-a@example.test','',now(),'{}','{}',now(),now()),
  ('b1000000-0000-4000-8000-000000000002','authenticated','authenticated','social-b@example.test','',now(),'{}','{}',now(),now()),
  ('c1000000-0000-4000-8000-000000000003','authenticated','authenticated','social-c@example.test','',now(),'{}','{}',now(),now())
on conflict (id) do nothing;

insert into public.user_profiles(id,display_name,username)
values
 ('a1000000-0000-4000-8000-000000000001','Social A','social_a'),
 ('b1000000-0000-4000-8000-000000000002','Social B','social_b'),
 ('c1000000-0000-4000-8000-000000000003','Social C','social_c')
on conflict (id) do nothing;

insert into public.social_friend_requests(requester_id,recipient_id,status)
values ('a1000000-0000-4000-8000-000000000001','b1000000-0000-4000-8000-000000000002','accepted');

insert into public.home_feed_posts(user_id,body,audience)
values
 ('a1000000-0000-4000-8000-000000000001','Public post','public'),
 ('a1000000-0000-4000-8000-000000000001','Friends post','friends'),
 ('a1000000-0000-4000-8000-000000000001','Private post','only_me');

set local role authenticated;
set local request.jwt.claim.sub = 'b1000000-0000-4000-8000-000000000002';
select is(
  (select count(*)::integer from public.home_feed_posts where user_id='a1000000-0000-4000-8000-000000000001'),
  2,
  'a friend sees public and friends-only posts'
);

set local request.jwt.claim.sub = 'c1000000-0000-4000-8000-000000000003';
select is(
  (select count(*)::integer from public.home_feed_posts where user_id='a1000000-0000-4000-8000-000000000001'),
  1,
  'a stranger sees only public posts'
);

set local request.jwt.claim.sub = 'a1000000-0000-4000-8000-000000000001';
select is(
  (select count(*)::integer from public.home_feed_posts where user_id='a1000000-0000-4000-8000-000000000001'),
  3,
  'an owner sees all their own audience levels'
);

reset role;
insert into public.home_feed_stories(id,user_id,image_path,audience)
values
 ('a2000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000001/public.jpg','public'),
 ('a2000000-0000-4000-8000-000000000002','a1000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000001/friends.jpg','friends'),
 ('a2000000-0000-4000-8000-000000000003','a1000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000001/private.jpg','only_me');

set local role authenticated;
set local request.jwt.claim.sub = 'b1000000-0000-4000-8000-000000000002';
select is(
  (select count(*)::integer from public.home_feed_stories where user_id='a1000000-0000-4000-8000-000000000001'),
  2,
  'a friend sees public and friends-only stories'
);
set local request.jwt.claim.sub = 'c1000000-0000-4000-8000-000000000003';
select is(
  (select count(*)::integer from public.home_feed_stories where user_id='a1000000-0000-4000-8000-000000000001'),
  1,
  'a stranger sees only public stories'
);
set local request.jwt.claim.sub = 'a1000000-0000-4000-8000-000000000001';
select is(
  (select count(*)::integer from public.home_feed_stories where user_id='a1000000-0000-4000-8000-000000000001'),
  3,
  'a story owner sees all their active audience levels'
);

reset role;
insert into public.home_feed_feedback(post_id,user_id,action)
select id,'b1000000-0000-4000-8000-000000000002','interested'
from public.home_feed_posts
where user_id='a1000000-0000-4000-8000-000000000001' and body='Public post'
limit 1;
set local role authenticated;
set local request.jwt.claim.sub = 'b1000000-0000-4000-8000-000000000002';
select is(
  (select count(*)::integer from public.home_feed_feedback where user_id='b1000000-0000-4000-8000-000000000002'),
  1,
  'a user can read their own feed preferences'
);
insert into public.home_feed_reports(post_id,reason,details)
select id,'spam','test report'
from public.home_feed_posts
where user_id='a1000000-0000-4000-8000-000000000001' and body='Public post'
limit 1;
select is(
  (select count(*)::integer from public.home_feed_reports where reporter_id='b1000000-0000-4000-8000-000000000002'),
  1,
  'a reporter can read their own report receipt'
);
set local request.jwt.claim.sub = 'a1000000-0000-4000-8000-000000000001';
select is(
  (select count(*)::integer from public.home_feed_feedback where user_id='b1000000-0000-4000-8000-000000000002'),
  0,
  'another account cannot read a users feed preferences'
);
select is(
  (select count(*)::integer from public.home_feed_reports where reporter_id='b1000000-0000-4000-8000-000000000002'),
  0,
  'a reported post owner cannot read the reporters identity or report'
);
insert into public.home_feed_saved_posts(user_id,post_id)
select 'b1000000-0000-4000-8000-000000000002',id
from public.home_feed_posts
where user_id='a1000000-0000-4000-8000-000000000001' and body='Public post'
limit 1;
set local role authenticated;
set local request.jwt.claim.sub = 'b1000000-0000-4000-8000-000000000002';
select is(
  (select count(*)::integer from public.home_feed_saved_posts where user_id='b1000000-0000-4000-8000-000000000002'),
  1,
  'a user can read their own saved posts'
);
set local request.jwt.claim.sub = 'a1000000-0000-4000-8000-000000000001';
select is(
  (select count(*)::integer from public.home_feed_saved_posts where user_id='b1000000-0000-4000-8000-000000000002'),
  0,
  'another account cannot read private saved posts'
);
reset role;
reset role;

reset role;
insert into public.user_blocks(blocker_id,blocked_id)
values ('b1000000-0000-4000-8000-000000000002','a1000000-0000-4000-8000-000000000001');

set local role authenticated;
set local request.jwt.claim.sub = 'b1000000-0000-4000-8000-000000000002';
select is(
  (select count(*)::integer from public.home_feed_posts where user_id='a1000000-0000-4000-8000-000000000001'),
  0,
  'a block hides the other account posts at every audience level'
);

select throws_ok(
  $$select public.create_direct_conversation('a1000000-0000-4000-8000-000000000001')$$,
  '42501',
  null,
  'a block prevents creating a direct conversation'
);

delete from public.user_blocks
where blocker_id='b1000000-0000-4000-8000-000000000002'
  and blocked_id='a1000000-0000-4000-8000-000000000001';

reset role;
update public.user_block_cooldowns
set unblocked_at = now() - interval '15 hours'
where blocker_id='b1000000-0000-4000-8000-000000000002'
  and blocked_id='a1000000-0000-4000-8000-000000000001';

set local role authenticated;
set local request.jwt.claim.sub = 'b1000000-0000-4000-8000-000000000002';
select throws_ok(
  $$insert into public.user_blocks(blocker_id,blocked_id)
    values ('b1000000-0000-4000-8000-000000000002','a1000000-0000-4000-8000-000000000001')$$,
  'P0001',
  null,
  'the same user cannot be re-blocked before 16 hours'
);

reset role;
update public.user_block_cooldowns
set unblocked_at = now() - interval '17 hours'
where blocker_id='b1000000-0000-4000-8000-000000000002'
  and blocked_id='a1000000-0000-4000-8000-000000000001';

set local role authenticated;
set local request.jwt.claim.sub = 'b1000000-0000-4000-8000-000000000002';
select results_eq(
  $$insert into public.user_blocks(blocker_id,blocked_id)
    values ('b1000000-0000-4000-8000-000000000002','a1000000-0000-4000-8000-000000000001')
    returning blocker_id::text$$,
  array['b1000000-0000-4000-8000-000000000002'],
  'the same user can be blocked again after 16 hours'
);

select * from finish();
rollback;
