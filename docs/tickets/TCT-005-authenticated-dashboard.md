# TCT-005 — Authenticated dashboard and genuine frequently visited apps

- Milestone / track: Portal dashboard
- Status: REVIEW (approved visual/security follow-up implemented; isolated and independent acceptance passed; owner review/merge/release remain separate)
- Owner: Coordinated frontend, backend and independent review
- Blocked by: Existing auth/access contract and company baseline 61bed0c; no production deployment approval
- Shared-file writer: Slot required

## Outcome
A real VSPH-branded dashboard at /dashboard adapts the supplied Atlassian Home reference's sidebar/banner/app-card hierarchy (no top ribbon/Home superseding prior layout). Current allowed apps and genuine per-account frequent portal launches; /apps lists all; /recent sorts actual authorized last launches; Profile and Logout only in account menu. Existing login, roles and product boundaries remain intact.

## Write boundary
Portal dashboard/layout and routing, current account display, app assets/banner, dedicated aggregate visit migration and count/read API, synthetic tests/docs. No organization, fake activity, What's next, unsupported product search/notifications/chat/projects/create/status updates, broader Settings controls beyond shortcut reference, profile edits, product SSO or production changes. Existing VSPH branding and login preserved.

## Acceptance and verification
- [x] Revised authenticated /dashboard canonical after login; /apps all current authorized apps; /recent current authorized launch history; /profile authenticated real identity only; /settings authenticated honest shortcut reference only; direct signed-out paths and expiry redirect to /login; no arbitrary redirect.
- [x] App cards, sidebar, Show all and functional sidebar search use current authorization; filtered /apps has no ungranted results; superadmin all enabled, admin/user assigned only, zero valid. Distinct valid empty/loading/failure states.
- [x] GET frequent lists only actual visited current authorized enabled apps, sorted count/recency/key. No other account's history or stale unauthorized app after role/grant/app changes.
- [x] POST launch requires exact Origin/CSRF, reauthorizes, atomically increments once per accepted request, fixed allowlisted path; denied/anonymous/bad-CSRF/GET/reload no write; concurrency/tie tests.
- [x] Original VSPH banner and unique app marks; no top ribbon/Home; default collapsed sidebar V mark/expand on hover/focus, expanded full VSPH/logo collapse, General/Applications order; Ctrl+K expands/focuses search, Ctrl+Shift+S toggle if browser dispatches. Apple compensated corners/card elevation/1% hover, Sidebar Polish parametric geometry, Unslop video guidance, mobile/keyboard/reduced motion/contrast and no overflow.
- [x] Exact DiceBear Notionists 11.2.1 local deterministic account-ID avatar (core MIT, Zoish CC0), source/license bundled; no third-party request/email seed/initials, footer menu exactly Profile and Logout. Profile actual identity, logout real revocation; honest /settings shortcut reference only; no broader Settings/help/fake profile changes.
- [x] Rerun isolated migration and real MySQL-compatible API regression suite, frontend typecheck/build/audit, synthetic browser flow on multiple widths, independent visual/screenshot checks against new requirements.
- [x] Follow-up actor-bound catalog/history response checks, cross-tab account-switch-back guard, skip link and announced search/launch status verified on exact revised source.
- [ ] Human acceptance and production release approval (separate TCT-004; no product sign-in or release claim).

## Targeted skill review follow-up
- Selected Impeccable Adapt/Polish/Normalize/Animate: inspect responsive regrouping, project palette/tokens, real states, restrained motion and reduced-motion. Apple Design foundations translated to web; Sidebar Polish five-knob aligned collapse, no native-platform visual imitation.
- Selected React best-practices, web-interface/WCAG and accessibility guidance: typed boundary parsing, cleanup/cancel, computed contrast, keyboard/focus, repeat-navigation bypass and announced async search/launch updates. Follow-up skip link/status fixes and actor-bound read envelopes passed exact revised acceptance.
- Only task-relevant skills reviewed; unrelated Python/Next/Prisma-8/PostgreSQL/Supabase, SEO/marketing/deployment or foreign-brand styling not applicable. Review does not establish exhaustive 225-skill invocation, screen-reader manual testing or measured Core Web Vitals.

## Revised evidence (owner-approved 16-point checklist)
- Final Express/Prisma/MariaDB 11.8.9 backend: 18/18 native tests, including actual actor-bound catalog/history response proof; migration check and original populated upgrade preserve accounts and grants. Browser ran against a fresh disposable database with four synthetic roles, one real session at a time.
- Locked frontend dependencies include official DiceBear Core/Styles 11.2.1 (MIT core; only Notionists CC0 style used). Runtime npm audit total zero; public login does not load the lazy avatar chunk. Strict production build and full repository browser acceptance passed.
- Exact sidebar geometry measured at 28/32/40px token overrides and default; icon, search and footer avatar spine; square collapsed rows, unchanged row Y/sections, mirrored chevron/toggle, and shared header/footer bands. Independent 16ms width progress 32.6%, 1% hover/no neighbor reflow, feature-gated squircle fallback, reduced-motion and 44px coarse targets passed.
- Real browser: default collapsed rail, V mark/expand focus-hover, approved role views, authorized search, retries and clear-search, unbroken 160/200-character search reflow at narrow widths, Ctrl+K and Ctrl+Shift+S, genuine shortcut-only Settings, read-only Profile/Logout, mobile overlay/inert/focus/Escape, skip link, search/launch announcements and card descriptions, 200%-equivalent browser device metrics (800×533 CSS at 2 DPR), real actor-envelope denial and safe retry, failed avatar chunk does not block account operations. No external API or browser credential persistence.
- Six-workstream final review used relevant installed design/motion/UX/copy/accessibility/security/test guidance and all owner-supplied Apple/Sidebar/video references; no claim of exhaustive unrelated skill invocation, production load, human screen-reader testing or field Core Web Vitals. Original login source unchanged and independent screenshot pixel match verified (later capture differed only by 36 raster pixels; no meaningful appearance change).
- Expanded desktop, collapsed desktop and mobile rail/drawer screenshots reviewed; all app history generated by real synthetic test actions. No live database, products, routing, merge or deployment changed.

- Follow-up platform-aware keyboard hint: final build and real isolated synthetic account smoke passed with Windows platform Ctrl+K and emulated Mac Command+K opening/focusing search; matching visible decorative keycaps and touch-hidden hint; no horizontal overflow, unexpected network, or page errors.

## Historical evidence (prior reviewed dashboard; not proof of revised implementation)
- Baseline official company commit `61bed0c06519dced86b1fe5f63203957dade6a52`. MariaDB 11.8.9 disposable schema: 17/17 backend tests passed, populated upgrade retained existing users/sessions/grants; browser test applied all three migrations, seeded four synthetic accounts, and passed the real API flow.
- Frontend `npm run build` and `python tests/portal_browser.py` with live isolated Express/MariaDB: four roles, six dashboard viewport widths, granted-only search, read-only Profile, real Logout, actual accepted launch history, unchanged login, no browser storage/external requests. Independent browser gate additionally tested active revoked grants and error recovery.
- Approved login desktop screenshot remains byte-identical SHA-256 `14e524c3f218d9648b7b1827e456cf790d726e051a3040513399b78018b955c7`. Desktop/mobile dashboard screenshots visually reviewed, all data synthetic and real test-generated visits.
- No shared product database, deployed route, or live user changed. Review branch only.

See [dashboard contract](../09_DASHBOARD_CONTRACT.md), [workflow](README.md), [parallel rules](PARALLEL.md), [release gate](TCT-004-release-gate.md).

## Focused seven-point sidebar review follow-up
- Enlarge the local deterministic avatar to 32px (bounded by row height) without moving its shared spine; expanded footer displays only the verified account display name or full email fallback. Keep Profile/Logout.
- Preserve General icon Y/X, tighten Search-to-General spacing and morph General heading into a horizontal divider when collapsed. Applications fades and is immediately inaccessible/non-interactive when collapsed; expanded users see only authorized apps.
- Add nullable operator-managed display name to the existing account table. Existing users/grants/sessions/history remain intact. Verified exact additive migration and final real-browser layout, focus and all existing role/path regressions. Backend 20/20 native MariaDB tests; prior populated DB upgrade preserved existing accounts, credentials, sessions, grants and visits; four-migration schema drift none. Strict frontend build, full real repository browser and independent final checks passed. Independent animation-frame measurements: zero General icon/avatar drift, immediate inert app group during normal fade and instant hide under reduced motion. Actual named/null/long Unicode account cases, label/title/ellipsis and existing menu passed; screenshots show synthetic Portal Owner and real test-generated history. No live database, deploy or merge.

## Sidebar revalidation and search/icon follow-up
- Preserve desktop width across tab visibility/bfcache revalidation only for the same verified account/role/session lease. The existing protected-catalog actor checks remain; fresh reload/new session/account/logout reset, mobile drawer closes, no browser storage.
- Nonempty query replaces the keycap with real Clear search X, same trailing footprint and focus, keyboard/touch/reduced-motion behavior.
- Use exact official Phosphor React 2.1.10 MIT dashboard generic icons (named direct imports, selected General fill), preserve VSPH, original app marks, avatar and login. License included, runtime dependency audit zero findings. Verified strict production build and complete isolated real-browser regression on actual MariaDB plus independent targeted QA: visibility/pageshow revalidation preserves only same-lease desktop width; new CSRF lease, different principal, logout and fresh reload collapse; mobile drawer closes; actor-bound refetch remains. X clears/refocuses, stable slot, 44px coarse hit area even mid-animation (only decorative glyph scales), reduced motion and Mac shortcut behavior. Exact Phosphor path/weight/ARIA and row/spine geometry 28/32/40 verified, unchanged login and app marks. No browser storage, external requests or unexpected writes. Backend source/schema unchanged; preceding 20-test/migration gate applies. No merge/deploy.
