# VSPH App Portal — Documentation Index

**Planning baseline:** 2026-12-30. Confirmed direction: branded portal for permitted CRM/LMS links; authentication/access baseline, dashboard TCT-005, superadmin management TCT-006, portal audit log TCT-010, admin exports/bulk status TCT-011, and explicit product identity/profile/appearance TCT-012 are directed. Subsequent specifications outside that scope remain proposals. Existing LMS and CRM are independent systems.

| Document | Purpose |
| --- | --- |
| [02_MVP](02_MVP.md) | Release stages, exclusions, verification |
| [03_PRD](03_PRD.md) | User journeys and requirements |
| [04_TRD](04_TRD.md) | Technical contracts/gates |
| [05_architecture](05_architecture.md) | Application and authorization boundaries |
| [06_design](06_design.md) | Login/launcher UX |
| [08_AUTH_ACCESS_CONTRACT](08_AUTH_ACCESS_CONTRACT.md) | Authorized role/session/API behavioral requirements |
| [09_DASHBOARD_CONTRACT](09_DASHBOARD_CONTRACT.md) | Dashboard, navigation and genuine visit history contract |
| [10_DATA](10_DATA.md) | Identity and grant data requirements |
| [11_EVALUATION](11_EVALUATION.md) | Verification/release gates |
| [12_SECURITY](12_SECURITY.md) | Threat model |
| [13_OPERATIONS](13_OPERATIONS.md) | Local setup/release restrictions |
| [14_DECISIONS](14_DECISIONS.md) | Confirmed choices vs open design |
| [15_MANAGEMENT_CONTRACT](15_MANAGEMENT_CONTRACT.md) | Superadmin management, organizations, app registry, explicit grants and first password change |
| [GLOSSARY](GLOSSARY.md) | Vocabulary |
| [Agent infrastructure](AGENT_INFRASTRUCTURE.md) | Skill provenance |
| [Ticket tracker](tickets/README.md) | TCT workflow/backlog |

Start with [AGENTS](../AGENTS.md), [STATE](../STATE.md) and [ENGINEERING](../ENGINEERING.md). Root [DESIGN.md](../DESIGN.md) is brand authority, imported separately with UI branch. No plan or screenshot proves actual access enforcement.

- [Login skill review](07_LOGIN_SKILL_REVIEW.md) — additional login skills and scoped audit.

- [Local Docker Compose setup](16_LOCAL_COMPOSE.md): loopback-only portal, one-time private environment, migration/bootstrap, persistence and optional old DB import.

- [17_AUDIT_LOG_CONTRACT](17_AUDIT_LOG_CONTRACT.md) — authorized audit event scope, DTO/security, stable filtered cursor, local export and upgrade/verification.

- [18_ADMIN_EXPORT_BULK_CONTRACT](18_ADMIN_EXPORT_BULK_CONTRACT.md) — selection-aware local record exports, atomic status updates, protections and verification.

- [19_ACCOUNT_EMAIL_CONTRACT](19_ACCOUNT_EMAIL_CONTRACT.md) — current-user profile, invitation/password-reset/verified-email API, secure branded local/mock delivery boundary.

- [20_IDENTITY_INTEGRATION_PROFILE_CONTRACT](20_IDENTITY_INTEGRATION_PROFILE_CONTRACT.md) — explicit CRM/LMS broker/native mapping, default VSPH registry, profile/settings/theme and joint verification.
- [21_DUA_STUDIO_SKILL_AUDIT](21_DUA_STUDIO_SKILL_AUDIT.md) — sequential review of all 256 source skills, individual evidence and reconciled findings.

Machine-readable schemas for the two read-only catalog responses: [catalog OpenAPI 3.1](catalog.openapi.yaml).
