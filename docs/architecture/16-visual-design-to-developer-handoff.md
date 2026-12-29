# 16 — Visual Design-to-Developer Handoff Standard

**Status:** Binding documentation standard for design handoff. It defines what a developer must receive for every screen; it does not claim that visual mockup images have already been produced or that UI has been implemented.  
**Applies to:** Every approved NEXTGEN page in documents 02, 03, 09, 13 and the relevant module blueprints.

## 1. Non-negotiable handoff rule

A developer must not be asked to implement a page from a page title, a short feature list, or a mood-board alone. Every approved screen must have a matching, uniquely identified design specification and a separate visual reference/mockup. The page ID, mockup filename/reference, route record, interaction specification and acceptance tests must use the same stable identifier.

A mockup is a visual target, not implementation proof. If a screen mockup is pending, label it **NOT YET DESIGNED**. Do not invent a screen or silently substitute a generic dashboard.

## 2. Required design packet for every screen

Create one packet per page ID. Each packet must contain:

1. **Identity:** page ID, exact page title, module owner, design version, status and last review date.
2. **Purpose:** what user goal this screen serves and what is explicitly out of scope.
3. **Entry/exit:** canonical route after runtime mapping, allowed entry points, parameters, back destination and next destinations.
4. **Frame:** target viewport(s), safe areas, responsive breakpoint behavior and orientation assumptions.
5. **Layout map:** header, navigation, content regions, sidebars, bottom bars, dialogs and overlays in top-to-bottom/left-to-right order.
6. **Component inventory:** each visible component's stable name, type, placement, size behavior, text, icon/asset reference and shared component/token mapping.
7. **Content rules:** labels, helper text, empty copy, truncation, pagination, sorting, date/time and localization behavior.
8. **Interaction contract:** click/tap, keyboard, long-press, drag/drop, selection, confirmation, cancel, disabled and loading behavior; include the result of every primary action.
9. **State variants:** initial/loading, populated, empty, validation error, server error, offline/retry, permission denied, expired/deleted and success states as applicable.
10. **Data contract:** fields displayed/edited, source entity, API/RPC/event mapping, validation, optimistic update behavior and server-authoritative fields.
11. **Authorization/privacy:** who can see/use each control, audience rules, sensitive data masking and server-side reauthorization.
12. **Accessibility:** semantic labels, focus order, keyboard behavior, contrast, text scaling, reduced motion, RTL and screen-reader announcements.
13. **Responsive variants:** separate annotated mobile, tablet and desktop layouts wherever the layout materially changes.
14. **Acceptance checks:** observable Given/When/Then cases, including negative permission cases and failure recovery.
15. **Dependencies:** required shared components, assets, APIs, permissions, migrations (if approved separately) and third-party services.

## 3. Visual reference and annotation standard

Each page must have its own visual mockup; do not combine unrelated pages into a collage. Use the page ID in the file/reference name, for example `SOC-HOME-mobile-v1`, `M00-desktop-v1`, `E09-mobile-v1`, `D04-desktop-v1`. These are naming examples, not claims that those files exist.

Every mockup packet must show:
- the complete visible viewport and navigation context;
- real hierarchy of header, page title, content, actions and footer/navigation;
- exact visible labels and representative content;
- numbered callouts that map to the component inventory;
- spacing/alignment/size notes for non-obvious elements;
- interaction notes for controls that cannot be inferred from a static image;
- the relevant state name and viewport size.

If one screen has materially different owner/visitor, member/non-member, or permission states, provide separate references. Do not imply hidden controls are merely visually absent: specify the authorization rule.

## 4. Global NEXTGEN visual rules

- Signed-in user surfaces use the approved premium very-light sky-blue theme with dark, readable text and strong contrast.
- Header uses the approved dark sky-blue treatment and approved NEXTGEN wordmark/logo asset.
- Owner Panel is pure white with the approved dark sky-blue header accent.
- Use shared design tokens for color, type, spacing, radius, elevation, borders, focus and motion.
- Use original/licensed assets only. If the approved official logo is unavailable, use a text-only NEXTGEN wordmark placeholder and mark the asset dependency.
- Do not copy another product's trade dress.
- Keep visual density and navigation consistent across modules; specialized workspace layouts must still use shared tokens.
- Do not add Dashboard or Subscription Management to the general More Menu; do not restore Developer or Tools to product scope.

## 5. Required screen inventory and traceability

The visual register must cover, at minimum, every page listed in document 13:
- Social: Home, Feed, owner Profile, visitor Profile, About, Edit Profile, My Content, Create Post, Post Detail, Photos, Create Album, Album Detail, Create Story, Story Viewer, Story Archive/Highlights, Friends, Friend Requests, Find People, Followers/Following, Blocked Accounts and Media Viewer.
- Messages: M00–M11, each separate.
- Notifications: N01–N05, each separate.
- Education: E00–E09, each separate. E09 subpages only after exact approved titles are verified from the Education blueprint.
- Designer: D00–D10, each separate.
- Account & Settings: S00–S13, S09.5 and S09.6, after exact route/title reconciliation.
- Administration: Owner, Super Admin, Admin and Moderator workspaces, each separate and permission-scoped.

For each row, track: **Not started / Draft / Owner review / Approved / Superseded**. A page is not design-complete until its packet and required visual references are approved.

## 6. Developer implementation mapping

For each page packet, developers must add a traceability row:

| Design field | Developer mapping |
|---|---|
| Page ID | Runtime route and route owner |
| Layout region | Component tree / shared component |
| Design token | CSS variable or token key |
| Component callout | Component name and source path |
| Visible data | Table/view/function/API source |
| User action | Handler/API/RPC and result state |
| Permission rule | Server authorization/RLS test |
| Realtime update | Event name/schema or “not applicable” |
| Error/empty state | UI state and test case |
| Asset | Approved asset path/license/source |
| Acceptance check | Automated test name or documented manual check |

Do not hardcode production routes, database table names, API paths or provider choices from illustrative architecture labels. Discover and map existing runtime objects first.

## 7. Design review and change control

1. Designer/architect prepares the packet and visual reference.
2. Product Owner reviews product behavior and scope.
3. Owner approves material scope, brand or interaction changes.
4. Developer confirms technical feasibility and records the existing-to-target mapping.
5. Implementation starts only after dependencies and acceptance checks are clear.
6. Any design change updates the version and affected route/component/test mappings.
7. A developer must not “improve” or relocate an entry point in a way that conflicts with an Owner-approved journey.

## 8. Screen-level Definition of Ready

A screen is Ready for Development only if:
- its exact page ID and title are confirmed;
- entry/exit routes and access rules are mapped or explicitly marked as a discovery dependency;
- its separate visual reference exists and is reviewed;
- component/layout and interaction behavior are unambiguous;
- required data/API dependencies and error states are mapped;
- responsive and accessibility behavior is specified;
- acceptance checks are testable;
- unresolved decisions are listed rather than guessed.

If any condition is missing, label the screen **BLOCKED — DESIGN/HANDOFF INCOMPLETE**, not Ready.

## 9. Overall visual handoff completion

The overall visual handoff is complete only when every approved screen in the register has an approved packet and its required separate visual references, and the traceability matrix has no unexplained gaps. This is a deliverable separate from code implementation, QA acceptance and production deployment.
