-- NEXTGEN Community moderation queue
-- Applied to Supabase project pmxplsuezcyxcvypvkmt on 2026-12-20.
alter table public.community_reports
  add column if not exists status text not null default 'pending',
  add column if not exists moderator_note text,
  add column if not exists reviewed_by uuid references auth.users(id) on delete set null,
  add column if not exists reviewed_at timestamptz;
alter table public.community_reports drop constraint if exists community_reports_status_check;
alter table public.community_reports add constraint community_reports_status_check check (status in ('pending','reviewing','actioned','dismissed'));
alter table public.community_reports drop constraint if exists community_reports_moderator_note_check;
alter table public.community_reports add constraint community_reports_moderator_note_check check (moderator_note is null or char_length(moderator_note) <= 1000);
create index if not exists community_reports_status_created_idx on public.community_reports(status, created_at desc);
create or replace function public.can_moderate_community()
returns boolean language sql stable security definer set search_path = ''
as $$
 select coalesce(auth.uid() is not null,false) and
 (private.is_active_owner() or exists(select 1 from private.user_permission_grants g where g.user_id=auth.uid() and g.permission_code='community.moderate' and g.revoked_at is null));
$$;
revoke all on function public.can_moderate_community() from public,anon;
grant execute on function public.can_moderate_community() to authenticated;
drop policy if exists "Community moderators read reports" on public.community_reports;
create policy "Community moderators read reports" on public.community_reports for select to authenticated using ((select public.can_moderate_community()));
create or replace function public.review_community_report(target_report_id uuid,new_status text,review_note text default null)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare updated_id uuid;
begin
 if auth.uid() is null or not public.can_moderate_community() then raise exception 'Community moderation permission required' using errcode='42501'; end if;
 if new_status not in ('reviewing','actioned','dismissed') then raise exception 'Invalid report status' using errcode='22023'; end if;
 if review_note is not null and char_length(review_note)>1000 then raise exception 'Review note must be 1,000 characters or fewer' using errcode='22023'; end if;
 update public.community_reports set status=new_status,moderator_note=nullif(btrim(review_note),''),reviewed_by=auth.uid(),reviewed_at=now()
 where id=target_report_id returning id into updated_id;
 if updated_id is null then raise exception 'Report not found or unavailable' using errcode='P0002'; end if;
 insert into private.audit_logs(actor_user_id,action_code,target_type,target_id,metadata)
 values(auth.uid(),'community.report.reviewed','community_report',updated_id::text,jsonb_build_object('status',new_status));
 return jsonb_build_object('id',updated_id,'status',new_status);
end;
$$;
revoke all on function public.review_community_report(uuid,text,text) from public,anon;
grant execute on function public.review_community_report(uuid,text,text) to authenticated;
