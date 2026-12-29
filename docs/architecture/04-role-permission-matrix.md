# 04 — Role & Permission Matrix

## 1. Permission model

Use `role + resource + action + scope + conditions`. Every request is authenticated and authorized server-side. UI visibility is not an authorization boundary. Deny by default when role, resource ownership, relationship, membership or scope is uncertain.

## 2. Global role definitions

| Role | Scope |
|---|---|
| Owner | Platform governance and highest-level approved controls |
| Super Admin | Only permissions explicitly delegated by Owner |
| Admin | Narrow assigned operational responsibilities |
| Moderator | Assigned moderation/business workspace only |
| Normal User | Own account, own content and resources shared with them |

Owner/Admin panels are separate protected surfaces, not part of ordinary User Panel. Moderator cannot browse unrelated modules or platform-wide private data.

## 3. Resource-level baseline

| Resource/action | Owner | Super Admin | Admin | Moderator | User |
|---|---|---|---|---|---|
| Own profile/content | All | Own only unless delegated | Own only unless delegated | Own only | Own |
| Other user's private profile fields | No default access | No default access | No default access | No default access | No |
| Public content | Governance only | Delegated operations | Delegated operations | Assigned review only | Read if allowed |
| Private Messages | No default content access | No default content access | No default content access | No default content access | Conversation participants only |
| Reports | Governance | Delegated queue | Assigned queue | Assigned queue | Create own report |
| Roles/permissions | Full governance | Delegated grants only | No grant escalation | None | None |
| Platform configuration | Governance | Explicit delegated scope | Limited assigned scope | None | None |
| Device/session revocation | Own and governance controls | Delegated account support only | Assigned support scope | None | Own sessions |

This table is a baseline. Each module must publish a more specific permission matrix before implementation.

## 4. Mandatory authorization rules

- Resource ownership does not automatically grant access to unrelated linked resources.
- Block denies direct interactions and overrides audience grants.
- Group actions require current membership and role checks.
- Removing a group member requires Group Owner/Admin permission.
- Moderator access to a reported item must be limited to the submitted report scope and approved evidence; do not create a hidden archive of private messages.
- E2EE content is not readable by server-side moderation.
- Education records and Designer projects have independent access policies.
- Administrative actions require actor, scope, reason where appropriate, timestamp and result in content-free audit records.
- Sensitive actions require re-authentication or stronger confirmation when appropriate.

## 5. Delegation and revocation

Every delegated grant records grantor, grantee, resource scope, actions, creation time, expiry (where applicable), and revocation state. Delegated users cannot grant permissions beyond their own authority. Revocation takes effect server-side and invalidates cached permission decisions.

## 6. Acceptance tests

Test direct API calls as well as UI: wrong role, wrong scope, expired grant, revoked grant, blocked user, removed group member, private content, cross-module access, and privilege escalation attempts. A hidden button with an accessible API is a failure.
