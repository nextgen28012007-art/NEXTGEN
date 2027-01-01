# NEXTGEN Security, Privacy & Accountability Policy
## Version 2.1 — Official Draft

**Status:** Draft; not effective until Chairman approval  
**Policy owner:** NEXTGEN Administration  
**Applies to:** Users, visitors where applicable, moderators, administrators, privileged operators, AI agents, and service providers acting for NEXTGEN  
**Review:** At least every 6 months and after a material security incident or major platform change

## 1. Purpose and governing principles
NEXTGEN will protect people, accounts, content, systems, and information through privacy by design, least privilege, secure defaults, transparency, proportional enforcement, and documented accountability. No policy guarantees zero risk. Controls must be tested and improved continuously.

## 2. Equal treatment and due process
Rules apply consistently regardless of popularity, subscription, role, or personal relationship. Enforcement must consider evidence, context, severity, recurrence, and immediate safety risk. Users must receive an understandable reason and a practical appeal route unless disclosure would create a safety, privacy, or legal risk. Emergency restrictions must be reviewed promptly.

## 3. Identity, authentication, and sessions
Use the approved authentication provider and secure password handling; never store plaintext passwords or expose authentication secrets. Privileged accounts must use strong multi-factor authentication. Provide secure recovery, session visibility/revocation where supported, suspicious-login detection, and prompt revocation of compromised sessions. Do not weaken ordinary user login requirements without an approved product decision and security review.

## 4. Authorization and separation of duties
Apply least privilege and deny-by-default access. User Panel and Admin/Owner Panel must remain separate. Authorization must be enforced server-side, not only in the UI. Role and permission changes require the designated privileged approval flow, fresh authorization checks, and audit records. No operator may investigate or adjudicate their own complaint where an independent reviewer is available.

## 5. Database, API, and storage
Enable and test RLS on every table in exposed schemas. Each policy must encode the actual ownership, membership, or role model; authentication alone is not authorization. Review views, RPCs, triggers, and SECURITY DEFINER functions for explicit authorization, safe search_path, minimal EXECUTE grants, and resistance to IDOR/BOLA. Keep private schemas unexposed unless a documented need is approved. Storage buckets must be private by default, with per-user or per-resource object policies, file-size and MIME restrictions, and safe upload validation. Never expose service-role or secret keys in browser/mobile clients.

## 6. Data minimization, privacy, and retention
Collect only data necessary for a stated service purpose. Explain collection, use, sharing, retention, and deletion in the Privacy Policy. Restrict staff and AI access to the minimum information required. Do not sell personal data. Do not inspect private communications indiscriminately. Any access for a user report, safety review, or legal requirement must be limited, authorized, logged, and disclosed where lawful. Define retention periods and securely delete data when no longer required, subject to legal holds.

## 7. Encryption and secrets
Use HTTPS/TLS for data in transit. Use provider-supported encryption at rest and additional field-level encryption where risk warrants it. Store secrets in approved secret-management facilities, rotate exposed credentials, and keep secrets out of source control, client bundles, logs, screenshots, and support messages.

## 8. Abuse prevention and platform safety
Use proportionate rate limits, spam and fraud detection, reporting, blocking, and moderation workflows. Prohibit harassment, threats, impersonation, scams, malicious links, malware, doxxing, exploitation, and illegal harmful content. Apply urgent safeguards for credible imminent danger and child-safety reports. Preserve relevant evidence securely and follow applicable law.

## 9. Moderation, sanctions, and appeals
Use a graduated response where appropriate: warning, content restriction/removal, feature restriction, temporary suspension, and permanent termination for serious or repeated violations. Immediate action may bypass intermediate steps when necessary to protect users or systems. Record the policy basis, evidence reference, decision-maker, timestamp, scope, and appeal outcome. Provide an appeal reviewed by a different authorized person where practicable.

## 10. AI agent safety and accountability
AI agents may act only within explicit task scopes and permissions. They must not grant themselves access, alter privileged roles, export private user data, change production security settings, or deploy high-impact changes without the required human approval. AI output is not proof; sensitive decisions require verification. Record important AI actions and preserve human override, rollback, and escalation paths.

## 11. Secure development and release
Require peer/code review, dependency and secret scanning, automated tests, security tests, regression tests, and a documented rollback plan for material changes. Fix critical/high-risk vulnerabilities before release. Keep dependencies pinned and lockfiles committed. Do not deploy when required checks are failing, skipped without justification, or unavailable. Production changes require authorized release approval and post-deployment verification.

## 12. Backups and resilience
Maintain encrypted, access-controlled backups appropriate to service criticality. Define recovery objectives, test restoration regularly, monitor backup success, and protect backups from deletion or modification by ordinary application roles. Document disaster recovery responsibilities.

## 13. Incident response and notification
Treat suspected unauthorized access, data exposure, account compromise, service abuse, and security-control failure as incidents. Triage severity, contain impact, preserve logs/evidence, investigate root cause, recover safely, and track corrective actions to verified closure. Notify affected people and authorities when required by applicable law, with accurate and timely information.

## 14. Third-party and supply-chain risk
Review vendors, SDKs, packages, fonts, images, and external services for necessity, provenance, license, security posture, data handling, and maintenance status. Pin versions, monitor vulnerabilities, remove unused dependencies, and document approvals. Do not copy another platform's protected brand assets or distinctive interface expression.

## 15. Auditability and access review
Maintain tamper-resistant or tightly restricted audit records for privileged actions, permission changes, moderation decisions, data exports, and production releases. Review privileged access periodically and immediately after role changes or suspected compromise. Logs must not unnecessarily contain passwords, tokens, private message bodies, or other sensitive payloads.

## 16. User rights and accessible policy
Publish policies in clear Bengali and English, with a plain-language summary and detailed version. Provide accessible routes to report abuse, appeal moderation, request account/data access or deletion, and report security vulnerabilities. Explain material policy changes and their effective date.

## 17. Enforcement against staff and AI
Staff, moderators, administrators, and AI agents are subject to role-specific controls and review. Misuse may result in access removal, suspension of duties, investigation, retraining, or other proportionate action. No one may retaliate against a good-faith reporter.

## 18. Policy governance
This document is a draft and does not itself configure software controls. Chairman approval, legal review where appropriate, a published effective date, and implementation evidence are required before it becomes active. Changes must be versioned, reviewed, approved, communicated, and auditable.

## 19. Non-guarantee and legal alignment
NEXTGEN will use reasonable, risk-based safeguards but cannot promise absolute security or uninterrupted availability. This policy must be interpreted consistently with applicable law and the separate Terms of Service, Privacy Policy, Community Guidelines, Child Safety Policy, and incident procedures.

---
**Approval:** Pending Chairman  
**Effective date:** Pending approval  
**Version history:** 2.1 — initial security and accountability addendum
