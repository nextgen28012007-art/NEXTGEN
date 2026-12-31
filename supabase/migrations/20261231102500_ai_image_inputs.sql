-- Dedicated, private image inputs for the two approved AI workflows.
-- Text-only responses; no audio, speech, or image-generation capability is introduced.

create table if not exists public.ai_attachments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  purpose text not null check (purpose in ('nextgen_chat', 'education_question_generation')),
  conversation_id uuid null references public.ai_conversations(id) on delete cascade,
  message_id uuid null references public.ai_messages(id) on delete cascade,
  storage_path text not null unique,
  mime_type text not null check (mime_type in ('image/jpeg', 'image/png', 'image/webp')),
  byte_size integer not null check (byte_size > 0 and byte_size <= 1048576),
  created_at timestamptz not null default now(),
  constraint ai_attachments_purpose_context_check check (
    (purpose = 'nextgen_chat' and conversation_id is not null and message_id is not null)
    or
    (purpose = 'education_question_generation' and conversation_id is null and message_id is null)
  ),
  constraint ai_attachments_storage_path_owner_check check (
    storage_path like user_id::text || '/%'
  )
);

drop index if exists public.ai_attachments_one_image_per_message_idx;
create index if not exists ai_attachments_message_lookup_idx
  on public.ai_attachments(message_id, created_at)
  where message_id is not null;

create index if not exists ai_attachments_user_created_idx
  on public.ai_attachments(user_id, created_at desc);

create index if not exists ai_attachments_education_lookup_idx
  on public.ai_attachments(id, user_id)
  where purpose = 'education_question_generation';

alter table public.ai_attachments enable row level security;

revoke all on public.ai_attachments from anon, public;
grant select, insert, delete on public.ai_attachments to authenticated;

drop policy if exists ai_attachments_select_own on public.ai_attachments;
create policy ai_attachments_select_own
  on public.ai_attachments for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists ai_attachments_insert_own on public.ai_attachments;
create policy ai_attachments_insert_own
  on public.ai_attachments for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and storage_path like (select auth.uid())::text || '/%'
    and (
      (
        purpose = 'nextgen_chat'
        and exists (
          select 1
          from public.ai_conversations c
          join public.ai_messages m
            on m.conversation_id = c.id
           and m.user_id = c.user_id
          where c.id = conversation_id
            and c.user_id = (select auth.uid())
            and m.id = message_id
            and m.role = 'user'
        )
      )
      or
      purpose = 'education_question_generation'
    )
  );

drop policy if exists ai_attachments_delete_own on public.ai_attachments;
create policy ai_attachments_delete_own
  on public.ai_attachments for delete to authenticated
  using ((select auth.uid()) = user_id);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'ai-inputs',
  'ai-inputs',
  false,
  1048576,
  array['image/jpeg', 'image/png', 'image/webp']::text[]
)
on conflict (id) do update
set public = false,
    file_size_limit = 1048576,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']::text[];

drop policy if exists ai_inputs_select_own on storage.objects;
create policy ai_inputs_select_own
  on storage.objects for select to authenticated
  using (
    bucket_id = 'ai-inputs'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists ai_inputs_insert_own on storage.objects;
create policy ai_inputs_insert_own
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'ai-inputs'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists ai_inputs_delete_own on storage.objects;
create policy ai_inputs_delete_own
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'ai-inputs'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
