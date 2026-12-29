# NEXTGEN Developer Start Here — Document Index & Build Instructions

**Document number:** 00  
**Priority:** Read this first, before opening any Blueprint or writing code.  
**Applies to:** The currently approved ordinary NEXTGEN User Panel and active product scope only.  
**Purpose:** Explain what each architecture document contains, which document governs each implementation task, and the required order of work.

> **Developer rule:** This is the entry point and reading guide. It does not replace the detailed specifications linked below. Read the relevant source document before implementing a page, control, workflow, API integration or data change.

## 1. Read in this order

| Order | Document | What it contains | When the developer uses it |
|---:|---|---|---|
| 00 | **Developer Start Here** (this document) | Reading order, document map, implementation method, scope boundaries and handoff rules | Before all work; return here when unsure where a requirement is documented |
| 01 | [Authoritative Architecture](ARCHITECTURE.md) | Product scope, system layers, trust boundaries, source of truth, security principles and global navigation | Before selecting a system boundary or making cross-module decisions |
| 02 | [Architecture Decision Records](ARCHITECTURE_DECISIONS.md) | Explicit Owner decisions and non-negotiable product constraints | Before changing a feature, scope, navigation or data rule |
| 03 | [Architecture Finalization & Traceability](ARCHITECTURE_FINALIZATION_AND_TRACEABILITY.md) | Reconciled routes, ownership, API interaction conventions, lifecycle rules, unresolved Owner decisions and traceability | To resolve cross-document questions and trace a feature across specifications |
| 04 | [Developer Handoff Specification](DEVELOPER_HANDOFF_SPEC.md) | Global shell, route responsibilities, authentication, module workflows, API/security expectations, implementation order and acceptance gates | Before planning a development task or implementing a complete module journey |
| 05 | [Page-by-Page Blueprint](PAGE_BY_PAGE_BLUEPRINT.md) | Page/route inventory, each page's purpose, scope, placement and acceptance criteria | Before creating or changing a page or route |
| 06 | [Button-by-Button Navigation Map](BUTTON_NAVIGATION_MAP.md) | Every specified control, its action, destination, navigation boundary and expected result | Before creating or wiring any button, link, menu item or page control |
| 07 | [Workflow, State & Interaction Catalogue](WORKFLOW_INTERACTION_CATALOGUE.md) | End-to-end journeys, state transitions, loading/empty/success/error behavior and interaction rules | Before connecting multiple screens or implementing a multi-step workflow |
| 08 | [UI System & Screen-State Specification](UI_SYSTEM_AND_SCREEN_STATE_SPEC.md) | Design tokens, responsive layout, screen anatomy, form behavior, accessibility and visual states | While implementing the interface and its responsive/accessibility behavior |
| 09 | [Supabase API Contract](../backend/API_CONTRACT.md) | Auth, Data API, RLS-facing access, RPCs, Edge Functions, payment states and error contract | Before connecting a page or workflow to backend data or actions |
| 10 | [Data Lifecycle & Operations Contract](DATA_LIFECYCLE_AND_OPERATIONS.md) | Data ownership, retention, expiry, audit events, export/deletion, payment lifecycle, backup and restore expectations | Before creating, storing, exporting, retaining or deleting data |
| 11 | [Architecture Completion Specification](ARCHITECTURE_COMPLETION_SPEC.md) | Trust boundaries, consistency/concurrency, authorization, failure recovery, observability, secrets, migrations, storage, privacy, accessibility and release/rollback design | For cross-cutting or infrastructure-dependent design requirements; it is not permission to change live infrastructure |
| 12 | [Database/API/Security Verification](DATABASE_API_SECURITY_VERIFICATION.md) | Recorded verification snapshot and known security/configuration limitations | To understand what has evidence and what remains unverified; never treat an old snapshot as current live proof |
| 13 | [Final Integration Matrix](FINAL_INTEGRATION_MATRIX.md) | Design deliverables, unresolved decisions, implementation/verification status and release blockers | At task planning and sign-off to distinguish specified, implemented, tested and released work |
| 14 | [Architecture Document Consistency Audit](ARCHITECTURE_DOCUMENT_CONSISTENCY_AUDIT.md) | Cross-document findings, corrected contradictions, stale-document warnings and remaining decision gates | Read before starting a broad module rollout or when documents appear inconsistent |

## 2. Supporting and historical references

The following files are useful only for their stated limited purpose; they are not competing active blueprints:

- [Project Structure](PROJECT_STRUCTURE.md): repository path and legacy-folder map; it does not approve excluded modules.
- [Security Hardening](SECURITY_HARDENING.md): dated security findings/history; verify current live settings separately.
- [Browser E2E Guide](BROWSER_E2E.md): test setup and coverage limits; historical test runs are not current certification.
- [Security Hardening](SECURITY_HARDENING.md): dated security findings/history; verify current live settings independently.
- [Business Backend Status](BUSINESS_BACKEND_STATUS.md) and [Business Test Report](BUSINESS_TEST_REPORT.md): dated Business evidence snapshots, not current certification.
- [Social Backend Rollout](social-backend-rollout.md) and [Friends/Social Graph Rollout](friends-social-graph-rollout.md): branch-specific migration/rollout notes; verify live migration history before action.
- [Third Firewall](THIRD_FIREWALL.md): dated database privilege migration note; verify whether it was applied.
- [Full Project Audit](FULL_PROJECT_AUDIT_2026-12-19.md): superseded historical audit, not a current build plan.
- [Hosting Discovery Guide](HOSTING_DISCOVERY_GUIDE.md) and [database README](../database/README.md): superseded Laravel/MySQL guidance; do not use for the active Supabase backend.
- [Supabase Setup](SUPABASE_SETUP.md): provider setup/reference instructions; never treat a historical configuration snapshot as live proof.
- [Implementation Status](IMPLEMENTATION_STATUS.md): dated implementation history and status evidence; later ADRs and the current integration matrix override older entries.
- [NEXTGEN AI Spec](NEXTGEN_AI_SPEC.md): legacy draft; not authoritative for active module scope or Education AI.
- [Platform Architecture](PLATFORM_ARCHITECTURE.md): superseded legacy proposal; do not use its old theme, modules, route plan, Laravel references or admin-role material.
- [Backend README](../backend/README.md): backend entry point; follow the current Supabase-native API contract, not legacy MySQL/Laravel notes.

## 3. Which document answers which question?

- **Where does this feature belong?** Start with 01–03, then confirm the page in 05.
- **What page comes before or after it?** Use 05 for route/page placement and 07 for the actual user journey.
- **Which buttons appear and what happens after a click?** Use 06; cross-check the state transition in 07.
- **What should the screen look like on mobile and desktop?** Use 08.
- **How does the page read or write data?** Use 09, then confirm ownership and retention in 10.
- **What security, reliability or accessibility rules apply?** Use 01, 08, 09 and 11 as relevant.
- **Is the feature actually complete?** Check evidence in 12 and status/blockers in 13. A written blueprint is not proof of implementation.

## 4. Required implementation sequence

For each feature or development task, follow this sequence:

1. **Identify scope:** Check 01–03. Confirm that the feature is approved and not excluded or deferred.
2. **Locate its page:** Find the exact page/route and responsibility in 05. Do not invent a second page or duplicate entry.
3. **Map its controls:** Read the relevant section of 06. Every visible control must have one defined outcome; do not leave decorative or dead buttons.
4. **Understand the complete journey:** Read 07 for entry conditions, transitions, loading, empty, validation, success, failure, retry and cancellation behavior.
5. **Apply the UI contract:** Use 08 for layout, responsive behavior, visual consistency, keyboard and screen-reader behavior.
6. **Connect data safely:** Use 09 for the supported Auth/Data API/RPC/Edge Function contract. Follow RLS and server-side authorization; never trust browser-supplied identity or role.
7. **Apply lifecycle rules:** Use 10 for ownership, retention, expiry, export, deletion and audit requirements.
8. **Check cross-cutting constraints:** Consult 11 where consistency, concurrency, recovery, secrets, storage, observability or release architecture is relevant.
9. **Compare before changing:** Inspect the existing implementation and current project state. Identify differences between the specification and existing behavior before editing. Do not assume that a documented target route or feature already exists.
10. **Record evidence:** Distinguish clearly between specified, implemented, tested and released. Use 12–13 to identify known gaps; do not claim a test, security check or production change that was not actually performed.

## 5. Rules for resolving conflicts

1. The latest explicit Owner instruction is authoritative.
2. Accepted decisions in [Architecture Decision Records](ARCHITECTURE_DECISIONS.md) are the next source of truth.
3. The [Architecture Finalization & Traceability](ARCHITECTURE_FINALIZATION_AND_TRACEABILITY.md) record reconciles cross-document behavior.
4. The relevant detailed page, button, workflow, UI, API or lifecycle specification governs its own subject.
5. Older notes, legacy files, previews and existing code do not override an approved decision.

If two current specifications still conflict, **do not guess and do not silently implement one version**. Record the exact conflict, affected document/section and proposed resolution for Owner clarification. Update the canonical documentation after a decision so that only one active instruction remains.

## 6. Mandatory product boundaries

- Build only the ordinary **User Panel** and the currently approved active product scope.
- **Admin Panel, Owner Panel, Super Admin, Admin and Moderator** UI, routes, menus, permissions and features are deferred and must not be added to the User Panel.
- **Tools** and **Developer** systems are excluded from the active product scope. Do not reintroduce them from legacy folders or old documents.
- Keep **Designer** and **Education** in scope. Education AI is for question generation and practice-test/exam administration; it is not a tutor or lesson-answer explainer.
- AI & Smart Messaging remains disabled for this release. Calling belongs inside eligible NEXTGEN Messages/Personal Chat flows, not as a standalone global module; group calling remains deferred.
- Home is the only feed-post creation entry point. Stories are a separate Home-created surface. Profile displays the author's content according to the approved profile rules.
- Dashboard and Subscription Management must not appear in the general More menu.
- Supabase PostgreSQL is the durable source of truth. Browser localStorage is only for transient UI state, never the durable account/module record.
- Designer temporary project data/assets must follow the approved 48-hour inactivity expiry rule when temporarily stored; exported deliverables download directly to the user's device.
- After unblocking another user, the same blocker must wait 16 hours before blocking that same target again; enforce this directionally in the database/backend.
- A payment TxID or user-submitted receipt is not settlement proof. Do not activate a paid subscription without the approved verified/manual-review process.
- Do not invent unresolved provider capabilities, retention periods, Owner decisions, routes or permissions. Mark them as blockers for clarification.

## 7. Non-negotiable developer instructions

- Implement the approved specifications; do not independently redesign product scope or navigation.
- Do not create a route, menu item, button, role, module or workflow merely because a legacy file exists.
- Do not expose secrets, service-role credentials or privileged operations in browser code.
- Enforce authorization and ownership server-side and through database policies; hiding a control is not access control.
- Every action must handle success, validation, permission denial, network failure, retry and duplicate submission as applicable.
- Preserve working behavior outside the approved task. Make the smallest change that satisfies the specification.
- Never report a feature as complete based only on a mock, static page, syntax check or unverified assumption.
- Do not merge, deploy, alter production settings or change live data unless the Owner separately authorizes that action.

## 8. Definition of a developer-ready task

A task is ready to implement only when the developer can identify:

- Approved feature and scope;
- Owning module and canonical route;
- Entry point and navigation destination;
- Visible controls and each control's action;
- Required states and error/retry behavior;
- Data owner, API operation and authorization boundary;
- Retention/export/deletion behavior, if data is involved;
- Acceptance evidence required to call the task complete.

If any required item is absent or contradictory, raise the specific gap before implementation rather than filling it with an assumption.

---

**Quick rule:** 05 tells you *which page to build*; 06 tells you *what each control does*; 07 tells you *how the complete journey behaves*; 08 tells you *how it should present and respond*; 09–11 tell you *how it must handle data, security and operations*. This document (00) tells you where to start and how to use the whole specification set.
