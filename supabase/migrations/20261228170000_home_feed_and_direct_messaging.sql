-- NEXTGEN Home Feed + one-to-one Messaging backend.
-- Review and apply through an approved Supabase migration workflow; this file is not auto-executed by GitHub.

begin;

-- ---------------------------------------------------------------------------
-- Public Home Feed
-- ---------------------------------------------------------------------------
create table if not exists public.home_feed_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  author_label text not null default 'NEXTGEN Member'
    check (char_length(author_label) between 1 and 60),
  body text not null default ''
    check (char_length(body) <= 3000),
  image_path text,
  created_at timestamptz not null default now(),
  constraint home_feed_posts_body_or_image
    check (char_length(btrim(body)) > 0 or image_path is not null),
  constraint home_feed_posts_image_owner_path
    check (image_path is null or split_part(image_path, '/', 1) = user_id::text)
);
create index if not exists home_feed_posts_created_idx
  on public.home_feed_posts(created_at desc, id desc);
create index if not exists home_feed_posts_user_created_idx
  on public.home_feed_posts(user_id, created_at desc);

create table if not exists public.home_feed_likes (
  post_id uuid not null references public.home_feed_posts(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
create index if not exists home_feed_likes_user_idx
  on public.home_feed_likes(user_id, post_id);

create table if not exists public.home_feed_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.home_feed_posts(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  author_label text not null default 'NEXTGEN Member'
    check (char_length(author_label) between 1 and 60),
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists home_feed_comments_post_created_idx
  on public.home_feed_comments(post_id, created_at asc);

create or replace function public.set_home_feed_author_label()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  select coalesce(nullif(p.display_name, ''), nullif(p.username, ''), 'NEXTGEN Member')
    into new.author_label
    from public.user_profiles p
   where p.id = new.user_id;
  if new.author_label is null then
    new.author_label := 'NEXTGEN Member';
  end if;
  return new;
end;
$$;
revoke all on function public.set_home_feed_author_label() from public, anon, authenticated;

drop trigger if exists home_feed_posts_author_label on public.home_feed_posts;
create trigger home_feed_posts_author_label
before insert on public.home_feed_posts
for each row execute function public.set_home_feed_author_label();

drop trigger if exists home_feed_comments_author_label on public.home_feed_comments;
create trigger home_feed_comments_author_label
before insert on public.home_feed_comments
for each row execute function public.set_home_feed_author_label();

alter table public.home_feed_posts enable row level security;
alter table public.home_feed_likes enable row level security;
alter table public.home_feed_comments enable row level security;

revoke all on public.home_feed_posts from anon, authenticated;
revoke all on public.home_feed_likes from anon, authenticated;
revoke all on public.home_feed_comments from anon, authenticated;

grant select on public.home_feed_posts to anon, authenticated;
grant insert (user_id, body, image_path) on public.home_feed_posts to authenticated;
grant delete on public.home_feed_posts to authenticated;

grant select on public.home_feed_likes to anon, authenticated;
grant insert (post_id, user_id) on public.home_feed_likes to authenticated;
grant delete on public.home_feed_likes to authenticated;

grant select on public.home_feed_comments to anon, authenticated;
grant insert (post_id, user_id, body) on public.home_feed_comments to authenticated;
grant delete on public.home_feed_comments to authenticated;

drop policy if exists home_feed_posts_public_read on public.home_feed_posts;
create policy home_feed_posts_public_read
on public.home_feed_posts for select to anon, authenticated
using (true);

drop policy if exists home_feed_posts_owner_insert on public.home_feed_posts;
create policy home_feed_posts_owner_insert
on public.home_feed_posts for insert to authenticated
with check (
  user_id = (select auth.uid())
  and (image_path is null or split_part(image_path, '/', 1) = (select auth.uid())::text)
  and char_length(body) <= 3000
  and (char_length(btrim(body)) > 0 or image_path is not null)
);

drop policy if exists home_feed_posts_owner_delete on public.home_feed_posts;
create policy home_feed_posts_owner_delete
on public.home_feed_posts for delete to authenticated
using (user_id = (select auth.uid()));

drop policy if exists home_feed_likes_public_read on public.home_feed_likes;
create policy home_feed_likes_public_read
on public.home_feed_likes for select to anon, authenticated
using (true);

drop policy if exists home_feed_likes_owner_insert on public.home_feed_likes;
create policy home_feed_likes_owner_insert
on public.home_feed_likes for insert to authenticated
with check (user_id = (select auth.uid()));

drop policy if exists home_feed_likes_owner_delete on public.home_feed_likes;
create policy home_feed_likes_owner_delete
on public.home_feed_likes for delete to authenticated
using (user_id = (select auth.uid()));

drop policy if exists home_feed_comments_public_read on public.home_feed_comments;
create policy home_feed_comments_public_read
on public.home_feed_comments for select to anon, authenticated
using (true);

drop policy if exists home_feed_comments_owner_insert on public.home_feed_comments;
create policy home_feed_comments_owner_insert
on public.home_feed_comments for insert to authenticated
with check (
  user_id = (select auth.uid())
  and char_length(btrim(body)) between 1 and 1000
);

drop policy if exists home_feed_comments_owner_delete on public.home_feed_comments;
create policy home_feed_comments_owner_delete
on public.home_feed_comments for delete to authenticated
using (user_id = (select auth.uid()));

-- One public image bucket: only JPEG, PNG, and WebP up to 1 MiB.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('home-feed', 'home-feed', true, 1048576, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

drop policy if exists home_feed_images_public_read on storage.objects;
create policy home_feed_images_public_read
on storage.objects for select to public
using (bucket_id = 'home-feed');

drop policy if exists home_feed_images_owner_upload on storage.objects;
create policy home_feed_images_owner_upload
on storage.objects for insert to authenticated
with check (
  bucket_id = 'home-feed'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and lower(storage.extension(name)) in ('jpg','jpeg','png','webp')
);

drop policy if exists home_feed_images_owner_delete on storage.objects;
create policy home_feed_images_owner_delete
on storage.objects for delete to authenticated
using (
  bucket_id = 'home-feed'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

-- ---------------------------------------------------------------------------
-- Private one-to-one Messaging
-- ---------------------------------------------------------------------------
create table if not exists public.direct_conversations (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.direct_conversation_members (
  conversation_id uuid not null references public.direct_conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);
create index if not exists direct_conversation_members_user_idx
  on public.direct_conversation_members(user_id, conversation_id);

create table if not exists public.direct_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.direct_conversations(id) on delete cascade,
  sender_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index if not exists direct_messages_conversation_created_idx
  on public.direct_messages(conversation_id, created_at desc);

alter table public.direct_conversations enable row level security;
alter table public.direct_conversation_members enable row level security;
alter table public.direct_messages enable row level security;

revoke all on public.direct_conversations from anon, authenticated;
revoke all on public.direct_conversation_members from anon, authenticated;
revoke all on public.direct_messages from anon, authenticated;
grant select on public.direct_conversations to authenticated;
grant select on public.direct_conversation_members to authenticated;
grant select, insert on public.direct_messages to authenticated;

drop policy if exists direct_conversations_member_read on public.direct_conversations;
create policy direct_conversations_member_read
on public.direct_conversations for select to authenticated
using (exists (
  select 1 from public.direct_conversation_members m
  where m.conversation_id = id and m.user_id = (select auth.uid())
));

drop policy if exists direct_members_self_read on public.direct_conversation_members;
create policy direct_members_self_read
on public.direct_conversation_members for select to authenticated
using (user_id = (select auth.uid()));

drop policy if exists direct_messages_member_read on public.direct_messages;
create policy direct_messages_member_read
on public.direct_messages for select to authenticated
using (exists (
  select 1 from public.direct_conversation_members m
  where m.conversation_id = direct_messages.conversation_id
    and m.user_id = (select auth.uid())
));

drop policy if exists direct_messages_member_insert on public.direct_messages;
create policy direct_messages_member_insert
on public.direct_messages for insert to authenticated
with check (
  sender_id = (select auth.uid())
  and char_length(btrim(body)) between 1 and 4000
  and exists (
    select 1 from public.direct_conversation_members m
    where m.conversation_id = direct_messages.conversation_id
      and m.user_id = (select auth.uid())
  )
);

create or replace function public.search_direct_message_users(p_query text)
returns table(user_id uuid, display_name text, username text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id,
         coalesce(nullif(p.display_name, ''), nullif(p.username, ''), 'NEXTGEN user'),
         p.username
    from public.user_profiles p
   where auth.uid() is not null
     and p.id <> auth.uid()
     and length(trim(coalesce(p_query, ''))) between 2 and 40
     and (
       position(lower(trim(p_query)) in lower(coalesce(p.display_name, ''))) > 0
       or position(lower(trim(p_query)) in lower(coalesce(p.username, ''))) > 0
     )
   order by coalesce(p.display_name, p.username)
   limit 20;
$$;

create or replace function public.create_direct_conversation(p_target_user_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_conversation_id uuid;
  v_pair_key text;
begin
  if v_me is null then raise exception 'Authentication required'; end if;
  if p_target_user_id is null or p_target_user_id = v_me then
    raise exception 'Choose another NEXTGEN user';
  end if;
  if not exists (
    select 1 from public.user_profiles p where p.id = p_target_user_id
  ) then
    raise exception 'NEXTGEN user not found';
  end if;

  v_pair_key := least(v_me::text, p_target_user_id::text) || ':' ||
                greatest(v_me::text, p_target_user_id::text);
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_pair_key, 0));

  select m1.conversation_id into v_conversation_id
    from public.direct_conversation_members m1
    join public.direct_conversation_members m2
      on m2.conversation_id = m1.conversation_id
   where m1.user_id = v_me and m2.user_id = p_target_user_id
     and (select count(*) from public.direct_conversation_members mx
           where mx.conversation_id = m1.conversation_id) = 2
   limit 1;

  if v_conversation_id is null then
    insert into public.direct_conversations default values
      returning id into v_conversation_id;
    insert into public.direct_conversation_members(conversation_id, user_id)
    values (v_conversation_id, v_me), (v_conversation_id, p_target_user_id);
  end if;
  return v_conversation_id;
end;
$$;

create or replace function public.list_direct_conversations()
returns table(
  conversation_id uuid,
  other_user_id uuid,
  display_name text,
  username text,
  last_message text,
  last_message_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id,
         other_member.user_id,
         coalesce(nullif(p.display_name, ''), nullif(p.username, ''), 'NEXTGEN user'),
         p.username,
         latest.body,
         coalesce(latest.created_at, c.created_at)
    from public.direct_conversations c
    join public.direct_conversation_members mine
      on mine.conversation_id = c.id and mine.user_id = auth.uid()
    join public.direct_conversation_members other_member
      on other_member.conversation_id = c.id and other_member.user_id <> auth.uid()
    join public.user_profiles p on p.id = other_member.user_id
    left join lateral (
      select dm.body, dm.created_at
        from public.direct_messages dm
       where dm.conversation_id = c.id
       order by dm.created_at desc
       limit 1
    ) latest on true
   where auth.uid() is not null
   order by coalesce(latest.created_at, c.created_at) desc;
$$;

revoke all on function public.search_direct_message_users(text) from public, anon;
revoke all on function public.create_direct_conversation(uuid) from public, anon;
revoke all on function public.list_direct_conversations() from public, anon;
grant execute on function public.search_direct_message_users(text) to authenticated;
grant execute on function public.create_direct_conversation(uuid) to authenticated;
grant execute on function public.list_direct_conversations() to authenticated;

-- Add message rows to the standard Supabase Realtime publication if available.
do $$
begin
  if exists (select 1 from pg_catalog.pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_catalog.pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public' and tablename = 'direct_messages'
     ) then
    alter publication supabase_realtime add table public.direct_messages;
  end if;
end
$$;

commit;
