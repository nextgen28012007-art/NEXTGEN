# Document 22 — Complete Page Inventory and Interaction Blueprint Register

Status: Blueprint production register; planned scope, not completion evidence
Branch: docs/nextgen-complete-architecture-handoff
Repository: nextgen28012007-art/NEXTGEN

## 1. Purpose

This register defines the complete page-by-page and button-by-button documentation backlog for the approved NEXTGEN scope. Document 21 is the first detailed interaction contract. Every listed page must receive a dedicated specification or an explicitly documented reason why it is out of scope.

A listed page is a target requirement, not a claim that the page exists in the current application.

## 2. Required page specification template

Every page specification must include:
1. Canonical route and route parameters.
2. Entry points and allowed caller pages.
3. Authentication, role, audience, and ownership preconditions.
4. Page layout regions in top-to-bottom order.
5. Every visible control: label, type, location, enabled/disabled rules.
6. For every control: action, validation, pending state, success result, error result, destination route, Back behavior, and duplicate-action protection.
7. Loading, empty, offline, not-found, forbidden, and retry states.
8. Mobile and desktop behavior and accessibility.
9. Data reads/writes, tables, RPC/API contracts, storage, Realtime subscriptions.
10. RLS and server-side authorization requirements.
11. Privacy, retention, deletion, cache invalidation, and audit rules.
12. Unit, integration, E2E, permission-negative, and acceptance tests.
13. Repository evidence and implementation status.

## 3. Page inventory by system

### A. Core shell and navigation
- Authenticated application shell
- Global header
- Primary navigation: Home, Friends, Messages, Explore, More
- More menu
- Search entry and search results
- Global notifications entry and notification center
- Route not-found and access-denied pages
- Session-expired and reconnect states

### B. Home and social publishing
- Home feed
- Create Post composer
- Text post editor
- Photo/video selection and preview
- Audience/privacy selector
- Post review and publish confirmation state
- Post detail
- Media viewer
- Comments and replies
- Reactions
- Share flow
- Report flow
- Feed empty/loading/error states

### C. Stories
- Story creation entry
- Device media picker handoff
- Story editor
- Story audience selector
- Story preview and publish
- Story viewer
- Story reply/reaction flow (subject to approved privacy rules)
- Story Archive
- Highlights list
- Highlight create/edit/manage
- Expired/unavailable story state

### D. Profile and personal content
- Own Profile
- Other user's Profile
- Profile details/edit
- Profile privacy controls
- My Content — All Posts
- My Content — Photos
- Photo Album list
- Photo Album detail
- Profile Add menu (must not provide Create Post)
- Blocked/unavailable profile state

### E. Friends and relationships
- Friends landing/list
- Friend requests received
- Friend requests sent
- Accept request confirmation/result
- Decline request result
- Cancel sent request
- Remove friend confirmation/result
- Followers/following lists where enabled
- User discovery entry
- Block/unblock confirmation/result
- Restricted/blocked user states

### F. Messages — AI disabled
- Messages inbox
- Direct conversation
- New conversation/user search
- Message composer
- Attachment picker
- Media/document preview
- Message details/status
- Edit message flow (five-minute window)
- Unsend message flow (fifteen-minute window)
- Expiring-message state (seven-day policy)
- Conversation controls
- Group conversation and membership pages
- Group creation/edit/member management
- Message request/block/report states
- Device/session management surfaces relevant to messaging

Explicit exclusion: AI summaries, smart inbox, AI message search, AI notification grouping, and AI message processing remain disabled.

### G. Calling
- Call entry from eligible conversation
- Outgoing voice call
- Incoming voice call
- Active voice call
- Outgoing video call
- Incoming video call
- Active video call
- Group call lobby
- Group active call
- Participant/member controls
- Permission-denied (camera/microphone) states
- Network interruption/reconnect/end states
- Call history
- Call recording disabled by default; no recording UI unless separately approved

### H. Education
- Education landing
- School workspace
- College workspace
- Polytechnic workspace
- University workspace
- Skills learning workspace
- Online Courses workspace
- Institution/course discovery
- Course detail
- Enrollment/application flow where supported
- Learning dashboard within Education (not a general More-menu Dashboard)
- Lesson/content viewer
- Assignments and submissions
- Assessment/quiz
- Results/progress
- Teacher/instructor tools
- Student/learner views
- Institution administration with scoped permissions

### I. NEXTGEN Education AI — separate system
- Education AI landing
- AI learning workspace
- Ask/learning interaction
- Context/source selection
- Answer/result view
- Learning history
- Saved learning items
- Safety, refusal, and uncertainty states
- Usage/availability/error states

Education AI is a dedicated system. Its data boundaries, permissions, retention, and AI provider contracts must be documented separately from Education core and Messages.

### J. Designer
- Designer landing
- New project/template selection
- Editor workspace
- Canvas and object selection
- Text/shape/image controls
- Layer/order controls
- Project save/load
- My Projects
- Export format/quality selection
- Export preparation and download result
- Export failure/retry
- Temporary project expiry notice and cleanup behavior

Owner-approved retention: exported files download directly to the user's device and are not stored in Supabase. Temporary editing project data/assets/records/caches under NEXTGEN control must be permanently deleted no later than 48 hours after last edit/activity if not exported. Do not claim enforcement until verified.

### K. Account and authentication
- Sign in
- Registration
- Eight-digit email OTP verification
- Authenticator/MFA challenge
- Recovery flow
- Account settings
- Profile/account identity settings
- Active sessions/devices
- Sign out confirmation/result
- Account deletion request and completion state

### L. Security and permissions
- Security settings
- MFA setup/verification/recovery
- Session/device list and revoke action
- Privacy settings
- Block list
- Permission-denied states
- Security event/audit visibility for authorized roles only
- Owner security administration

### M. Notifications
- Notification center
- Notification preferences
- Notification detail/deep link
- Mark read/unread
- Clear/dismiss
- Push permission education and settings handoff
- Quiet/private preview behavior
- Unavailable/deleted target state

### N. Administration — role-scoped
- Owner Panel (separate secure surface per approved architecture)
- Super Admin workspace
- Admin workspace
- Moderator scoped moderation workspace
- Role/permission assignment
- Moderation queue
- Report detail and action
- Audit log view for authorized operators
- Admin access-denied states

Role invariants: Owner full access; Super Admin only assigned permissions; Admin narrower assigned scope; Moderator only scoped moderation workspace; ordinary users only their own permitted resources. Admin roles must not access private message content.

## 4. Excluded systems and navigation constraints

- Developer system: excluded from current scope.
- Tools system: excluded from current scope.
- General More menu: must not contain Dashboard or Subscription Management.
- Reels: disabled/deferred.
- Messages AI & Smart Messaging: disabled.
- Create Post: Home only; do not add to Profile Add menu.
- Stories: separate from ordinary Posts/My Content.

## 5. Blueprint delivery sequence

| Sequence | Blueprint | Required output |
|---|---|---|
| 1 | Core Navigation + Home + Publishing + Stories | Document 21 initial contract; expand remaining unresolved page controls |
| 2 | Profile + My Content + Albums | Full page and button contract |
| 3 | Friends + Relationships | Full page and button contract |
| 4 | Messages | Inbox, direct/group messaging, media, edit/unsend/expiry |
| 5 | Calling | Voice/video, individual/group call states |
| 6 | Education | All six education categories and learning workflows |
| 7 | Education AI | Separate system and provider/data boundaries |
| 8 | Designer | Editor, projects, export, 48-hour temporary-data lifecycle |
| 9 | Account + Authentication | Registration, eight-digit OTP, MFA, recovery, sessions |
| 10 | Security + Permissions | Role matrix, RLS, session/privacy controls |
| 11 | Notifications | Event-to-notification and interaction contracts |
| 12 | Administration | Owner, Super Admin, Admin, Moderator surfaces |
| 13 | Search + Discovery | Search entry, results, filters, privacy |
| 14 | Master Integration | Cross-system routes, events, data dependencies, permission boundaries |

## 6. Current status

- [x] Document 21 created: initial shared navigation, Home, Post, Story, and Profile/My Content interaction contract.
- [ ] Expand Document 21: exact route strings, all Home feed action menus, final limits, and API/RLS mapping.
- [ ] Profile blueprint.
- [ ] Friends blueprint.
- [ ] Messages blueprint.
- [ ] Calling blueprint.
- [ ] Education blueprint.
- [ ] Education AI blueprint.
- [ ] Designer blueprint.
- [ ] Account/authentication blueprint.
- [ ] Security/permissions blueprint.
- [ ] Notifications blueprint.
- [ ] Administration blueprint.
- [ ] Search/discovery blueprint.
- [ ] Master Integration Blueprint.
- [ ] Verify every route and control against repository implementation.
- [ ] Attach test evidence and approved mobile/desktop page mockups.

Do not mark a blueprint complete merely because this register lists its pages. Completion requires the full template, owner-approved decisions, repository/API/RLS evidence, and passing acceptance tests.

## 7. Developer handoff rule

A developer should be able to implement a page without inventing its route, controls, destinations, validation, state transitions, permission checks, or error handling. If any required field is missing, mark it OPEN and request a product decision or record a clearly labeled proposal for Owner approval. Never silently turn a proposal into an Owner decision.
