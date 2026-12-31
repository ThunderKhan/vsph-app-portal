# Portal audit log — TCT-010 contract

**Directed follow-up:** verified administration record/filter baseline (tree `feff95f68ab69dcc05a978bc0255370a51a78702`). This is the actual target contract and acceptance gate; do not infer test results or production rollout from the document.

## User experience and boundaries

- Fully activated superadmins only. Standalone General sidebar item **Audit log**, immediately after Administration, canonical `/audit-log`. Read-only events/table, real filters, older-event pagination and local export; no row Edit, selection/bulk changes, fake links/events or creation CTA. Normal/reserved admin, anonymous, disabled and password-change-required sessions cannot view/export the log by direct route or API.
- Actual actor, affected record, action, occurrence time, result code and outcome. Use human action labels and distinguish successful changes from failures; do not say an action succeeded when outcome is failure. Actor user name/email is a recorded snapshot, operator/system labels must not imply a known human identity. Display absolute readable date/time and timezone context. Before/after only approved typed values; free-text and password fields are change markers, never raw values. True empty starts with original illustration and concise “No audit events yet”; separate filtered no-results and Clear filters; real loading/recovery.
- The portal is independent of CRM/LMS. Audit is not a product-level audit, full raw HTTP/server log, attendance/activity tracker or inferred legacy log. No downstream product accounts, tenants, sessions, records or credentials. No claim that this database-backed log is externally tamper-proof; application offers no event edit/delete endpoint.

## What is recorded

- Append actual committed successful portal management mutations **in the same transaction** as their change; HTTP status is actual 200/201/204. Trusted local operator and bootstrap/system actual changes can emit events with actual exit 0, actor kind `operator`/`system`, no inferred operator name/email. Idempotent no-op, read/filter/export/login or startup without a change does not generate fictitious mutation events. Existing records/timestamps are preserved; migration adds an empty audit ledger/counter, never backfills guessed events.
- Eligible authenticated fully activated superadmin HTTP management failures **after** Origin, CSRF and JSON gate may append sanitized static failure events with actual 400/404/409/503 and safe reason code, best effort in a separate transaction after rollback/denial. Unknown targets represented generically; no raw submitted identifiers/values when unverified. Failure auditing outage must not turn denial into success. No event for pre-actor authentication/role/pending denial, invalid Origin/CSRF, unknown route, passive read or rejected pre-validation request outside the audited gate. This is a selective management audit; failure events are not evidence of committed mutations.
- Successful audit append failure rolls back the actual mutation. Keep event ordering through a transactional sequence-locked committed ID watermark. No passwords/temporary credentials, hashes, tokens, cookie/session digests, raw bodies/commands/CLI args/query URLs, exception stack/DB messages, arbitrary network/IP, auth secrets or free-text before/after. Only fixed safe operation template/operator action, verified actor/target snapshot and explicitly allowed role/active/enabled typed changes. Text/secret fields record marker only (e.g. `name`, `description`, `launch_path`, `display_name`, `password`, `sessions_revoked`, `cascade_membership`, `cascade_availability`); no value attached. Cascades represent parent action consequences, not fabricated independent actor events.

## Read API

`GET /portal-api/manage/audit` is a current fully activated superadmin-only, actor-bound response. Strict optional query fields:

- `limit`: integer 1–100 (default 25)
- `before_id`: exclusive integer cursor
- `as_of_id`: committed snapshot upper bound, integer 0..signed maximum; omit initially, echo returned value on subsequent pages
- `action`, `target_type`, `actor_id`, `status_kind`, `status_code`, `outcome`: validated filter values; preserve the same filters and watermark across pages

Response shape:

~~~text
{
  user_id, as_of_id,
  events: [{
    id, occurred_at,
    actor: {kind: 'user'|'operator'|'system', id:number|null,
            email:string|null, display_name:string|null},
    action, operation,
    target: {type,id:string|null,label,user_id:number|null,
             organization_id:number|null,app_key:string|null},
    changes: [{field,from?:string|boolean,to?:string|boolean}],
    status: {kind:'http'|'exit',code:number},
    outcome:'success'|'failure', reason_code:string|null
  }],
  next_before_id
}
~~~

Canonical action codes (14): `user.created`, `user.updated`, `organization.created`, `organization.updated`, `application.created`, `application.updated`, `membership.added`, `membership.removed`, `organization_application.added`, `organization_application.removed`, `direct_grant.added`, `direct_grant.removed`, `scoped_grant.added`, `scoped_grant.removed`. Operation and reason codes are safe fixed labels, never raw server output; distinguish HTTP code from operator process exit code. Actor ID filter identifies a real user actor; operator/system are not guessed user IDs. Return descending event ID, stable cursor and watermark; no duplicate or missing page events within the filter-preserving committed view. Client must validate shape/actor and discard stale/cross-account data before presenting or exporting. A real `next_before_id` controls Older events; no invented total/page count. Refresh/changed filters starts a new view.

## Explicit local export

Export menu: all events matching current filters (not just currently visible page), **Copy all**, **TXT**, **JSON**, **CSV**, **Print / Save as PDF** through the actual browser print workflow. Fetch all matching cursor pages at the displayed view’s committed `as_of_id` watermark, revalidate actor/lease before and after page reads, and fail closed on invalid response, cursor/filter/actor mismatch, lost session, network failure or more than 50,000 matching events. In the latter case ask to narrow filters; never silently truncate or claim partial output succeeded. Do not show all-page export success until safe output actually copied/downloaded or print invoked. User explicitly triggers each local export; no email, external service, background copy or upload. Print only the actual safe event content and use the browser’s PDF destination if chosen. CSV must escape delimiters/quotes and neutralize spreadsheet formula-leading cells (including leading whitespace); JSON/TXT retain only approved safe fields. Exported actor/record metadata is private; keep out of browser storage, logs, screenshots of secrets and repository.

## Local upgrade and verification

Use the existing portal Compose environment/volume, `docker compose up --build -d`; no environment reinitialization, `down -v` or recreated account. Older manual local installs follow the normal locked backend build and additive `npm run migrate`. The `audit-log` portal root and path segment are reserved in the registry and launch validator. If an older custom record already uses it, its old conflicting path is no longer launchable; do not silently redirect it to another product. Review and correct the registry configuration separately. No product changes, live account modification or production deployment authorized. Log starts from actual events after migration, including any legitimate newly executed bootstrap event on a new database; no invented old events.

Require real populated MariaDB upgrade/restart with existing users/password hashes/sessions/grants/visits/record dates unchanged, empty legacy audit; new actual successful HTTP and trusted operator/system events, no-op/failure distinctions and atomic rollback on append failure; rejected access/CSRF/raw-secret canaries; concurrent sequence ordering, strict query/actor/filters and all-page stable watermark. Browser checks real roles/read-only surface, genuine empty/no-match/loading/retry, timestamps and human status labels, keyboard/mobile/reduced motion, cursor pagination, local export all matching, CSV formula safety, print/export no secrets, and actor/navigation invalidation. Actual Docker workflow and prior portal authentication/administration regression before review. Record exact revision/counts/outcomes in [TCT-010](tickets/TCT-010-portal-audit-log.md); no production claim.

## Bulk status follow-up (TCT-011)

Keep the audit surface read-only. `PATCH /portal-api/manage/bulk-status/organizations`, `/apps` and `/users` operations append the existing entity-specific `*.updated` action with actual HTTP200 for every committed changed status, not one invented aggregate or no-op event. A rejected authorized batch can log the safe actual failure and static `self_disable`/other allowlisted reason after rollback, without raw selected lists or unverified identifiers. No partial successful events if any mutation or append fails. Local management record exports are reads, not mutations. [Contract](18_ADMIN_EXPORT_BULK_CONTRACT.md).
