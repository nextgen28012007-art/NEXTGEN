# NEXTGEN API Contract — Supabase-native implementation

**Last reconciled:** 2026-12-29  
**Contract status:** Describes the current Supabase API surface and its release boundaries. This is not a Laravel/PHP API.

## 1. Base architecture

The active application uses:

- Supabase Auth for registration, sign-in, verification, recovery, MFA and sessions.
- Supabase Data API (PostgREST) for granted table operations protected by PostgreSQL grants and RLS.
- PostgreSQL RPCs for bounded transactional or sensitive operations.
- Supabase Edge Functions for server-side provider calls and integrations.
- Browser configuration contains only the Supabase project URL and publishable key.

There is no verified deployed custom /api/v1 Laravel/MySQL server. The former custom REST identity proposal is obsolete and must not be used as evidence of a running backend.

## 2. Authentication contract

The browser uses Supabase Auth SDK methods; there are no custom /auth REST handlers in this repository.

| User action | Supabase operation | Contract |
|---|---|---|
| Register | auth.signUp | Create an ordinary member account only. Never accept a browser-selected role or permission. |
| Confirm email | Supabase email confirmation / OTP flow | Email OTP policy is 8 digits; enforce expiry, resend limits and single-use verification. |
| Sign in | auth.signInWithPassword | Protected pages require a valid session. |
| Sign out | auth.signOut | Clear the local session and rely on provider revocation semantics. |
| Password recovery | auth.resetPasswordForEmail + recovery verification/update | Use generic account-enumeration-safe messages and configured redirects. |
| Change password | auth.updateUser | Require a valid authenticated session and password policy. |
| TOTP | auth.mfa.enroll / challenge / verify / unenroll | Verify enrollment and challenge with real accounts; do not confuse TOTP code length with the 8-digit email OTP policy. |
| Current identity | auth.getUser | Use verified provider identity for protected operations; never authorize using user-editable user_metadata. |

## 3. Data API contract

All table operations are subject to PostgreSQL grants and RLS. The browser must not assume that filtering a query by user_id is a security boundary; the database policy must independently enforce ownership.

### Read/write domains

| Domain | Tables | Client contract |
|---|---|---|
| User profile | user_profiles | Read/update only the signed-in user's permitted columns. |
| Account | account_activity, user_account_requests | Read own rows; insert only allowed own events/requests; account request status is not client-editable. |
| Privacy/notifications | user_privacy_preferences, user_notification_preferences, user_notifications | Read/write own preferences; user can update only permitted read state on own notifications. |
| Workspace | user_workspace_items | CRUD only own items. |
| AI history | ai_conversations, ai_messages | Read/write/delete only conversations/messages owned by the signed-in user; provider output is server-created. |
| Business | business_store_profiles, business_service_profiles, business_products, business_customers, business_orders, business_order_items | Scope every operation to an authorized business workspace. Order/order-item writes are RPC-only. |
| Education | education_classes, education_enrollments, education_lesson_progress, education_quiz_attempts | Published class read rules are explicit; progress/enrollment/attempt records are learner-scoped. |
| Design | design_projects | Own project records only; enforce temporary 48-hour inactivity cleanup for unexported project data. |
| Community | community_posts, community_comments, community_reactions, community_reports | Authenticated access and author/report ownership rules; do not expose moderation review controls in User Panel. |
| Home feed | home_feed_posts, home_feed_comments, home_feed_likes | Public/friends/only_me visibility must be enforced by RLS and private visibility helpers. |
| Friends | social_friend_requests, user_follows, user_blocks, user_block_cooldowns | Participant/owner-scoped operations; block rules must be enforced server-side. |
| Messaging | direct_conversations, direct_conversation_members, direct_messages, direct_conversation_reads | Conversation membership required for all reads/writes; membership rechecked for each operation. |
| Payments | payment_plans, payment_requests, user_subscriptions | User can read active plans and own payment/subscription records; browser cannot approve, refund or activate a subscription. |

## 4. Current public RPCs used by application domains

All function calls use Supabase RPC with the signed-in JWT. The function body and underlying private implementation must validate identity, ownership and workspace membership.

### Business
- create_business_workspace(p_name, p_slug)
- list_my_business_workspaces()
- list_business_workspace_members(p_workspace_id)
- manage_business_workspace_member(p_workspace_id, p_email, p_membership_role, p_operation)
- create_business_order(p_workspace_id, p_customer_name, p_customer_phone, p_customer_email, p_delivery_address, p_product_id, p_quantity)
- update_business_order_status(p_order_id, p_new_status)

Order creation is transactional and stock-aware. Direct client writes to business_orders and business_order_items remain revoked.

### Messaging
- search_direct_message_users(p_query)
- create_direct_conversation(p_target_user_id)
- list_direct_conversations()

The user must be eligible to message the target; blocks and membership rules are enforced server-side. The current release does not include AI & Smart Messaging.

### Friends and social
- search_social_users(p_query)
- list_social_people(p_list, p_limit, p_offset)
- list_social_requests(p_direction, p_limit, p_offset)
- get_social_counts()

Friend/follow/block mutations must follow the table policies and triggers. UI-only hiding is insufficient. **Directional re-block cooldown:** after user A unblocks user B, A must not be able to block B again until 16 hours have elapsed. Enforce this in a database trigger or guarded RPC using the persisted unblock timestamp; reject earlier attempts even if the client is modified. The rule does not imply that B is restricted from independently blocking A.

### AI
- consume_ai_request()

This is the server-side rate/usage gate called by the AI Edge Function; clients must not bypass it by calling a provider directly.

### Payments
- list_payment_requests(p_limit)
- submit_subscription_payment(p_plan_code, p_provider, p_customer_reference)

The payment submission RPC must validate the active plan, exact configured amount/currency, provider, duplicate transaction reference and rate guard. It creates a request only; it does not mark the payment as paid or activate a plan.

## 5. Edge Function contract — nextgen-ai-chat

- Method: POST; OPTIONS for CORS preflight.
- JWT verification: enabled in deployed Supabase configuration.
- Required request JSON: { "conversation_id": "<UUID>" }.
- Required header: Authorization: Bearer <Supabase access token>.
- Origin allow-list in the currently deployed source: https://nextgen-9b6.pages.dev.
- Content type: application/json.
- Body limit: 1 KiB.
- Ownership: conversation and messages must belong to auth.getUser() identity.
- Context: latest 12 messages, ordered chronologically before provider submission.
- Latest message must be a user message awaiting a response.
- Usage guard: consume_ai_request RPC.
- Providers: OpenAI gpt-4o-mini primary; Gemini 2.5 Flash automatic fallback when configured and primary is unavailable/fails.
- Output: JSON answer/provider/model; safe error responses for invalid session, invalid request, missing conversation, rate limit, provider failure and configuration failure.
- Provider keys: OPENAI_API_KEY and GEMINI_API_KEY are server-side secrets only.

**Open policy question:** automatic Gemini fallback is the current deployed behavior. If provider switching requires explicit Owner approval, revise this function only after the policy is confirmed and test both providers.

## 6. Payment state contract

The user journey is:

1. Read active plan and authoritative price from payment_plans.
2. Choose payment provider.
3. Display the configured receiver instructions.
4. User sends funds outside NEXTGEN and enters the transaction reference.
5. Authenticated submit_subscription_payment creates a pending request.
6. Verification/review is performed through the approved trusted review path.
7. Only the server-side approved transition may activate or renew user_subscriptions.
8. User Panel displays status; it cannot approve or alter payment state.

No official bKash/Nagad/Rocket merchant settlement API is documented as connected. Do not label manual TrxID review as automatic payment verification.

## 7. Standard error contract

Supabase SDK errors should be translated into safe, consistent UI states:

- Authentication required: route to /account/auth.html without losing a safe return path.
- Validation error: field-level message; do not send invalid payload.
- Permission denied / RLS: show a neutral access error; never expose SQL/function internals.
- Not found: do not reveal another user's resource existence.
- Duplicate request/reference: explain that the request already exists.
- Rate limited: show retry timing without allowing rapid resubmission.
- Provider unavailable: preserve the user's saved message and allow a safe retry.
- Network timeout: indicate that final server state is unknown until refreshed; avoid blind duplicate writes.

Never show stack traces, raw SQL errors, access tokens, OTPs, passwords, service-role keys or provider secrets.

## 8. Contract tests

- Anonymous users cannot read private profile, account, AI, business, messaging, payment or workspace data.
- User A cannot read or mutate User B's rows.
- A business member cannot cross workspace boundaries.
- Direct order/order-item table writes are rejected.
- Duplicate order submission does not double-decrement stock.
- Duplicate payment references are rejected.
- Browser cannot set payment approval/subscription activation state.
- A blocked pair cannot start or continue prohibited social/messaging actions.
- A non-member cannot fetch direct conversation history.
- AI Edge Function rejects missing/invalid JWT, wrong conversation owner, oversized body, invalid JSON, non-pending assistant response and rate-limit overflow.
- Provider failures do not create duplicate assistant messages.
- Storage objects cannot be fetched by unauthorized users.
- Email verification/recovery tokens expire and cannot be replayed.
- MFA challenge is required where configured for privileged backend operations.

## 9. Out of scope

- No Laravel/MySQL API server or custom /api/v1 routes.
- No browser service-role client.
- No arbitrary public code execution endpoint.
- No AI & Smart Messaging.
- No Admin Panel, Owner Panel or admin-specific User Panel routes.
- No automatic payment settlement claim without a verified provider integration.
