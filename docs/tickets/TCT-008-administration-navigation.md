# TCT-008 — Administration navigation

- Status: REVIEW (original local and hosted acceptance passed; follow-up TCT-009)
- Base: verified local Compose cookie fix `617fd78`.
- Owner request: remove redundant administrative subtitle and in-page tabs; sidebar disclosure with three child destinations; individual user access management.

## Acceptance

- Superadmin-only Administration disclosure, exactly Organizations, Applications and Users. Collapsed shield opens the sidebar and group; keyboard, responsive layout, active child indication and reduced motion maintained. No duplicate in-page navigation or redundant heading.
- List routes `/admin`, `/admin/applications` and `/admin/users`. Users table’s single Edit action opens the dedicated `/admin/users/:id` page, with Back to users, editable display name and role, confirmed account status changes, membership and actual direct/scoped grants. The legacy `/admin/access` URL returns to Users. Unknown IDs and unauthorized roles cannot expose another account's details.
- Preserve organization member/availability management, explicit grant/revoke semantics, actual API and actor-bound lease, temporary credential restrictions, existing launcher/profile/sidebar, database schema and Compose behavior. No downstream CRM/LMS changes.

## Verification

- PASS: final TypeScript/Vite production build. Independent real MariaDB/Chromium audit confirmed sidebar primary icon geometry at 28/32/40px, collapsed disclosure keyboard/click, exactly three links, active child, canonical legacy bookmark, relevant H1, no redundant tabs/subtitle, direct protected roles and unknown ID denial, mobile 320px drawer and no overflow with reduced motion.
- PASS: independent live member/app availability, explicit scoped and direct grants/revokes, preservation of unrelated grants and account switch isolation. Final focused actual MariaDB/Chromium script exited 0, including direct A→B→A unsaved selection reset, temporary credential and required password change, old credential rejection, new login, direct route denial, revoke/disable effects, mobile native dialog and no credential logs. No backend/schema/Compose-runtime changes.
- PASS: hosted Compose on original review head `16b2ede1f2385dec26d95a04a8d46ae94696b741` ([run 52759880438](https://github.com/ThunderKhan/vsph-app-portal/actions/runs/52759880438)) verified actual Docker startup, disclosure, nested user route, grant/revoke and restart persistence. No production, main-branch merge or live account changes.

- Further owner-directed administration changes are tracked separately in [TCT-009](TCT-009-admin-record-experience.md).
