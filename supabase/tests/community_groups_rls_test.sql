begin;
select plan(10);

insert into auth.users (id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
values
 ('a3000000-0000-4000-8000-000000000001','authenticated','authenticated','group-owner@example.test','',now(),'{}','{}',now(),now()),
 ('b3000000-0000-4000-8000-000000000002','authenticated','authenticated','group-member@example.test','',now(),'{}','{}',now(),now()),
 ('c3000000-0000-4000-8000-000000000003','authenticated','authenticated','group-guest@example.test','',now(),'{}','{}',now(),now())
on conflict(id) do nothing;

set local role authenticated;
set local request.jwt.claim.sub='a3000000-0000-4000-8000-000000000001';
insert into public.community_groups(owner_id,name,slug,description,visibility)
values
 ('a3000000-0000-4000-8000-000000000001','Public Study Group','public-study-group','Open to everyone','public'),
 ('a3000000-0000-4000-8000-000000000001','Private Study Group','private-study-group','Approval required','private');

select is(
 (select count(*)::integer from public.community_group_members where user_id=auth.uid() and role='owner' and status='active'),
 2,
 'group creation automatically grants the creator owner membership'
);

insert into public.community_group_posts(group_id,user_id,body)
select id,auth.uid(),'Private group starter post'
from public.community_groups where slug='private-study-group';

set local request.jwt.claim.sub='b3000000-0000-4000-8000-000000000002';
select is(
 (select count(*)::integer from public.community_groups),
 2,
 'authenticated users can discover group metadata'
);

select results_eq(
 $$insert into public.community_group_members(group_id,user_id,role,status)
   select id,auth.uid(),'member','active' from public.community_groups where slug='public-study-group'
   returning status$$,
 array['active'],
 'a user can join a public group immediately'
);

select results_eq(
 $$insert into public.community_group_posts(group_id,user_id,body)
   select id,auth.uid(),'Hello group' from public.community_groups where slug='public-study-group'
   returning body$$,
 array['Hello group'],
 'an active member can publish a group post'
);

select throws_ok(
 $$insert into public.community_group_members(group_id,user_id,role,status)
   select id,'c3000000-0000-4000-8000-000000000003','member','active'
   from public.community_groups where slug='public-study-group'$$,
 '42501', null,
 'a member cannot add another account to a group'
);

set local request.jwt.claim.sub='c3000000-0000-4000-8000-000000000003';
select results_eq(
 $$insert into public.community_group_members(group_id,user_id,role,status)
   select id,auth.uid(),'member','pending' from public.community_groups where slug='private-study-group'
   returning status$$,
 array['pending'],
 'joining a private group creates a pending request'
);

select is(
 (select count(*)::integer from public.community_group_posts p
  join public.community_groups g on g.id=p.group_id where g.slug='private-study-group'),
 0,
 'a pending member cannot read private group posts'
);

set local request.jwt.claim.sub='a3000000-0000-4000-8000-000000000001';
select results_eq(
 $$update public.community_group_members set status='active'
   where group_id=(select id from public.community_groups where slug='private-study-group')
     and user_id='c3000000-0000-4000-8000-000000000003'
   returning status$$,
 array['active'],
 'the group owner can approve a private join request'
);

set local request.jwt.claim.sub='c3000000-0000-4000-8000-000000000003';
select is(
 (select count(*)::integer from public.community_group_posts p
  join public.community_groups g on g.id=p.group_id where g.slug='private-study-group'),
 1,
 'an approved member can read private group posts'
);

select * from finish();
rollback;
