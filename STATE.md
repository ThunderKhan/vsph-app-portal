# VSPH App Portal — Milestone State

**Updated:** 2026-12-30
**Working repository:** [vsph-global/vsph-add-portal](https://github.com/vsph-global/vsph-add-portal). Dashboard review baseline: 61bed0c06519dced86b1fe5f63203957dade6a52.

- Direction authorized: branded portal login UI using the supplied reference; reuse VSPH Leads design system and brand assets. Use familiar engineering/agent/ticket docs.
- Combined review branch contains the documentation foundation and branded login preview (TCT-001). Exact reviewed frontend source 55352b5557caeb496de264f212b168d4367b7b8d; local locked install, strict typecheck, build and independent browser acceptance passed. Human acceptance/merge and any production launch remain pending.
- Real portal identity/session and app grants (TCT-002/003) implemented on isolated `feat/portal-auth-crm`, following CRM’s Node.js/Express/Prisma/MySQL-compatible stack with a separate portal DB and security-patched Prisma dependencies. Native MariaDB 11.8.9 migrations, 12/12 real HTTP/operator tests, schema drift check, independent browser acceptance and interactive operator bootstrap passed; dependency audit reported zero findings. Auth/access source is now in the company baseline for this dashboard follow-up; production release is still pending. CRM and LMS authentication remain separate; no existing product routes or live data changed. See [auth/access contract](docs/08_AUTH_ACCESS_CONTRACT.md).
- [TCT tracker](docs/tickets/README.md) enumerates scoped slices. Dashboard TCT-005 is owner-directed from the current company baseline: /dashboard, /apps, authentic per-account frequent launch summary, Profile/Logout. No invented organizations. Initial dashboard implementation accepted for further refinement, with genuine access/history and disposable database verification. Revised status below.
- Source skill library pinned to official VSPH Leads 99335d1b76e7858c6a74bdfff9a53316806a286d. The noncommercial motion-web subset is excluded; Better Microcopy is a separate licensed portal addition; import evidence in [Agent infrastructure](docs/AGENT_INFRASTRUCTURE.md).

Record routine progress in ticket/PR, not STATE. See [START](START.md) and [decisions](docs/14_DECISIONS.md).

Owner approved 16-point dashboard refinement after review revision c4cdda3: no ribbon/Home, default collapsed V-mark sidebar, real authorized search/shortcuts, footer exact DiceBear Notionists, honest /settings shortcuts only, Apple/Sidebar Polish/Unslop; actor-bound read responses. New exact test/review evidence recorded in TCT-005; no deployment.

- Revision following the owner-approved 16-point checklist: sidebar-only default icon rail, authorized app search and groups, shortcuts-only Settings, exact local Notionists avatars and actor-bound reads. 18/18 actual MariaDB backend tests, production frontend build, isolated full browser regression, independent responsive/focus/geometry/permissions audit and six-workstream relevant-skills review passed. Review branch only; no production deployment or merge.

- Focused seven-point sidebar follow-up: compact stable General icon rail/divider, expanded-only authorized Applications, larger 32px stable-spine avatar and real operator-managed nullable display name. 20/20 backend checks, populated upgrade/drift check and full/independent actual browser acceptance passed. Existing user data preserved in verified migration; review branch only.
