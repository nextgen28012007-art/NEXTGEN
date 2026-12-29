-- Only videos verified against the single official NEXTGEN Education channel are readable.
create table if not exists public.edu_youtube_videos (
  video_id text primary key check (video_id ~ '^[A-Za-z0-9_-]{11}$'),
  channel_id text not null,
  title text not null check (char_length(title) between 1 and 300),
  description text not null default '' check (char_length(description) <= 5000),
  subject text not null default '' check (char_length(subject) <= 120),
  chapter text not null default '' check (char_length(chapter) <= 180),
  published_at timestamptz,
  privacy_status text not null default 'public' check (privacy_status = 'public'),
  is_verified boolean not null default false,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists edu_youtube_videos_public_subject_idx
  on public.edu_youtube_videos(subject, published_at desc)
  where is_verified = true and privacy_status = 'public';

alter table public.edu_youtube_videos enable row level security;
drop policy if exists edu_youtube_videos_official_read on public.edu_youtube_videos;
create policy edu_youtube_videos_official_read
  on public.edu_youtube_videos for select to anon, authenticated
  using (is_verified = true and privacy_status = 'public');

revoke all on public.edu_youtube_videos from public, anon, authenticated;
grant select on public.edu_youtube_videos to anon, authenticated;
grant all on public.edu_youtube_videos to service_role;

-- Retire direct browser access to the legacy free-form class feed. New content must
-- enter through the server-side YouTube channel verifier.
revoke all on public.education_classes from public, anon, authenticated;
