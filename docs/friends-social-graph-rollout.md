> **BRANCH ROLLOUT SPECIFICATION — NOT A LIVE-STATE CLAIM.** Items below describe the feature branch's intended implementation and tests. They are not proof that the branch migrations are applied to the active Supabase project or that the feature is released. Confirm the exact migration history and Owner approval before any rollout. The 16-hour directional re-block cooldown is an approved product invariant and is also recorded in the canonical architecture/API contracts.

# NEXTGEN Social Platform rollout

## Implemented on this feature branch

### Friends and social graph
- Dedicated `/friends/` page: Requests, Friends, Followers, Following, Find People, and Blocked.
- Send, accept, decline, cancel, unfriend, follow, unfollow, block, and unblock actions.
- Blocking removes existing friend/request and follow edges in both directions.
- After unblocking, the same blocker cannot re-block the same account until 16 hours have elapsed. The database trigger enforces the cooldown.
- Search and relationship RPCs return only minimal profile fields; email and phone are not returned.
- Paginated relationship lists, counts, and Realtime refresh.

### Home Feed
- Post audiences: Public, Friends, Only Me.
- Database visibility rules enforce audience access and block relationships; the UI is not the security boundary.
- Home Feed media bucket is private. Signed URLs are issued only when the parent post is visible.
- Post owners can edit/delete posts and change audience.
- Reactions: Like, Love, Celebrate, Support, Insightful.
- Comments support replies, editing, and deletion; deleting a parent comment removes its replies.
- Realtime feed refresh and social activity notifications.

### Messaging
- One-to-one text conversations, user search, conversation creation, realtime delivery, and paginated history.
- Block relationships prevent new conversations and stop reads/sends in existing conversations.
- Unread counts and per-user last-read timestamps.
- New-message notifications. Group Voice/Video Calling remains OFF and deferred.

### Profile
- Interests & Lifestyle and Personal Background are editable on the Profile page; Bio is below them.
- Display name editing is in the separate Personal Details page.

### Notifications
- Realtime unread count in the top navigation.
- Social notifications for friend requests, accepted requests, follows, reactions, comments/replies, and direct messages.
- Inbox supports individual read state and Mark All as Read.

## Branch migrations
Apply in order only after review and explicit Owner approval:

1. `20261228153000_friends_social_graph.sql` — friends, follows, blocks, cooldown.
2. `20261228190000_social_platform_completion.sql` — feed audience RLS, private feed media, blocked messaging, profile fields, social notifications.
3. `20261228193000_messaging_unread_and_block_aware_search.sql` — conversation read state, unread count, block-aware search, message notifications.
4. `20261228194500_move_social_rpc_implementations_private.sql` — private-schema SECURITY DEFINER implementations with SECURITY INVOKER public RPC wrappers.
5. `20261228195000_home_feed_replies.sql` — threaded replies and reply notifications.
6. `20261228200000_home_feed_reactions.sql` — typed reactions.

The Home Feed and Messaging foundation migrations already exist earlier in the parent branch. Confirm the exact applied migration history before applying this branch's migrations; never apply a migration twice under a different name.

## Security notes
- Feed audience checks, block checks, direct-message access, and storage reads are enforced by database policies/functions.
- Privileged implementation functions live in the non-exposed `private` schema. Public RPCs are invoker wrappers with authenticated-only grants.
- Run Supabase database tests and current Security/Performance/Health issues after applying to a disposable development database. Review every SECURITY DEFINER function and Storage policy.
- Existing signed URLs for any previously public Home Feed images may remain valid until their expiry; rotate/revoke Storage URL signing keys if an immediate invalidation is required.

## Verification and release status
- Playwright browser and Friends workflows are configured for the feature branch.
- `supabase/tests/social_platform_rls_test.sql` covers feed visibility, block behavior, direct-message prevention, and the 16-hour re-block cooldown.
- Real multi-account end-to-end verification still requires dedicated A/B/C test accounts and a development database with all branch migrations applied.
- Live Supabase currently has the base Home Feed/Messaging tables but not the Friends/Follow/Block schema or these new privacy/notification enhancements.
- **No live migration, PR merge, or production deployment has been performed.**
