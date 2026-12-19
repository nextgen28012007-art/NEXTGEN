-- Security hardening: remove the duplicate profile UPDATE policy.
-- The original "Users can update their own profile" policy remains in place
-- with the same auth.uid() = id USING and WITH CHECK predicates.
-- Applied to the active NEXTGEN Supabase project on 2026-12-20.
drop policy if exists "Users update own profile" on public.user_profiles;
