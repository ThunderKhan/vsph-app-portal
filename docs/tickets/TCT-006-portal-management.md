# TCT-006 — Superadmin management and first sign-in

- Milestone / track: Portal administration
- Status: REVIEW (tested local review; human acceptance and hosted CI pending)
- Owner: Coordinated backend, frontend, documentation and independent QA
- Blocked by: Existing verified identity/grants and dashboard review `818be7f`; production release separate
- Shared-file writer: slot required

## Outcome

A fully activated superadmin actually manages portal users and roles/status, organizations/member/app availability, safe app registration/enablement, and explicit individual direct or organization-scoped grants. A created user receives a generated temporary password disclosed once and changes it before using the portal. Membership/app availability cannot grant access automatically. [Agreed contract](../15_MANAGEMENT_CONTRACT.md).

## Write boundary

Portal-owned additive Prisma schema/migrations, auth/session/management/launch/operator seams, real superadmin management navigation/routes/forms, forced `/change-password`, scoped API DTOs/tests/docs. Preserve approved login/dashboard design and existing accounts/grants/sessions/history. No permanent entity deletion, real customer account provisioning during development, email, downstream product accounts/tenants, SSO, CRM/LMS code/data/routes, infrastructure or deployment. Existing trusted bootstrap maintained. Reserved admin no management.

## Acceptance and verification

- [x] Actual superadmin management routes and actor-bound snapshot; current active fully provisioned actor/role checked each request in transaction. Anonymous, normal, admin and pending users denied directly; Origin/CSRF; validated request/response shapes; protect last usable superadmin including concurrent mutation and trusted disable.
- [x] User create returns generated temporary password once, hash only, no e-mail/storage/log leak. New account forced restricted change on first login (including new superadmin), no protected route/API, pending max 15m ignores Remember me. Wrong current or invalid/equal new secret denied. Strong new password; revoke all old sessions, old password fails, fresh sign-in with new succeeds; preserve existing user auth after migration.
- [x] Real org/member/app availability/direct/scoped grant management; no implicit membership/availability grant; scoped prerequisites; disable/re-enable and link-removal cascade without other effect, OR across sources; revoke/disable denies launch and hides history; no count on denied launch. No fake organization/product provisioning.
- [x] App registration disabled by default; safe root-relative key-anchored login path, reserved/unsafe destination rejection, immutable built-in key/path; superadmins may edit display name/description/enabled. Search/launch/list/history server scoped current permission; independent product auth.
- [x] Actual management browser operations and truthful empty/loading/error/conflict, accessible labels and keyboard/mobile states. One-time temporary display, manual copy/clearing; no fabricated success or unused buttons. Existing login screenshots match the earlier approved capture; zero-app and superadmin catalogs verified. Full legacy end-to-end suite was interrupted during a rebuild and is not recorded as a fresh pass.
- [x] Populated isolated real DB migration preservation/drift test, backend tests and frontend locked build/audit/real browser, separate independent review. Record exact revision, commands, outcomes PASS/FAIL/BLOCKED/NOT RUN and pending release limits in this PR.

## Evidence and handoff

Local final evidence (exact backend candidate 5ca8396, frontend administration source 7ee18d3, CSS fc03414):
- PASS: real MariaDB 11.8.9 backend suite 28/28, including pending session, authorization, concurrent guard, registry and explicit grants; independent populated upgrade preserves old accounts, passwords, cookies, grants and visit history; all five migrations, no Prisma drift. Independent route-validator parity 1,280 cases and 33 registry checks.
- PASS: production TypeScript/Vite build, independent login PNG matches the approved screenshot, fresh real zero-app and superadmin catalog/history responses. Independent organization form validates an invalid key, then saves with real 201.
- PASS: actual frozen-build Chromium flow, from synthetic organization/create/enable-app through generated masked account credential, explicit scoped grants, forced password change (weak/wrong-current rejected, old credential denied, new login accepted), normal direct-admin denial, direct and scoped grant changes, app disable, 320 px mobile modal and Escape, no captured credential in DOM/storage/logs after dismissal. The repeatable focused workflow is frontend/tests/admin_browser.py (fresh disposable DB only). Earlier full dashboard suite was interrupted amid an asset rebuild; independent prior login/dashboard source and backend regression evidence remain available, but full legacy suite is not claimed as a fresh verified pass.
- NOT RUN: hosted CI for the new branch before review publication; no production deployment/migration. Human acceptance/merge required before DONE; production release remains separate. See [workflow](README.md), [parallel rules](PARALLEL.md), [operations](../13_OPERATIONS.md), [contract](../15_MANAGEMENT_CONTRACT.md), [release gate](TCT-004-release-gate.md).
