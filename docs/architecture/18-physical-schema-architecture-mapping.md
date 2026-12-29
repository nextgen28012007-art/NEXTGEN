# 18 — Physical Schema-to-Architecture Mapping (Read-only)

**Audit date:** 2026-12-29  
**Source:** Live Supabase catalog inspection for project `pmxplsuezcyxcvypvkmt`  
**Scope:** Table names, columns, keys, RLS flags and policy counts. No user-row contents were read. No database writes or configuration changes.

## 1. Confirmed live application tables

The live inventory contains 39 tables in `public` and 8 tables in `private`. All 47 have RLS enabled. None of the inspected tables has FORCE RLS enabled. Policy counts below are catalog counts, not a correctness verdict.

| Architecture domain | Live tables | Current finding |
|---|---|---|
| Identity/Profile | `user_profiles` plus Supabase Auth users | Profile table exists; field-level audience/privacy model is not evident in this table alone. |
| Roles/Permissions | `private.roles`, `private.permissions`, `private.user_role_assignments`, `private.user_permission_grants` | Role foundation exists; all are private-schema RLS-enabled with zero table policies. Verify schema grants and privileged RPC boundary. |
| Business workspaces | `private.business_workspaces`, `private.business_memberships`, `business_store_profiles`, `business_service_profiles`, `business_products`, `business_customers`, `business_orders`, `business_order_items` | Business data exists. Product scope must be reconciled with current Owner module decisions; do not infer that this authorizes Developer/Tools. |
| Social/feed | `home_feed_posts`, `home_feed_comments`, `home_feed_likes`, `social_friend_requests`, `user_follows`, `user_blocks`, `user_block_cooldowns` | Feed, replies/comments, reactions, friend requests, follow and block primitives exist. |
| Community | `community_posts`, `community_comments`, `community_reactions`, `community_reports` | Community content and moderation primitives exist; this is distinct from the approved core Home Feed until route/product mapping says otherwise. |
| Messaging | `direct_conversations`, `direct_conversation_members`, `direct_conversation_reads`, `direct_messages` | Direct messaging schema exists. Group/channel/call schema was not found in the inspected public/private table inventory. |
| Notifications | `user_notifications`, `user_notification_preferences` | In-app notification and preference tables exist. Device push endpoints and complete five-page UI need separate evidence. |
| Education | `education_classes`, `education_enrollments`, `education_lesson_progress`, `education_quiz_attempts` | Classes, enrollment, progress and quiz attempts exist. Full School/College/Polytechnic/University/Skills/Course hierarchy and Education AI-specific persistence are not evidenced by these tables alone. |
| Designer | `design_projects` | Saved project record exists. Temporary editing-project lifecycle, temporary assets and automatic 48-hour deletion are not evidenced by this table alone. |
| Account/Safety | `account_activity`, `user_account_requests`, `user_privacy_preferences`, `user_notification_preferences` | Account requests/activity and basic preferences exist. Complete account export/deletion lifecycle still requires function/job evidence. |
| Payments/subscriptions | `payment_plans`, `payment_requests`, `user_subscriptions` | Payment request and subscription records exist. These must not be exposed as general More Menu destinations; Owner's menu decision remains authoritative. |
| AI service | `ai_conversations`, `ai_messages`, `private.ai_request_limits` | General AI persistence/limits exist. Messages AI & Smart Messaging remains out of scope; Education AI must have explicit separation and authorization. |
| Audit/operations | `private.audit_logs` | Metadata audit table exists; inspect retention, field allowlist and privileged write path. |

## 2. RLS inventory findings

- 39/39 public tables: RLS enabled.
- 8/8 private tables: RLS enabled.
- 94 policies across 38 public tables.
- `public.user_block_cooldowns`: RLS enabled, zero policies.
- Eight private tables have zero table policies: `ai_request_limits`, `audit_logs`, `business_memberships`, `business_workspaces`, `permissions`, `roles`, `user_permission_grants`, `user_role_assignments`.

No automatic policy changes were made. A no-policy table can be intentionally private if schema grants and server-only RPCs are correctly constrained. Verify schema USAGE, table privileges, function EXECUTE grants, SECURITY DEFINER ownership/search_path and call authorization before accepting this design.

## 3. Architecture gaps that are now evidence-based

1. **Messages scope gap:** current physical schema proves direct messages only. Group, channel and call session/participant persistence are not present in this inspected table inventory. The Owner-approved first-release calling decision remains the product target; it is not evidence of implementation.
2. **Stories/Albums/Media gap:** no dedicated Story, Story Archive/Highlights, Album, media asset/access grant, or upload-intent tables appeared in the inspected public/private inventory.
3. **Education scope gap:** current tables support classes and basic learning progress, but do not alone prove the complete multi-institution education architecture or the dedicated Education AI boundary.
4. **Designer lifecycle gap:** `design_projects` does not alone prove temporary project TTL, asset cleanup, cache purge or 48-hour expiry enforcement.
5. **Localization gap:** a preferred-language field exists on `user_profiles`; a verified country/language/locale registry and translation catalog were not evidenced.
6. **Search gap:** no dedicated permission-aware search index/catalog was identified in this inventory; implementation may use external or query-based search and must be verified.
7. **Developer scope conflict:** `public.developer_snippets` exists physically even though the current Owner scope excludes the Developer system. Do not expose or extend it as a product feature. Decide with the Owner whether it is legacy data to preserve, migrate, or remove in a separately approved change.
8. **Subscription navigation conflict:** payment/subscription tables exist physically; their presence does not override the Owner decision to exclude Subscription Management from the general More Menu.

## 4. Exact route mapping remains a repository task

The canonical route registry defines page IDs and ownership but explicitly requires runtime route export and mapping. This audit did not obtain a verified router file inventory, so no runtime paths are asserted here. Developers must locate the router entry point, enumerate all routes, and map each to page ID, guard, module owner, entry point and deep-link behavior.

## 5. Next verification sequence

1. Fetch repository route source and enumerate route definitions.
2. Fetch every repository migration filename and compare exact version/name pairs with the live migration history.
3. Inspect all public policies, private-schema grants, functions and Storage bucket/object policies.
4. Inspect Realtime publication membership and channel authorization.
5. Build the full role × resource × action × scope positive/negative test matrix.
6. Produce UI mockups per canonical page and link each mockup to page ID, states and responsive variants.
7. Record exact test logs and review all Owner-locked constraints before final acceptance.

## 6. Acceptance status

**Physical schema discovery: performed.**  
**Logical-to-physical mapping: partial; documented above.**  
**RLS correctness: not certified.**  
**Runtime route/API/realtime mapping: not yet verified.**  
**Visual page mockups: still required.**  
**Implementation/deployment readiness: not approved by this audit.**

No code, live schema, data, Auth setting, Storage setting, branch merge or deployment was changed by this audit.
