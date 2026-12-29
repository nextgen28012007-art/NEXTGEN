# NEXTGEN Database, API and Security Verification

**Audit date:** 2026-12-29  
**Project:** NEXTGEN Supabase project pmxplsuezcyxcvypvkmt (Singapore)  
**Method:** read-only schema, migration, grant, function, storage and Advisor inspection. No SQL changes, migrations, role changes, Auth changes or deployment were made in this audit.

## 1. Live database inventory

| Object | Live result | Assessment |
|---|---:|---|
| Public tables | 39 | Present |
| Public tables with RLS | 39/39 | Pass for RLS enablement |
| Private tables | 8 | Present |
| Private tables with RLS | 8/8 | Pass for RLS enablement |
| Public RLS policies | 94 | Present; policy correctness still needs adversarial tests |
| Private RLS policies | 0 | Intentional only while private tables remain unexposed and have no anon/authenticated table grants |
| Recorded migrations | 49 | Live migration history read successfully |
| Public functions | 27 | Includes invoker wrappers and trigger-only functions |
| Private functions | 42 | Includes guarded internal functions |
| Active Edge Functions | 1 | nextgen-ai-chat, version 11, JWT verification on |
| Storage buckets | 1 | home-feed, private, 1 MiB limit, JPEG/PNG/WebP only |

### Public table domains

- Identity and User Panel: user_profiles, account_activity, user_notification_preferences, user_notifications, user_privacy_preferences, user_workspace_items, user_account_requests.
- AI: ai_conversations, ai_messages.
- Business: business_store_profiles, business_service_profiles, business_products, business_customers, business_orders, business_order_items.
- Education: education_classes, education_enrollments, education_lesson_progress, education_quiz_attempts.
- Design and legacy code library: design_projects, developer_snippets.
- Community: community_posts, community_comments, community_reactions, community_reports.
- Home feed: home_feed_posts, home_feed_comments, home_feed_likes.
- Payments: payment_plans, payment_requests, user_subscriptions.
- Friends and messaging: social_friend_requests, user_follows, user_blocks, user_block_cooldowns, direct_conversations, direct_conversation_members, direct_messages, direct_conversation_reads.

Private tables: ai_request_limits, audit_logs, business_memberships, business_workspaces, permissions, roles, user_permission_grants, user_role_assignments.

## 2. Grants and row-level security

Verified live facts:

- All 39 public tables and all 8 private tables have RLS enabled.
- 94 policies exist in the public schema.
- Private tables have no RLS policies. This is acceptable only because browser roles have no direct table grants and private schema objects are accessed through narrowly scoped functions.
- The current role_table_grants inspection showed no direct anon/authenticated grants on private tables.
- public.user_block_cooldowns has RLS enabled but no policy; the current grants inspection showed no anon/authenticated table privileges for it. Treat it as internal-only and do not add broad policies to silence the Advisor.
- Anonymous SELECT is granted on selected public feed/class surfaces. RLS must continue to restrict visibility to intended public content. Re-test friends-only and only-me posts using anonymous and unrelated authenticated accounts.
- Business orders and order items are SELECT-only for authenticated clients; writes must continue through the atomic order RPC so browser clients cannot bypass stock checks.

**Important:** RLS enabled is not proof that every policy is correct. Test own-row access, second-user denial, workspace isolation, blocked-user rules, private post visibility and role/permission revocation.

## 3. Current public RPC surface

The current public invoker API includes:

- Business: create_business_workspace, list_my_business_workspaces, list_business_workspace_members, manage_business_workspace_member, create_business_order, update_business_order_status.
- Messaging: search_direct_message_users, create_direct_conversation, list_direct_conversations.
- Friends/social: search_social_users, list_social_people, list_social_requests, get_social_counts.
- AI: consume_ai_request.
- Payments: list_payment_requests, submit_subscription_payment.
- Other internal wrappers exist for identity/permission and moderation workflows. Their existence does not authorize administrative UI exposure in the current product.

The actual API is Supabase Data API + RPC + Edge Functions. There is no verified deployed Laravel/MySQL server or custom /api/v1 REST application. The previous Laravel/MySQL API proposal is superseded.

## 4. AI Edge Function verification

Live Edge Function inventory:

- Name: nextgen-ai-chat
- Status: ACTIVE
- Version: 11
- verify_jwt: true
- Allowed browser origin in deployed source: https://nextgen-9b6.pages.dev
- Requires a Bearer JWT and verifies the user with Supabase Auth.
- Confirms the conversation belongs to the signed-in user.
- Reads only that user's latest 12 messages.
- Applies a bounded request body, validates JSON and conversation ID, checks that the latest message is awaiting an AI response, and calls consume_ai_request.
- Uses OpenAI gpt-4o-mini as primary when OPENAI_API_KEY is present; automatically attempts Gemini 2.5 Flash when OpenAI is absent or fails and GEMINI_API_KEY is present.
- Provider secrets are read from Edge Function environment variables, not browser code.

**Product decision to confirm:** the deployed implementation performs automatic Gemini fallback. If the approved NEXTGEN AI policy requires explicit Owner approval before switching providers, this behavior does not yet match that policy and must be changed only after confirming the intended rule. Secret presence and real provider success were not verifiable from the connected project tools; a live authenticated test is still required.

## 5. Storage verification and integration gap

Live Storage inventory contains one bucket:

- home-feed: private bucket, maximum 1 MiB per object, allowed MIME types image/jpeg, image/png and image/webp.

The Friends frontend source currently attempts to build avatar URLs from a profile-media bucket. No profile-media bucket appeared in the live bucket inventory. This is a likely integration mismatch for avatars and must be resolved before release: either use a verified existing private bucket/policy flow or update the UI to an approved profile-media design. Do not make the bucket public just to make images display.

The home-feed bucket's object policies and upload/download paths still need dedicated negative-path tests. Do not treat a private bucket setting alone as proof of object authorization.

## 6. Current Supabase Advisor findings

### Security

- Warning: Auth leaked-password protection is disabled.
- Informational: 9 RLS-enabled/no-policy findings: eight private tables (intentionally no browser policies) and public.user_block_cooldowns (no client grants).
- No critical finding was returned in this security check.

Remediation:
1. Check whether the current Supabase plan exposes native leaked-password protection. If unavailable on the Free plan, record the limitation and maintain the existing best-effort client check without claiming it is equivalent to server-side protection.
2. Keep private tables unexposed and ungranted to browser roles.
3. Keep user_block_cooldowns internal-only unless a concrete authenticated use case requires a narrowly scoped function.

### Performance

- 3 unindexed foreign-key findings: education_classes.created_by, home_feed_comments.user_id and user_block_cooldowns.blocked_id.
- 33 unused-index informational findings.

Do not drop unused indexes or add indexes blindly. Check actual query plans and expected workload, then add/drop only with a migration and regression evidence.

## 7. SECURITY DEFINER review

The live catalog shows 5 SECURITY DEFINER functions in public and 40 in private.

The 5 public SECURITY DEFINER functions inspected have an empty search_path and ACL limited to postgres; no client EXECUTE grant appeared in their ACL. They are trigger-oriented functions. This is materially safer than a client-callable public definer RPC, but still requires source review and regression tests when changed.

Private SECURITY DEFINER functions must remain internal, use a fixed empty search_path, validate auth.uid()/ownership/permission, and expose only narrowly scoped SECURITY INVOKER wrappers where browser use is necessary. Never add SECURITY DEFINER to solve a permission error without reviewing its privilege boundary.

## 8. Hosting and external security checks

Repository source includes a Cloudflare Pages _headers file with basic hardening headers. This does not prove that the production hostname currently serves those headers.

Still unverified from this audit:
- Actual deployed response headers on nextgen-9b6.pages.dev and any custom domain.
- Cloudflare WAF/managed rules and rate-limiting state.
- Final Supabase Auth Site URL and exact redirect allow-list.
- SMTP delivery, confirmation/recovery email templates, OTP expiry and rate limits.
- Native leaked-password protection availability/configuration.
- GitHub main-branch protection and required checks.
- Backup/restore drill and independent penetration/security review.
- Real multi-account RLS tests across ordinary users and separate business workspaces.
- TOTP enrollment/verification on the intended privileged account.
- Production AI provider secret availability and live fallback behavior.

## 9. Security test matrix required before release

| Test | Expected result |
|---|---|
| Anonymous read of private profile/account records | Denied |
| User A reads/updates User B profile, activity, workspace or notifications | Denied |
| User A reads User B AI conversations/messages | Denied |
| Business member reads a different workspace | Denied |
| Direct browser insert/update to business_orders or business_order_items | Denied |
| Invalid order stock/quantity or concurrent oversell | Transaction rejected; stock remains consistent |
| Friends-only / only-me post read by unrelated user | Denied |
| Blocked pair attempts messaging/follow/friend edge | Denied according to block policy |
| Non-member reads a direct conversation/message | Denied |
| Client attempts to approve payment or alter subscription state | Denied |
| Duplicate payment transaction reference | Rejected |
| AI request without JWT / wrong conversation owner / oversized body | Rejected |
| AI request rate limit reached | 429 or safe bounded response |
| Storage object path for another user | Denied |
| User Panel navigation or direct route attempts to reach Admin UI | No Admin UI route or link in the approved release |

## 10. Audit conclusion

**Database foundation:** substantial and live; 47 tables across public/private are RLS-enabled.  
**API foundation:** Supabase Data API, RPC and one active AI Edge Function are live.  
**Security:** baseline controls are present, but not production-certified. The leaked-password warning, storage/avatar mismatch, three missing FK indexes, unverified host settings, real provider test and multi-account adversarial tests remain open.

This report is a read-only snapshot, not a claim that all feature integrations or final production security verification are complete. No database or production changes were made during this audit.
