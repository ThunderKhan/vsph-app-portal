# VSPH App Portal — Milestone State

**Updated:** 2026-12-30
**Working repository:** [vsph-global/vsph-add-portal](https://github.com/vsph-global/vsph-add-portal). Dashboard review baseline: 61bed0c06519dced86b1fe5f63203957dade6a52.

- Direction authorized: branded portal login UI using the supplied reference; reuse VSPH Leads design system and brand assets. Use familiar engineering/agent/ticket docs.
- Combined review branch contains the documentation foundation and branded login preview (TCT-001). Exact reviewed frontend source 55352b5557caeb496de264f212b168d4367b7b8d; local locked install, strict typecheck, build and independent browser acceptance passed. Human acceptance/merge and any production launch remain pending.
- Real portal identity/session and app grants (TCT-002/003) implemented on isolated `feat/portal-auth-crm`, following CRM’s Node.js/Express/Prisma/MySQL-compatible stack with a separate portal DB and security-patched Prisma dependencies. Native MariaDB 11.8.9 migrations, 12/12 real HTTP/operator tests, schema drift check, independent browser acceptance and interactive operator bootstrap passed; dependency audit reported zero findings. Auth/access source is now in the company baseline for this dashboard follow-up; production release is still pending. CRM and LMS authentication remain separate; no existing product routes or live data changed. See [auth/access contract](docs/08_AUTH_ACCESS_CONTRACT.md).
- [TCT tracker](docs/tickets/README.md) enumerates scoped slices. Dashboard TCT-005 is owner-directed from the current company baseline: /dashboard, /apps, authentic per-account frequent launch summary, Profile/Logout. No Settings or invented organizations. Implemented on isolated dashboard review branch; 17/17 backend tests, populated disposable MariaDB migration, frontend build, real browser regression and independent verification passed; user visual acceptance, merge and production release remain separately gated.
- Source skill library pinned to official VSPH Leads 99335d1b76e7858c6a74bdfff9a53316806a286d. The noncommercial motion-web subset is excluded; Better Microcopy is a separate licensed portal addition; import evidence in [Agent infrastructure](docs/AGENT_INFRASTRUCTURE.md).

Record routine progress in ticket/PR, not STATE. See [START](START.md) and [decisions](docs/14_DECISIONS.md).
