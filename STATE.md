# VSPH App Portal — Milestone State

**Updated:** 2026-12-30
**Working repository:** [ThunderKhan/vsph-app-portal](https://github.com/ThunderKhan/vsph-app-portal). Baseline: 0ea226e86743ef82714f0c609f2f3f024732522d.

- Direction authorized: branded portal login UI using the supplied reference; reuse VSPH Leads design system and brand assets. Use familiar engineering/agent/ticket docs.
- Combined review branch contains the documentation foundation and branded login preview (TCT-001). Exact reviewed frontend source 55352b5557caeb496de264f212b168d4367b7b8d; local locked install, strict typecheck, build and independent browser acceptance passed. Human acceptance/merge and any production launch remain pending.
- Real portal identity, session storage, user-role/app-grant policy and integration method are undecided. CRM and LMS authentication remain separate; no existing app routes, data or deploy may change.
- [TCT tracker](docs/tickets/README.md) enumerates proposed slices. First deliverable is login UI; later work requires directed scope and real prerequisites.
- Source skill library pinned to official VSPH Leads 99335d1b76e7858c6a74bdfff9a53316806a286d. The noncommercial motion-web subset is excluded; Better Microcopy is a separate licensed portal addition; import evidence in [Agent infrastructure](docs/AGENT_INFRASTRUCTURE.md).

Record routine progress in ticket/PR, not STATE. See [START](START.md) and [decisions](docs/14_DECISIONS.md).
