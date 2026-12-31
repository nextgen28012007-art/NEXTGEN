# NEXTGEN Button-by-Button Navigation and Action Map

**Source baseline:** current main HTML and JavaScript reviewed 2026-12-29.  
**Rule:** a control with no working handler must be disabled or labelled as preview/in progress. Do not invent a successful action. Dynamic cards/actions are created by JavaScript and require runtime E2E verification.

## 1. Global navigation

| Visible control | Destination / action | Rule |
|---|---|---|
| NEXTGEN logo | Home (/) | Always returns to Home. |
| Home | / | Main feed and post composer. |
| Profile | /profile/ | Own profile and My Content. |
| Friends | /friends/ | Friend graph and lists. |
| Friend Requests | /friends/#requests | Opens incoming/outgoing request section. |
| Features | /features/ | AI, Business, Education and Design; Community only if its separate rollout decision permits. Never Tools or Developer. |
| Messaging | /messaging/ | Direct text conversations; no AI messaging. |
| More | /more/ | Secondary account/support/security/notification destinations only; no Dashboard or Subscription Management. |
| Notifications | /account/notifications.html | Same account-scoped inbox as User Panel. |
| My Account | account menu or /more/#switch-account | Must not expose Admin/Owner navigation. |
| Account menu → My Profile | /profile/ | Own profile. |
| Account menu → Switch Account | /more/#switch-account | Current main displays an inactive preview; do not pretend it changes sessions. |
| Account menu → Account Settings | /more/#settings | Target anchor must resolve to a real settings page/section. |

## 2. Home (/)

| Control / element | Expected action | Current implementation note |
|---|---|---|
| accountMenuButton | Toggle account menu and update aria-expanded | Verify outside-click/Escape behavior. |
| My Profile link | Navigate to /profile/ | Profile route. |
| Switch Account | Open supported account switch flow | Current More page says this is not active yet. |
| Account Settings | Open ordinary settings | Ensure target anchor exists. |
| postText | Accept post text up to UI limit | Disabled until authenticated. |
| postAudience | Select public/friends/only_me | Must match server RLS visibility rules. |
| postPhoto | Select supported image (current markup: JPEG/PNG/WebP, max 1 MB) | Disabled until authenticated; preview and cleanup object URL. |
| Post submit | Validate and create feed post | Only Home is a post-creation entry point. Disable while sending; show errors. |
| loadMorePosts | Load next feed page | Hidden when no more results; prevent duplicate requests. |
| Feed reaction/comment controls | Update the selected post or comment | Dynamic controls; test duplicate clicks, ownership and block/privacy rules. |
| Story creation (target) | Create a Story from Home | Stories remain separate from My Content feed. |

## 3. Profile (/profile/)

| Control | Expected action |
|---|---|
| profileInterests | Edit Interests & Lifestyle (maximum 1,000 chars). |
| profileBackground | Edit Personal Background (maximum 1,000 chars). |
| profileBio | Edit Bio (maximum 280 chars). |
| profileLanguage | Select Bengali or English. |
| saveProfile | Persist the signed-in user's own profile fields; show success/error. |
| Personal Details link | /profile/personal-details.html |
| Open Friends & Social | /friends/ |
| Followers / Following | /friends/#followers and /friends/#following |
| My Content / Photos (target) | Filter the author's published posts; do not create posts here. |

## 4. Friends (/friends/)

| Control | Expected action |
|---|---|
| refreshSocial | Reload counts, requests and active list. |
| data-social-tab=Requests | Show friend requests. |
| data-social-tab=Friends | Show accepted friends. |
| data-social-tab=Followers | Show followers. |
| data-social-tab=Following | Show following. |
| data-social-tab=Blocked | Show blocked users. |
| socialSearch | Search users with bounded input and debounce. |
| loadMoreSocial | Append next page; stop when listHasMore is false. |
| Dynamic Accept | Accept the selected incoming request. |
| Dynamic Reject | Reject the selected incoming request. |
| Dynamic Cancel | Cancel the signed-in user's pending outgoing request. |
| Dynamic Unfriend | Remove accepted friendship after confirmation. |
| Dynamic Follow / Unfollow | Add/remove follow edge. |
| Dynamic Block / Unblock | Apply/remove block; after unblocking, the same blocker cannot re-block the same target until 16 hours have elapsed. Enforce the directional cooldown in the database/backend, not only in UI. |
| Sign-in link | /account/auth.html when signed out. |

All dynamic person-card actions must be tested with two or more accounts. The browser must never decide authorization by hiding a button alone.

## 5. Messaging (/messaging/)

| Control | Expected action |
|---|---|
| user-search | Search eligible NEXTGEN users (2–40 characters). |
| Search result / start conversation | Create or open the authorized direct conversation. |
| refresh-conversations | Reload conversation list. |
| conversation-list item | Open that conversation after membership revalidation. |
| load-older-messages | Fetch older messages without duplicating the current page. |
| message-input | Compose a text message within server/UI limits. |
| send-button / send-form | Send the message once; prevent duplicate submit; clear input only after success. |
| Realtime message update | Update active thread and inbox unread state; deduplicate events. |
| AI & Smart Messaging | No action in current release; must not be added as a control. |
| Group/voice/video/media controls | Not assumed active in current main release; do not display as working without separately approved and tested implementation. |

## 6. NEXTGEN AI (/ai/chat.html)

| Control | Expected action |
|---|---|
| newChat | Create a new cloud conversation and show empty composer. |
| suggestion[data-prompt] | Populate composer with the selected prompt; user still submits. |
| message composer | Accept text within enforced character/UTF-8 limits. |
| Send | Save user message, invoke authenticated Edge Function, persist/render assistant response. |
| clearChat | Delete the currently selected cloud conversation after confirmation. |
| menuToggle | Open/close responsive chat sidebar. |
| Recent chat item | Load the selected conversation owned by the signed-in user. |
| Account | Open ordinary account landing page at `/account/`; do not label it Dashboard in navigation. |
| AI Writing/Learning/Developer/Business/Image preview links | Do not claim a completed separate workflow until dedicated route/API is implemented. |

## 7. Business (/business/)

The navigation is generated into businessNav by business.js. The page sections must map to:

| Business action | Expected operation |
|---|---|
| Workspace selector | Load only workspaces the signed-in user may access. |
| Create workspace | Call guarded create-workspace RPC; validate name/slug. |
| Store profile save | Save only in the active authorized workspace. |
| Product create/edit/delete | Enforce workspace membership and stock constraints. |
| Customer create/edit/delete | Enforce active workspace scope. |
| Create order | Use atomic stock-locking order RPC; never write order/order-item tables directly from the browser. |
| Change order status | Use guarded status RPC and allowed state transitions. |
| Cancel unshipped order | Restore stock atomically and audit; reject cancellation after shipment. |
| Team invite/change/revoke | Use membership RPC; verify second-account access and revocation. |
| Invoice print | Render from authorized order snapshot; printing is not a payment settlement. |
| Reports | Aggregate only active workspace records. |

Exact labels and generated action IDs must be added to this map as the dynamic Business renderer is tested. Do not infer that every section is complete from the presence of a navigation item.

## 8. Education (/education/)

| Control | Expected action |
|---|---|
| Explore Courses | Scroll to #catalog. |
| My Learning | Scroll to #my-learning. |
| courseSearch | Filter course catalogue by subject/title. |
| levelFilters | Filter by All, School, College, Diploma, University or Skills. |
| Course card | Open course detail/lesson list; show an honest sample-content label where appropriate. |
| Enroll | Persist signed-in enrollment; prevent duplicate active enrollment. |
| Lesson complete | Persist progress for the signed-in learner. |
| Practice quiz answer/submit | Score the attempt and persist result; do not present sample quiz as an accredited exam. |
| Official YouTube Channel | Open only https://www.youtube.com/@NEXTGENOfficial-cls in a new safe tab. |
| Official video card | Open a verified video ID from the official channel catalogue only. |
| NEXTGEN Education AI | Generate questions or support practice-test/exam administration only; no tutoring or lesson/answer explanations. |

The 14 dedicated Education routes described in PAGE_BY_PAGE_BLUEPRINT remain staged until merged and verified. Their future buttons need a separate exact runtime map before release.

## 9. Design (/design/)

| Control | Expected action |
|---|---|
| preset | Resize canvas to selected preset/custom dimensions. |
| newDesign | Start a clean unsaved canvas. |
| saveDesign | Save/update project to the signed-in user's cloud record. |
| addHeading / addText / addShape | Add selectable canvas elements. |
| bgColor / fgColor | Change canvas background and selected element color. |
| fontSize | Change selected text size and update output label. |
| elementText + applyText | Apply edited text to selected text element. |
| deleteElement | Delete selected element only. |
| projectList item | Open selected saved project. |
| exportPng / exportJpg | Download generated file directly to device. |
| exportPdf | Open browser print/save-PDF dialog. |
| resetCanvas | Reset current canvas after confirmation if unsaved changes exist. |

Temporary saved project/assets must be purged within 48 hours after last activity if not exported. Exported files must not be uploaded to Supabase.

## 10. Ordinary User Panel

| Page | Control | Expected action |
|---|---|---|
| Auth | register-tab / login-tab | Switch form panel. |
| Auth | register-form | Validate and create normal member account; trigger configured verification. |
| Auth | login-form | Sign in; handle verification/MFA challenge. |
| Auth | forgot-link / forgot-form | Request recovery without account enumeration. |
| Auth | verify-otp-form / resend-otp | Verify/resend 8-digit email OTP with expiry and rate limits. |
| Auth | recovery-otp-form | Verify recovery code before password reset. |
| Auth | new-password-form | Update password after valid recovery. |
| Auth | mfa-form | Complete enrolled TOTP challenge. |
| Profile | profile-form | Save permitted own profile fields; system-assigned username is display-only and cannot be edited. |
| Security | password-form | Update password after validation. |
| Security | start-mfa / verify-mfa | Enroll and verify TOTP. |
| Security | remove-mfa | Remove the verified factor after required confirmation. |
| Security | global-signout | Revoke other sessions. |
| Privacy | privacy-form | Save opt-in/out preferences; defaults remain opt-out. |
| Notifications | notification-form | Save preferences. |
| Notifications | refresh-notifications | Refresh own inbox. |
| Notifications | mark-all-read | Mark only the signed-in user's notifications as read. |
| Data & Account | export-data | Download JSON export directly to device. |
| Data & Account | submit-request | Submit own deactivation/deletion request. |
| Data & Account | request list actions | Cancel only eligible own pending request; show state. |
| Shared User Panel | top-sign-out | Sign out through Supabase Auth and return to public Home/auth state. |
| Workspace | taskForm / noteForm | Create own task/note. |
| Workspace | edit/delete item actions | Update/delete only own workspace item. |
| Help | email support link | Open the user's mail app with a prefilled subject; no false ticket-created notice. |

## 11. Payments

| Page | Control | Expected action |
|---|---|---|
| /payments/ | plan card / continue | Select active plan and term using DB price; continue to checkout. |
| /payments/checkout.html | bKashLink | Select bKash and continue to instructions. |
| /payments/checkout.html | nagadLink | Select Nagad and continue to instructions. |
| /payments/checkout.html | rocketLink | Select Rocket and continue to instructions. |
| /payments/instructions.html | Copy receiver number | Copy the configured receiver value and show feedback. |
| /payments/instructions.html | TrxID field | Accept bounded transaction reference. |
| /payments/instructions.html | Submit request | Call authenticated price-guarded RPC; prevent duplicate references and apply rate guard. |
| Payment history item | View status | Display pending/reviewed/approved/rejected; never let the browser approve a request. |

## 12. Legacy and excluded routes

- /tools/ and /developer/ are legacy/out of approved active scope; do not link from Features, global search or More.
- No /admin/ route, Admin Panel entry, Owner Panel entry or admin control belongs in the current User Panel. Admin architecture remains deferred until the Owner explicitly resumes it.
- Dashboard and Subscription Management must not be linked from More, including mobile variants, search shortcuts and secondary cards.
- Existing Admin-specific files are removed on the deferred-Admin branch; shared Supabase configuration is retained only for ordinary page bootstrapping until its imports are safely migrated.

## 13. Test rule

Every row above must have at least one automated happy-path test and relevant negative-path tests. For database-backed actions include: signed-out denial, own-record success, second-user denial, duplicate-submit handling, malformed-input rejection and RLS/RPC enforcement. Controls generated dynamically must be verified from a real browser run, not just source inspection.
