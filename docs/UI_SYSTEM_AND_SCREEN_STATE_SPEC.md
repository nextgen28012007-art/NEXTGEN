# NEXTGEN UI System, Screen Layout and State Specification

**Purpose:** developer-facing layout and screen-state contract for the current User Panel. This is a functional layout specification, not a pixel-perfect Figma file. Existing approved light sky-blue/premium-blue visual direction and readable dark text remain the visual baseline; Owner Panel styling is irrelevant because that panel is deferred.

## 1. Design tokens and shared shell

- Page background: very light sky-blue / near-white surface.
- Primary action: approved darker sky-blue; use one primary action per screen where possible.
- Text: dark, high-contrast body and heading colors; never place low-contrast text on blue surfaces.
- Surfaces: white or near-white cards, subtle neutral borders, consistent radius and spacing.
- Header: dark sky-blue header surface; brand text is NEXTGEN only. Do not add unapproved navigation destinations.
- Focus: visible keyboard focus ring; do not communicate state by color alone.
- Motion: subtle and optional; respect reduced-motion preference. Snow decoration, if present in the approved build, uses small, slow, softly irregular white flakes with no long vertical trails; keep density low and never cover text, controls or focus indicators or reduce contrast.
- Typography: use a consistent type scale for page title, section title, body, helper text and metadata. Do not use oversized headings inside compact cards.
- Icons: pair ambiguous icons with accessible labels or tooltips.

## 2. Responsive behavior

### Small Android/mobile
- One-column content; primary action stays reachable without horizontal scrolling.
- Header and navigation may collapse, but all approved destinations remain reachable.
- Forms use full-width fields; labels remain visible; keyboard must not cover submit/verification controls.
- Cards stack; tables become labeled rows/cards or horizontally scroll only when unavoidable.
- Dialogs fit viewport height and have internal scrolling; destructive confirmation actions remain visible.
- Canvas/editor controls may use a collapsible tool rail, but never remove core editing/export actions.

### Tablet
- Use one- or two-column layout based on content density; maintain touch targets and readable line length.
- Sidebars may collapse; retain route title and back affordance.

### Desktop
- Stable header and primary navigation; content uses a centered max-width region.
- Multi-column workspace layouts allowed where they improve task flow; no critical control should be hidden in hover-only UI.
- Long forms use grouped sections and clear save/cancel actions.

## 3. Shared page anatomy

Every signed-in page follows this order unless the workflow requires a full-screen editor:
1. Global header/navigation.
2. Page title and concise description.
3. Breadcrumb/back action for nested workflows.
4. Primary task content.
5. Contextual secondary actions.
6. Status/help region.
7. Footer/legal/support links where applicable.

Every component must have accessible name, semantic role, keyboard operation, focus order and responsive behavior.

## 4. Screen specifications

### Public Home
- Header: brand, public navigation and sign-in entry.
- Main: product introduction and approved feature entry points.
- No deferred admin or excluded Tools/Developer entry.
- States: normal, network unavailable, public content unavailable.

### Authentication
- Sign-in and Registration are separate tabs/panels on the same account entry surface.
- Keep Forgot Password as a clear secondary link from Sign-in.
- Sign-in fields: email, password, show/hide, submit.
- Registration fields: required identity fields, email, password, confirm password and consent only if policy text is present.
- Email verification: dedicated 8-digit code entry with paste support, resend cooldown and expiry message.
- MFA challenge: separate authenticator code field based on verified provider capability; do not hardcode 8 digits until supported.
- Recovery: email request screen -> provider recovery link/code verification -> new password + confirmation -> success screen -> return to sign-in.
- Never combine signup OTP and TOTP into one control or one code-length rule.
- States: invalid email, weak password, mismatch, duplicate registration, rate limited, expired OTP, invalid OTP, email delivery unavailable, expired recovery link, MFA required, MFA invalid, session expired, provider unavailable, success.
- On verification success, follow the approved post-verification/MFA gate and enter User Panel without requiring a redundant second signup.

### Home feed
- Top: composer entry and separate Stories strip.
- Feed list: author/time/audience, content, actions and comments.
- Composer: text and supported media, audience selector only where backend policy is implemented.
- States: empty feed, loading, loaded, publishing, upload progress, publish failed/retry, no more results.
- Post creation must exist only here.

### Profile
- Header: avatar/cover if supported, display identity, permitted public details and own-profile actions.
- Tabs: My Content, Photos (filtered view), other tabs only where implemented.
- Own profile exposes Edit Personal Details; another user's profile must not expose edit controls.
- Stories remain a separate component/area.
- States: private profile, not found, loading, empty My Content, populated, update conflict.

### Friends
- Tabs/filters: friends, incoming requests, outgoing requests, followers/following, blocked users and discovery only where the route supports them.
- Each list row shows only privacy-permitted fields and context-appropriate actions.
- States: no friends, no requests, searching, no results, blocked relation, action pending, action failed.
- Every relationship mutation updates counts/lists from server-confirmed state.

### Messaging
- Desktop: conversation list + active thread; mobile: list view then thread view with back navigation.
- Thread: recipient identity, ordered messages, date separators, read state where supported, composer and send state.
- Current release: direct text messaging; do not show unverified media/group/voice/video or AI controls as working.
- States: no conversations, loading history, sending, sent, failed/retry, blocked, membership revoked, offline, older history loading.

### Features hub
- Show only currently approved active modules: AI, Business, Education, Design. Community only when its availability decision is active in the target release.
- Exclude Tools, Developer and all Admin/Owner surfaces.
- Each card must state destination and availability accurately; no placeholder card that looks functional.

### NEXTGEN AI
- Desktop sidebar/history + chat region; mobile collapsible history + full-width chat.
- Composer, send, new chat, conversation history and delete-current-conversation.
- Do not advertise unimplemented Writing/Learning/Developer/Business/Image workflows as working features.
- States: empty, sending, response streaming/loading as actually supported, provider unavailable, rate limit, saved history, deleted conversation.

### Business workspace
- Workspace selector and membership context at top.
- Navigation groups: overview, store/service profile, products, customers, orders, team, invoices and reports only where each is implemented.
- Forms open as focused pages or dialogs with clear save/cancel.
- Order status and stock are server-authoritative.
- States: no workspace, membership revoked, empty catalogue, no orders, stock conflict, save failure, permission denied.

### Education
- Hub filters for School, College, Polytechnic, University, Skills and Online Courses.
- Course detail separates overview, curriculum, instructor/provider metadata, enrollment and learner progress only when those data exist.
- Lesson view has content area, progress action and back-to-course navigation.
- Practice test has instructions, questions, answer selection, submit confirmation, result and history.
- Education AI entry describes question generation/practice-test administration only; no tutor/explanation UI.
- Do not display teacher/institution/certificate capabilities as available until their workflows and permissions are implemented.
- States: no courses, no enrollment, course unavailable, progress save failure, attempt submitted, result pending/available.

### Design editor
- Full-screen editor on mobile and workspace on desktop.
- Canvas central; tools for preset, text, heading, shape, colors, selected-element editing, project list, save and export.
- Unsaved-change warning on reset/leave.
- Save state: unsaved, saving, saved, failed; export state: preparing, downloaded, failed/retry.
- Export file goes directly to device; exported deliverable is never stored in Supabase.
- Show temporary project expiry policy in user-understandable terms.

### Account and More destinations
- More lists account, security, privacy, notifications, workspace, activity, data and help destinations only where they exist.
- Do not place Dashboard or Subscription Management in More.
- Account profile: own details and validation.
- Security: password, TOTP and sessions; do not expose secret material.
- Privacy: clearly describe effect of each preference.
- Notifications: own inbox and preferences.
- Workspace: own tasks/notes/items.
- Activity: own activity with sensitive values redacted.
- Data: export and deletion/deactivation requests with clear processing state.
- Payment routes may remain separate approved routes, but are not More menu items.

## 5. Form and control behavior standard

- Labels remain visible; placeholders are examples, not labels.
- Required/optional status is explicit.
- Validate on submit and provide field-level messages; avoid aggressive validation while typing.
- Submit buttons show pending state and cannot be double-submitted.
- Cancel/back does not silently discard edits; warn when there are unsaved changes.
- Password fields support show/hide without exposing values to logs.
- OTP fields support paste and accessible input; auto-submit only if provider flow and UX are verified.
- Destructive actions require confirmation, state the target and consequences, and report server-confirmed outcome.
- Search inputs debounce and provide clear/empty/loading/error states.

## 6. Visual and accessibility acceptance checklist

- [ ] Contrast checked for text, icons, borders, disabled states and focus indicators.
- [ ] Keyboard-only navigation works in logical order.
- [ ] Screen reader announces validation, loading and success/error status.
- [ ] Android narrow viewport has no horizontal overflow or obscured submit action.
- [ ] Tablet and desktop layouts preserve hierarchy and action visibility.
- [ ] Reduced-motion preference respected; decorative snow does not obstruct UI.
- [ ] Empty, loading, error, retry and success states are implemented for every data-backed page.
- [ ] Buttons have one clear action and truthful labels.
- [ ] No deferred/excluded destination appears in navigation, search or mobile menu.
- [ ] Screenshots and automated viewport evidence attached to release checklist.
