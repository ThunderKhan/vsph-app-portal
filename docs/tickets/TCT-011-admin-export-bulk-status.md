# TCT-011 — Administration list export and bulk status actions

- Track: Portal administration
- Status: IN_REVIEW (local and independent integrated acceptance passed; hosted Compose pending)
- Owner: coordinated backend, frontend, security/QA and docs review
- Prerequisite: reviewed portal audit baseline `4d26f21027d068f28ecc0d1c977e70ded9fc10ae` (tree `c29df6522824157d367d920dbe00dd3fc02a17de`)
- Shared-file writer: slot required

## Outcome

On Organizations, Applications and Users, fully activated superadmins can export selected matching rows or all matching records in five safe local formats, and deliberately enable/disable selected portal records in a single atomic request. Existing management editors, filter/selection semantics, auth and read-only audit log remain intact. [Exact contract](../18_ADMIN_EXPORT_BULK_CONTRACT.md).

## Write boundary

Existing management list UI and local export helpers, actor-fenced selection/action state, strict bulk status API and audited transaction seam, existing audit safe operation/reason parsing, tests and documentation. No extra permissions, record deletion, bulk roles or grants, product tenant/auth/session changes, external emails/uploads, live data, deployment or unrelated refactoring.

## Acceptance and verification

- [x] All three lists visibly communicate export scope/count (selected matching or all matching) and explicit local Copy/TXT/JSON/CSV/Print; no fake/no-results output, safe field allowlist, CSV formulas neutralized; actual actor checks, fresh matching data and scope/lease invalidation prevent stale/cross-account output. Keyboard/focus, mobile and actual output verified.
- [x] All three lists expose confirmed Enable/Disable selected actions only for explicit selection. Name affected record count and access/session consequence; mixed/no-op statuses counted truthfully, cancellation/async lock/errors and refresh work. No silent truncation/skipping, bulk delete/role/grants, or product provisioning.
- [x] Exact API validates unique 1–100 IDs/keys and boolean, current fully activated actor/Origin/CSRF, protects own and last usable superadmin, invalid/unconfigured apps and concurrent state. Entire selection atomic; missing/invalid/protected/error requests change nothing. Preserved assignments/history and actual changed timestamps, targeted user session revocations and unchanged no-op rows.
- [x] Actual per-changed-record audit writes share transaction, append failure rollback, eligible sanitized denial event without raw selection, unchanged no-op scope. Read-only audit list/filter/export support fixed new bulk templates and static reason, no fabricated old events.
- [ ] Existing real auth/portal management/audit, persistent Compose data, dependencies and integrated browser regression. Record exact tested revision and PASS/FAIL/BLOCKED/NOT RUN before review. Maintainer acceptance and deployment separate.

## Evidence and handoff

- Backend exact `c49f47b7116a833414addf1156301dbb504cdcf6` integrated, all 31 backend files byte-checked. Real MariaDB 11.8.9 backend **41/41 PASS**, existing seven migrations and no schema drift. Independent API acceptance: all three mixed/no-op/strict explicit bounded selections, missing/invalid/duplicate and unsafe keys, current/last-admin protections, simultaneous cross-account transactions (one survives), actual target sign-out and scoped/direct/history retention, per-row audit append and atomic rollback on fault. No additional schema or dependency changes.
- Independent source review: 28 focused backend handler scenarios, 53 frontend bulk checks, 63 selection/record projection and file serializer checks, 20 valid current audit DTO shapes + 8 malformed rejected; application export deliberately omits hidden technical key. Explicit actor/lease checks and static audited operation/reason values.
- Final production frontend build PASS; exact independent integrated browser assets `index-DjoF_eT-.js`, `index-MRZvDBmq.css`. Genuine selected/filtered/unfiltered exports and select-all match across all three tables; no zero-result output, actual TXT/CSV/JSON files, UTF-8 and formula guards, delayed actual clipboard resolution/denial and Copied toast, actual Chromium A4 PDF selected records extracted, stale server snapshot/filter/selection/actor-held-response cancellation. Actual bulk menu and confirmation, exact one selected PATCH, mixed/no-op and changed-count feedback, unrelated rows unchanged, current account and unconfigured app protection, real audit-outage rollback/explicit refresh, targeted sessions revoked and grants/raw visits preserved, held actor preflight denial with no mutation/audit success, 101 selection status refused while export stays available. Responsive 320px touch menus/confirmation 44px, no global overflow/browser errors/external requests/raw secrets. Safe synthetic screenshots reviewed.
- Reusable `frontend/tests/admin_bulk_smoke.py` and `frontend/tests/record_export_smoke.py` cover actual list scope and status changes alongside previous administration and audit smoke. Compose gate covers all three selected/all JSON, confirmed/canceled/no-op enable/disable, underlying audit remains readable and retained across rebuild. Exact final full local `admin_browser.py` also PASS (prior organization/app/user editors and grants, forced-change login/role gates, selected/all JSON/cancel/enable-disable/no-op each list, actual audit list/export, TXT/CSV/clipboard/print/stale-list, mobile, prior actor navigation guards and no credential logs). Actual hosted execution tracked separately; no claim of merge or production deployment.

See [workflow](README.md), [parallel rules](PARALLEL.md), [local Compose](../16_LOCAL_COMPOSE.md).
