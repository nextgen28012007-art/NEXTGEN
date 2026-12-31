> **ROLLOUT / MIGRATION STATUS NOTE.** This document describes a specific Home Feed and Messaging migration rollout. Verify the current branch and live migration history before relying on its status statements. Do not replay migrations blindly. The canonical User Panel behavior and scope are defined in [00 — Developer Start Here](00_DEVELOPER_START_HERE.md), [Architecture](ARCHITECTURE.md), [API Contract](../backend/API_CONTRACT.md) and the current [Final Integration Matrix](FINAL_INTEGRATION_MATRIX.md).

# NEXTGEN Home Feed and Messaging backend rollout

This feature is delivered through reviewed database migrations and browser integration. The live NEXTGEN database migration history currently includes:
- `20261228095700_home_feed_and_direct_messaging`
- `20261228100621_enable_home_feed_realtime`

## Before any future rollout changes

1. Confirm the intended Supabase project is NEXTGEN (`pmxplsuezcyxcvypvkmt`).
2. Do not apply duplicate schema migrations; the two versions above are already present in live migration history.
3. Never paste service-role credentials into browser code.
4. Confirm the `home-feed` Storage bucket has a 1 MiB limit and allows only JPEG, PNG, and WebP.
5. Keep RLS enabled on every exposed table and verify grants separately from row policies.

## Home Feed checks

- Signed-out visitor: can read public posts and public post images.
- Signed-in user: can publish text-only posts or a post with one JPEG/PNG/WebP image up to 1 MiB.
- Uploads are stored under the authenticated user's UUID folder.
- A user can like/unlike and add text-only comments.
- A user can delete only their own posts, comments, and likes.
- Try an image larger than 1 MiB and a disallowed MIME type; both must be rejected.

## Messaging checks

Use two separate dedicated test accounts, plus a third account for the isolation check.

- Account A can search for Account B without exposing email, phone, or other private account fields.
- A and B can open one one-to-one conversation and exchange text messages up to 4,000 characters.
- Reopening the same pair reuses the existing conversation.
- Account C cannot list, read, or insert messages into A/B's conversation.
- Verify realtime delivery, reconnect behavior, and message history pagination.
- Signed-out visitors cannot search, view conversation history, or send messages.
- Message text is rendered as text, never interpreted as HTML.

## Automated checks

The Playwright smoke test validates the Messaging page controls and message-history pagination affordance. The authenticated multi-user test in `tests/e2e/messaging-multiuser-realtime.spec.ts` signs in two independent browser contexts, verifies bidirectional message delivery and history, then checks Home Feed post, like, and comment updates. An optional third account verifies non-member isolation.

Configure all six of these as **Repository Actions secrets** to run the live two-account and outsider-isolation checks:
- `NEXTGEN_E2E_USER_A_EMAIL` and `NEXTGEN_E2E_USER_A_PASSWORD`
- `NEXTGEN_E2E_USER_B_EMAIL` and `NEXTGEN_E2E_USER_B_PASSWORD`
- `NEXTGEN_E2E_USER_C_EMAIL` and `NEXTGEN_E2E_USER_C_PASSWORD`

Do not use personal production accounts as test credentials. The workflow preflight now fails with a clear message if any of the six secrets are missing or empty; it no longer allows a green run that silently skips the live multi-user test. Dedicated test accounts must not require an unconfigured TOTP step.

## Current rollout status

- Both database migrations are present in live Supabase migration history.
- Live verification confirms RLS is enabled on `direct_conversations`, `direct_conversation_members`, and `direct_messages`.
- Live verification confirms authenticated-only table grants and member-scoped SELECT/INSERT policies for messages.
- Live publication includes `public.direct_messages`.
- The Messaging browser client supports user search, one-to-one conversation creation, message send, realtime updates, refresh/reconnect, and paginated history.
- A follow-up migration adds a sender/created-at index and a deterministic `(conversation_id, created_at DESC, id DESC)` pagination index. It replaces the older two-column conversation-history index. This migration is committed to the feature branch but has **not** been applied to live Supabase.
- The current live two-account Realtime CI run was executed before the user added the six dedicated account secrets; its log shows the A/B/C variables empty and the multi-user test skipped. A fresh workflow run is still required to verify the newly configured secrets and real delivery/isolation.
- The authenticated `SECURITY DEFINER` RPCs remain an explicit security review item: they use an empty `search_path`, reject unauthenticated calls, and are executable only by `authenticated`, but Supabase Advisor still reports them as warnings. Do not mark the system production-ready until the RPC behavior and two-/three-account isolation are verified.
- No merge or production deployment is performed by this work.
