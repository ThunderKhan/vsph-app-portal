# TCT-010 — Read-only portal audit log and safe local export

- Track: Portal administration
- Status: IN_REVIEW (local, independent and hosted Compose acceptance passed)
- Owner: coordinated backend, frontend, security/QA and docs review
- Prerequisite: reviewed TCT-006/009 portal management and database baseline (tree `feff95f68ab69dcc05a978bc0255370a51a78702`)
- Shared-file writer: slot required

## Outcome

A fully activated superadmin can open standalone General → Audit log (`/audit-log`) and inspect genuine portal management events with actor, action/target, time, returned HTTP/exit code, success/failure and safe changed-field detail. Read-only filters/older events and explicit all-matching local Copy/TXT/JSON/CSV/Print–Save as PDF. No inferred historical events, secrets, raw server/product logs or other users' authority. [Exact contract](../17_AUDIT_LOG_CONTRACT.md).

## Write boundary

Portal-owned additive audit table/sequence migration, scoped management/operator/bootstrap append seams, authorized actor-bound read endpoint, `/audit-log` navigation/view/filter/export, actual tests and docs. No changes to CRM/LMS, user products, external communication, existing user data, deployment, direct main or production infrastructure. Existing auth/grants/admin UI preserved. No audit mutation/deletion UI/API.

## Acceptance and verification

- [x] Populated database upgrade and restart retain original users/hashes/sessions/grants/visits/record timestamps; legacy ledger genuinely empty, no retrospective synthetic events. Compose upgrade uses same env/volume.
- [x] Each actual successful audited management/CLI/bootstrap mutation has corresponding sanitized event and actual result; event insertion failure rolls back mutation. No duplicate/no-op/passive/unauthorized events; eligible post-gate superadmin failure has actual status and safe reason, no committed-change claim. Failure log outage leaves denial unchanged. Concurrent sequence watermark stable, secrets/raw data absent in schema/DTO/logs/exports.
- [x] GET `/portal-api/manage/audit` superadmin only; anonymous/disabled/reserved admin/user/pending deny; actor-bound response, strict query/limit/cursor/as-of/action/target/actor/status/outcome, stable ordering/filter-consistent pages, stale actor invalidation. No write or delete route.
- [x] Standalone sidebar destination after Administration; actual event times/actor kind/target/action/status/outcome, safe typed before/after and markers; no fabricated actor/row/past event/CTA. Real empty/no matches/loading/error recovery, keyboard/focus, reduced motion and mobile table, older-event pagination.
- [x] Explicit local export all matching at one verified watermark; Copy/TXT/JSON/CSV/Print (browser Save as PDF), no partial/silent truncation or unauthorized data; >50,000 refuses with narrow-filter guidance; CSV formula-safe; identity/lease invalidation and network errors; no credentials or external transfer. Prior auth/management and Docker regression tracked separately in the release gate below.
- [x] Record exact integrated revision, real MariaDB and browser gates, dependency/Compose results, actual PASS/FAIL/BLOCKED/NOT RUN and remaining limits before review. Maintainer acceptance separate; no unapproved deployment.

## Evidence and handoff

- Exact audit backend implementation `c31817b0324139dbae1f6951fab51b6d47956b62`; all 31 integrated backend files byte-checked against the tested worktree. Fresh MariaDB 11.8.9 **37/37 PASS**, real populated 6→7 migration and no drift, old records/password hashes/sessions/grants/history retained; successful HTTP/operator/bootstrap and cascades, eligible sanitized failures, atomic rollback, no-op and role/CSRF gates, sequence/cursor assertions.
- Independent actual browser: true empty ledger, standalone General navigation and role/pending denial; real management changes/failures/CLI events, server-side filters/older/newer and exact cursor watermark; over 100 committed matching records exported through JSON/TXT/CSV/clipboard, spreadsheet formula/UTF-8 safety, copied toast only after clipboard resolution and lease recheck, genuine rejected clipboard recovery, print invocation includes the complete snapshot; held old actor page and held export cursor canceled safely on actor/filter changes. Final scoped wrapping/alignment/44px CSS independently verified at desktop and 320px touch against real long values, System bootstrap and Local operator rows. No credential material, external requests or browser errors in these runs.
- Final production frontend build and exact local smoke PASS: `index-CIgXsPlD.js`, `index-CBJsFn7p.css`; 9 diverse actual synthetic events with accessible table/filters, local clipboard and complete JSON export, real Chromium print CSS PDF rendered all 9 event IDs, responsive non-overflowing cells, right-aligned export and 44px mobile options. Actual native OS print dialog is not automated in the headless runner; browser invocation and print content verified. Login source/branding and existing management implementation unchanged; no new third-party dependency. Reusable `frontend/tests/audit_smoke.py` gate included in the management and hosted Compose tests; hosted also checks audit watermark persistence across rebuild. Review branch only; actual hosted Docker run [52778101530](https://github.com/ThunderKhan/vsph-app-portal/actions/runs/52778101530) PASS on exact review `b9e2fe7fb9655c302d1fdf3174cf4f1d2441247c`. Explicit 50,000-record local export cap refuses rather than truncates; no production deployment, no main merge.
- Complete prior `admin_browser.py` and `portal_browser.py` real MariaDB browser suites also PASS; old approved login and checked-checkbox captures byte-identical. No release or DONE claim until maintainer acceptance and merge. See [workflow](README.md), [parallel rules](PARALLEL.md), [audit contract](../17_AUDIT_LOG_CONTRACT.md), [Compose setup](../16_LOCAL_COMPOSE.md).
