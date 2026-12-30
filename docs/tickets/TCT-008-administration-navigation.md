# TCT-008 — Administration navigation

- Status: REVIEW (local real-browser checks passed; hosted Compose regression pending)
- Base: verified local Compose cookie fix `617fd78`.
- Owner request: remove redundant administrative subtitle and in-page tabs; sidebar disclosure with three child destinations; individual user access management.

## Acceptance

- Superadmin-only Administration disclosure, exactly Organizations, Applications and Users. Collapsed shield opens the sidebar and group; keyboard, responsive layout, active child indication and reduced motion maintained. No duplicate in-page navigation or redundant heading.
- List routes `/admin`, `/admin/applications` and `/admin/users`. Users table's existing Manage access action opens `/admin/users/:id`, with Back to users, membership and actual direct/scoped grants. The legacy `/admin/access` URL returns to Users. Unknown IDs and unauthorized roles cannot expose another account's details.
- Preserve organization member/availability management, explicit grant/revoke semantics, actual API and actor-bound lease, temporary credential restrictions, existing launcher/profile/sidebar, database schema and Compose behavior. No downstream CRM/LMS changes.

## Verification

- PASS: final TypeScript/Vite production build. Independent real MariaDB/Chromium audit confirmed sidebar primary icon geometry at 28/32/40px, collapsed disclosure keyboard/click, exactly three links, active child, canonical legacy bookmark, relevant H1, no redundant tabs/subtitle, direct protected roles and unknown ID denial, mobile 320px drawer and no overflow with reduced motion.
- PASS: independent live member/app availability, explicit scoped and direct grants/revokes, preservation of unrelated grants and account switch isolation. Final focused actual MariaDB/Chromium script exited 0, including direct A→B→A unsaved selection reset, temporary credential and required password change, old credential rejection, new login, direct route denial, revoke/disable effects, mobile native dialog and no credential logs. No backend/schema/Compose-runtime changes.
- PENDING: extended hosted Compose workflow on this review head verifies exact local Docker startup, three-link disclosure, nested per-user route, grant/revoke and restart persistence. No production, main-branch merge or live account changes.
