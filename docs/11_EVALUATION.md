# Verification and release gates

| Area | Required evidence |
| --- | --- |
| Docs | Links, truthful statuses, scope/provenance |
| UI | Locked install, actual typecheck/lint/build, desktop/mobile, keyboard/failure handling |
| Preview | No successful login, credentials persisted, token or unauthorized network requests |
| Identity | Shared /login for all roles; synthetic success, generic bad credentials, disabled identity, 8h/14d session expiry, logout replay, CSRF/Origin, attempt bound |
| Grants | Superadmin active registry; reserved admin/user explicit assignment/zero; no implicit privileges; list and launch share policy; revoke/disabled/unknown; direct unauthorized endpoint and cross-user isolation |
| Dashboard | Canonical /dashboard, authorized /apps, /recent, /profile and /settings, Your apps/Show all/sidebar search, actual per-account frequent list, default collapsed/expand V mark, General/Applications and responsive sidebar (Apple Design + Sidebar Polish + Unslop), Ctrl+K / browser-dispatched Ctrl+Shift+S, exact DiceBear local avatar/footer Profile/Logout only, honest Settings appearance/shortcut reference, reference fidelity and distinct empty/error states |
| Visit history | Atomic accepted POST count; no count on GET/denial/CSRF/reload; deterministic ordering, cross-account isolation, actor-bound read envelopes and cross-tab account switch-back, revoke/disable filtering, disposable migration |
| Administration | Active fully provisioned superadmin-only read/write, actor bound snapshot, role/pending/CSRF denial, current-state transactional check, last usable superadmin guard including concurrent mutation and trusted disable |
| First sign-in | Default manual generated temporary credential shown once, hash-only/no email; configured explicit invitation alternative, 15-minute pending session ignores Remember me; only session/logout/change; different strong new password, session revocation, fresh sign-in, no old-password reuse |
| Organizations/apps | Populated additive migration retains identities/security/history; membership and availability alone deny; direct/scoped union, scope prerequisites, removal cascade and disabled organization behavior; new app disabled, valid path only, immutable built-in paths |
| Audit log | Actual mutation + event atomic; trusted operator/system events and eligible static failure events distinguished; no-op/unauthorized/passive/legacy events absent; populated migration preserves all data; actor-bound strict pagination/filter/as-of, safe redaction and no write/delete API; real read-only browser, export all matching capped/fail closed, CSV injection safety, keyboard/mobile and distinct empty/no-match/error states |
| Administration export/bulk status | Three actor-bound current-list exports, selected vs matching/all scope and counts, safe explicit fields/formula/clipboard/print, no output on scope/lease mismatch; explicit 1–100 unique records, current permissions/CSRF, self/last-superadmin/invalid-app protection, actual atomic changed/unchanged counts and targeted sessions, preserved configuration/history, per-change audit and rollback; keyboard/mobile/reduced-motion |
| Routing | Fixed /crm/v2/login and /lms/login native built-ins; configured exact CRM/LMS SSO start and callback routes only; no arbitrary redirect/credential URL; separate native product auth |
| Product SSO and seed | Additive preserved database, one VSPH org/mark/availability without users/grants/mapping; actual actor/member/app/direct/scoped binding; missing/ambiguous contexts; confidential PKCE one-use code and live introspection; old epoch/session revoked even after regrant; actual CRM and LMS native account, tenant/entitlement, role/resource denial, independent login preservation |
| Account profile/email and appearance | Current-user-only name/password and verified mailbox, hash-only purpose/scope/version-bound links, CSRF/Origin/expiry/replay/rate/generic reset, explicit provider opt-in/manual fallback and real mocked HTML/plain text; System/Light/Dark first paint and browser non-sensitive preference, OS/storage sync, light/dark/mobile/accessibility and print, no actual email in tests |
| Config/audit | Synthetic isolated DB + migrations, documented operator commands, strict DB TLS/CA and verified proxy ingress, secret-free config template, production fail-fast and no credential logging |
| Dependencies | Locked npm install, patched Prisma/MariaDB versions, fresh npm audit and applicable regression checks |
| Release | Owner approval, exact CI/review, controlled deploy, rollback/integration checks |

Use synthetic data unless specific integration authorized. Report PASS/FAIL/BLOCKED/NOT RUN separately. Build success does not establish identity or production acceptance. High-risk changes require human review or explicit documented narrow risk acceptance.

### Manual screen-reader spot check

Use a disposable fixture account. Record the reader, browser, OS, build and actual announcement for each check. Start with NVDA/Firefox or Chrome on Windows and VoiceOver/Safari on macOS or iOS. Role-based browser assertions do not verify spoken output.

1. Sign in with a required field blank. Verify the invalid input receives focus and its error is associated; correct it and submit the fixture account.
2. On the dashboard, use the skip link. In Search apps, enter a query with no matches. Verify the result status is announced; Escape should close the results without losing search focus.
3. Open the account menu, choose Profile and return. With the superadmin fixture, open a creation dialog, step forward and back, then cancel. Verify its name, step progress, keyboard boundary and focus return without creating a record.
4. On an administration list with two synthetic rows, select one. Verify the individual checked state and the select-all mixed state. Copy the selected export and confirm the completion status is announced only after success.

Report actual observed blockers separately. Mark any untested reader/device as **not tested**, not as passing.
