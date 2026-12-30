# TCT-005 — Authenticated dashboard and genuine frequently visited apps

- Milestone / track: Portal dashboard
- Status: REVIEW (implementation and isolated verification passed; human review and release separately pending)
- Owner: Coordinated frontend, backend and independent review
- Blocked by: Existing auth/access contract and company baseline 61bed0c; no production deployment approval
- Shared-file writer: Slot required

## Outcome
A real VSPH-branded dashboard at /dashboard adapts the supplied Atlassian Home reference's header/sidebar/banner/app-card hierarchy. Current allowed apps and genuine per-account frequent portal launches; /apps lists all; /recent sorts actual authorized last launches; Profile and Logout only in account menu. Existing login, roles and product boundaries remain intact.

## Write boundary
Portal dashboard/layout and routing, current account display, app assets/banner, dedicated aggregate visit migration and count/read API, synthetic tests/docs. No organization, fake activity, What's next, unsupported product search/notifications/chat/projects/create/status updates, Settings, profile edits, product SSO or production changes. Existing VSPH branding and login preserved.

## Acceptance and verification
- [x] Authenticated /dashboard canonical after login; /apps all current authorized apps; /recent current authorized launch history; /profile authenticated real identity only; direct signed-out paths and expiry redirect to /login; no arbitrary redirect.
- [x] App cards, sidebar, Show all and functional header search use current authorization; filtered /apps has no ungranted results; superadmin all enabled, admin/user assigned only, zero valid. Distinct valid empty/loading/failure states.
- [x] GET frequent lists only actual visited current authorized enabled apps, sorted count/recency/key. No other account's history or stale unauthorized app after role/grant/app changes.
- [x] POST launch requires exact Origin/CSRF, reauthorizes, atomically increments once per accepted request, fixed allowlisted path; denied/anonymous/bad-CSRF/GET/reload no write; concurrency/tie tests.
- [x] Original VSPH banner and unique app marks; reference layout adapted without borrowed identity; desktop/mobile sidebar toggle, Apple Design and Sidebar Polish review, focus/keyboard, accessible microinteractions/reduced motion, contrast and no overflow.
- [x] Local deterministic licensed non-initials avatar, no third-party request or email seed; exact Profile and Logout menu. Profile shows actual identity, logout revokes existing server session; no settings/help or fake profile changes. Record dependency/license provenance.
- [x] Isolated migration and real MySQL-compatible API tests, existing regression suite, frontend typecheck/build, synthetic browser flow on multiple widths, independent browser verification, screenshot inspection.
- [ ] Human acceptance and production release approval (separate TCT-004; no product sign-in or release claim).

## Evidence
- Baseline official company commit `61bed0c06519dced86b1fe5f63203957dade6a52`. MariaDB 11.8.9 disposable schema: 17/17 backend tests passed, populated upgrade retained existing users/sessions/grants; browser test applied all three migrations, seeded four synthetic accounts, and passed the real API flow.
- Frontend `npm run build` and `python tests/portal_browser.py` with live isolated Express/MariaDB: four roles, six dashboard viewport widths, granted-only search, read-only Profile, real Logout, actual accepted launch history, unchanged login, no browser storage/external requests. Independent browser gate additionally tested active revoked grants and error recovery.
- Approved login desktop screenshot remains byte-identical SHA-256 `14e524c3f218d9648b7b1827e456cf790d726e051a3040513399b78018b955c7`. Desktop/mobile dashboard screenshots visually reviewed, all data synthetic and real test-generated visits.
- No shared product database, deployed route, or live user changed. Review branch only.

See [dashboard contract](../09_DASHBOARD_CONTRACT.md), [workflow](README.md), [parallel rules](PARALLEL.md), [release gate](TCT-004-release-gate.md).
