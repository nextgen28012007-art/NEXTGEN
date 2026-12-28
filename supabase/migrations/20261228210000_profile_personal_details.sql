-- NEXTGEN profile-visible Personal Background and Interests & Lifestyle fields.
-- Additive schema change only. Review and explicitly approve before applying to live Supabase.
begin;

alter table public.user_profiles
  add column if not exists hometown text,
  add column if not exists current_city text,
  add column if not exists country text,
  add column if not exists languages text[] not null default '{}',
  add column if not exists education text,
  add column if not exists institution text,
  add column if not exists profession text,
  add column if not exists workplace text,
  add column if not exists hobbies text[] not null default '{}',
  add column if not exists favorite_music text[] not null default '{}',
  add column if not exists favorite_books text[] not null default '{}',
  add column if not exists favorite_movies text[] not null default '{}',
  add column if not exists favorite_activities text[] not null default '{}',
  add column if not exists interest_categories text[] not null default '{}',
  add column if not exists personal_quote text;

commit;
