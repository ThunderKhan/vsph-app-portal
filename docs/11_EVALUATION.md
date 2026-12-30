# Verification and release gates

| Area | Required evidence |
| --- | --- |
| Docs | Links, truthful statuses, scope/provenance |
| UI | Locked install, actual typecheck/lint/build, desktop/mobile, keyboard/failure handling |
| Preview | No successful login, credentials persisted, token or unauthorized network requests |
| Identity | Shared /login for all roles; synthetic success, generic bad credentials, disabled identity, 8h/14d session expiry, logout replay, CSRF/Origin, attempt bound |
| Grants | Superadmin active registry; reserved admin/user explicit assignment/zero; no implicit privileges; list and launch share policy; revoke/disabled/unknown; direct unauthorized endpoint and cross-user isolation |
| Dashboard | Canonical /dashboard, authorized /apps, /recent, /profile and /settings, Your apps/Show all/sidebar search, actual per-account frequent list, default collapsed/expand V mark, General/Applications and responsive sidebar (Apple Design + Sidebar Polish + Unslop), Ctrl+K / browser-dispatched Ctrl+Shift+S, exact DiceBear local avatar/footer Profile/Logout only, honest Settings shortcut reference, reference fidelity and distinct empty/error states |
| Visit history | Atomic accepted POST count; no count on GET/denial/CSRF/reload; deterministic ordering, cross-account isolation, actor-bound read envelopes and cross-tab account switch-back, revoke/disable filtering, disposable migration |
| Administration | Active fully provisioned superadmin-only read/write, actor bound snapshot, role/pending/CSRF denial, current-state transactional check, last usable superadmin guard including concurrent mutation and trusted disable |
| First sign-in | Real generated temporary credential shown once, hash-only/no email; 15-minute pending session ignores Remember me; only session/logout/change; different strong new password, session revocation, fresh sign-in, no old-password reuse |
| Organizations/apps | Populated additive migration retains identities/security/history; membership and availability alone deny; direct/scoped union, scope prerequisites, removal cascade and disabled organization behavior; new app disabled, valid path only, immutable built-in paths |
| Audit log | Actual mutation + event atomic; trusted operator/system events and eligible static failure events distinguished; no-op/unauthorized/passive/legacy events absent; populated migration preserves all data; actor-bound strict pagination/filter/as-of, safe redaction and no write/delete API; real read-only browser, export all matching capped/fail closed, CSV injection safety, keyboard/mobile and distinct empty/no-match/error states |
| Administration export/bulk status | Three actor-bound current-list exports, selected vs matching/all scope and counts, safe explicit fields/formula/clipboard/print, no output on scope/lease mismatch; explicit 1–100 unique records, current permissions/CSRF, self/last-superadmin/invalid-app protection, actual atomic changed/unchanged counts and targeted sessions, preserved configuration/history, per-change audit and rollback; keyboard/mobile/reduced-motion |
| Routing | Fixed /crm/v2/login and /lms/login built-ins, validated registry same-origin paths, no open redirects, no SSO or product credentials; independent CRM/LMS auth |
| Config/audit | Synthetic isolated DB + migrations, documented operator commands, strict DB TLS/CA and verified proxy ingress, secret-free config template, production fail-fast and no credential logging |
| Dependencies | Locked npm install, patched Prisma/MariaDB versions, fresh npm audit and applicable regression checks |
| Release | Owner approval, exact CI/review, controlled deploy, rollback/integration checks |

Use synthetic data unless specific integration authorized. Report PASS/FAIL/BLOCKED/NOT RUN separately. Build success does not establish identity or production acceptance. High-risk changes require human review or explicit documented narrow risk acceptance.
