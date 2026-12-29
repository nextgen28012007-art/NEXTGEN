# 12 — Developer Tasks, Testing & Release Acceptance

## 1. Developer start conditions

Before coding, developers must:
1. Inspect the current repository, routes, components, Supabase schema, RLS, functions, storage buckets, workflows and deployed-state evidence available to the team.
2. Produce an existing-to-target mapping; label each item Existing, Partial, Missing, Conflicting or Pending Verification.
3. Identify dependencies and migration risks.
4. Create a task plan with acceptance criteria and rollback.
5. Obtain Owner approval for scope changes, Main merge, live Supabase changes and deployment.

Architecture documentation is not proof of implementation.

## 2. Recommended implementation phases

**Phase 0 — Discovery & foundation:** route/schema inventory, design tokens, identity, access-control contracts, API conventions, monitoring, migration/rollback plan.

**Phase 1 — Social foundation:** Profile, Home/Feed, Posts, Photos/Albums, Stories, Connections and privacy enforcement.

**Phase 2 — Communication:** Messages, device sync, E2EE, groups/channels, media, one-to-one and group calling, notifications. Respect DEC-01–DEC-10.

**Phase 3 — Education & Designer:** E00–E09, Education AI, D00–D10, project storage and 48-hour temporary cleanup.

**Phase 4 — Platform completion:** Search, localization, Settings, Admin/Owner workflows, monitoring, backup/recovery and accessibility.

**Phase 5 — Verification & release:** regression, security, performance, recovery, acceptance review and controlled rollout.

Phases may be adjusted only through a documented dependency review; no scope may be silently removed.

## 3. Required test suites

- Unit and domain-rule tests.
- API contract and schema validation tests.
- RLS and storage authorization tests.
- End-to-end user journeys.
- Cross-module integration tests.
- Security/IDOR/privilege escalation tests.
- Message expiry, edit/unsend, device revoke and E2EE tests.
- Call admission, encrypted media and reconnect tests.
- Media upload limits and malicious-file rejection tests.
- Notification duplication/privacy/deep-link tests.
- Localization, RTL and accessibility tests.
- Performance/load/soak tests.
- Backup restore and deletion reconciliation tests.
- Regression tests for all previously working flows.

## 4. Release gates

A release is not accepted if any critical security/privacy issue is open, Owner-approved decisions are violated, data deletion is unverified, migrations lack rollback, essential journeys fail, or monitoring/incident response is absent.

Each task must provide:
- Requirement ID and source decision.
- Changed files and migration references.
- Test evidence and results.
- Security/privacy impact.
- Data migration and rollback plan.
- Known limitations.
- Deployment/verification evidence, if deployment is separately authorized.

## 5. Status reporting

Use only:
- **Specified** — architecture written.
- **Implemented** — code exists and is linked to evidence.
- **Tested** — named tests passed with evidence.
- **Live verified** — deployed behavior verified in the actual environment.
- **Blocked** — dependency or approval prevents progress.

Never report a specification as implemented or a repository migration as applied to live Supabase.

## 6. Change-control boundary

No Main merge, production deployment, live Supabase change, security setting change or data migration is authorized by this handoff. Obtain explicit Owner approval for each relevant action. Preserve existing working behavior and inspect complete build/test logs before any code change.
