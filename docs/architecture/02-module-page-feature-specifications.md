# 02 — Module Page & Feature Specifications

This document defines approved module page families and the feature-level requirements. Route strings are illustrative until reconciled with the actual router; see Document 03.

## 1. Social Home & Feed

**Home:** primary social entry point; stories surface, post composer entry, feed and navigation.  
**Feed:** cursor pagination, refresh/new-content indicator, server-authorized content, stable ordering and safe retry. Initial ranking default is recency plus relationship relevance; ranking weights remain configurable and must not hide chronological access without a product decision.

Feed cards support approved post types, author identity links, audience indicators, reactions, comments/replies, share, report and contextual actions. Deleted, expired, blocked or unauthorized content must not render, including in previews and cached responses.

## 2. Profile

One canonical profile route supports owner and visitor modes. Existing Profile Blueprint remains authoritative for its detailed page order and editors. Main Profile includes cover, profile photo, name, display-only assigned username, bio, Add menu exactly Story/Post/Text, About and My Content. Profile Add menu must not add Friends, Reels, Album or other actions.

Dedicated editors cover personal details, location at general area level, education, work, skills/interests, website/social links, profile photo, cover photo and bio. Never expose exact home address, live location, phone, email or security metadata as public profile fields.

My Content: All Posts and Photos (photos/albums). Published text/photo/video posts appear on the author's profile. Stories remain in a separate Stories surface. Reels stay deferred and disabled.

## 3. Posts, Photos & Albums

Create Post is available only from Home, not Profile Add. Support text, photo, video and multiple media, caption, permitted tags/mentions, audience selection, publish/cancel/failure states, edit/delete, reactions, comments/replies and sharing. Device Gallery/Photo Picker supports selecting media for Post, Photo/Album and Story flows. Photo Albums have a distinct creation/management flow entered through Photos, not Profile Add.

Media upload must finish and pass server validation before publish is confirmed. Post audience is evaluated on every read, search result, share preview, notification and media access.

## 4. Stories

Stories are created from Home and remain separate from permanent My Content tabs. Support photo, video and text stories, preview, audience, viewer list where permitted, reactions/replies, delete, archive and highlights. Existing Blueprint proposes 24-hour active visibility; treat it as a proposed default pending explicit Owner confirmation if the product requires a hard policy. Archive is user-controlled and must preserve original audience restrictions. Expired stories cannot be revived through stale URLs or caches.

## 5. Friends & Connections

Support friend request lifecycle (send, accept, reject, cancel, expire), unfriend, connection lists, search, mutual connections where privacy permits, and follow/unfollow only as separately modelled relationship types. Friend and follow are not interchangeable. Prevent duplicate/pending request conflicts. Block rules override all grants. Existing 16-hour block/unblock cooldowns are mandatory and server-enforced.

## 6. Messages & Calling

Messages Owner Decisions DEC-01–DEC-10 are authoritative:
- Optional per-conversation E2EE, explicitly enabled by the user.
- Message content expires after 7 days (168 hours) from server acceptance.
- No Supervisor/Admin content copies; only permitted non-content operational metadata.
- Sync to all authorized devices; revoked devices stop receiving new content.
- Edit within 5 minutes; unsend for everyone within 15 minutes.
- Photo 25 MB, video 100 MB, document/file 25 MB.
- At block time, user chooses the allowed shared-group membership action, subject to group permissions.
- First Release includes one-to-one voice/video and group voice/video calling.
- AI & Smart Messaging is fully disabled.

Calling belongs inside Messages; no standalone Calls module or global Calls navigation destination. Call history and incoming-call routing stay within Messages. Call media must be encrypted; exact cryptographic design/provider requires technical security review. Recording is off by default. Group participant capacity is configurable and set only after load/capacity testing.

## 7. Groups & Channels

Groups/channels are capabilities within Messages. Define Owner/Admin/member roles, invitation and join policies, membership changes, leave/remove permissions, group privacy, channel publisher/subscriber roles, and history visibility. Safe default: a newly added member does not automatically gain access to earlier private messages unless a group policy explicitly permits it. Removing a member revokes future access.

## 8. Notifications

Use the five canonical notification pages N01–N05 in the existing Notification Blueprint: Center, Preferences, Devices, Muted Sources, Help & Status. Reuse existing canonical device/session/settings routes rather than duplicate screens. Every notification routes to an authorized canonical resource destination.

## 9. Education

Keep E00–E09 page structure from the Education Blueprint. Scope includes School, College, Polytechnic, University, Skills and Online Courses. NEXTGEN Education AI is a dedicated Education capability, separate from general AI and Messages; it cannot access Messages without explicit permission (and Messages AI remains disabled).

## 10. Designer

Keep D00–D10: Designer Home, Create New Design, Templates, My Designs, Editor, Asset Library, Upload Center, Brand Studio, Export Center, Shared Designs and Designer Settings. Editor supports layers, text, image, shapes, crop, alignment, color, pages, zoom, undo/redo, autosave and recovery. Save Project differs from Export. Export files download directly to the user's device and are not stored in Supabase. Temporary editing data may remain in Supabase only as needed and must be permanently deleted no later than 48 hours after last activity, including related temporary assets/records/cache under NEXTGEN control.

## 11. Administration

Owner, Super Admin, Admin and Moderator workspaces are separate from ordinary User Panel. Moderator is restricted to their assigned workspace. Admins cannot access private Message Content by default. Administrative powers are scoped and audited.

## 12. Required page states

Every page must define initial loading, empty state, success, validation error, server error, offline, permission denied, expired/deleted, retry, conflict and partial success. No active route may be exposed for a deferred/unapproved feature.
