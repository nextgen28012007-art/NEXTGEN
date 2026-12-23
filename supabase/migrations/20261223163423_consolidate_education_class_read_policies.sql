drop policy if exists "Published education classes are publicly readable" on public.education_classes;
create policy "Published education classes are publicly readable"
  on public.education_classes for select
  to anon
  using (is_published = true);

drop policy if exists "Owner can read all education classes" on public.education_classes;
create policy "Published classes and Owner access are readable"
  on public.education_classes for select
  to authenticated
  using (is_published = true or (select private.is_active_owner()));
