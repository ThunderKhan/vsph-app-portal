# Superadmin portal management — TCT-006 contract

**Directed follow-up:** published dashboard review `818be7f`, tree `74f5ee414a0f1fa95b7c1b34d953768077598e0b`. This is the agreed behavioral contract, not a claim of production rollout. Portal-owned Express/Prisma/MariaDB identity retained; no product account, tenant, SSO, deployment or email.

## Access and data rules

- Only an active, fully provisioned portal superadmin may read/change management records. Deny anonymous, disabled, password-change-required, reserved admin or ordinary user at the server on every request, irrespective of client routes or hidden controls. Validate current actor + role in the same serializable transaction as protected management reads/writes. Management snapshot is actor-bound; client matches its `user_id` to current verified session before publishing. Origin/CSRF on state mutations. Prevent disabling or demoting the last active superadmin with `must_change_password=false` even under concurrent mutations and trusted disable CLI.
- Organizations default enabled and have immutable keys. Membership and app availability alone grant nothing. Membership add requires active user and enabled organization; app availability may be configured for disabled apps before enablement. Explicit org-scoped grant add requires active user, enabled app/org, current membership and available app. Direct grants also require active user/enabled app. For admin/user, any valid direct or explicit applicable scoped source grants launch. Disabled organization retains configuration but hides its scoped grants while disabled; re-enable restores them if still valid. Direct grants unaffected. Removing membership or org-app availability cascades only related scoped grants; readding a link does not automatically regrant. No entity deletion, downstream product/customer data or product tenancy. History/list/search/launch all use current effective grants; denied launches do not count. Fully activated superadmin can launch all enabled registered apps.
- New apps default disabled, immutable lower ASCII key `[a-z][a-z0-9-]{1,63}`, safe root-relative `/<key>[/safe-segments]/login` path only. Deny reserved route/root collision, external/protocol-relative URL, scheme/query/fragment, encoded/traversal or backslash paths. Client never supplies launch destination. Dynamic app name/description/path mutable after creation; CRM `/crm/v2/login` and LMS `/lms/login` built-in key/path/name/description immutable except enabled flag. Registering does not deploy a product or establish product rights.
- Keep existing users, hashes, sessions, grants, history and optional display names on additive migration; existing accounts `must_change_password=false`, existing grants remain direct, no fabricated memberships. New managed accounts true until verified password change. Only hash stored, no default credentials or secret logging.

## Management and credential API

Paths relative to `/portal-api`. Exact management response:

~~~text
GET /manage (200)
{
  user_id,
  users: [{id,email,display_name,role,active,must_change_password}],
  organizations: [{id,key,name,enabled}],
  apps: [{key,name,description,launch_path,enabled,builtin}],
  memberships: [{organization_id,user_id}],
  organization_apps: [{organization_id,app_key}],
  grants: [{user_id,app_key,organization_id:null|number}]
}
~~~

Management shows disabled records and configuration. `organization_id:null` denotes direct grant. No password hashes, session tokens or re-disclosed temporary credentials in GET data.

| Method/path | Request body | Success |
| --- | --- | --- |
| POST `/manage/users` | `{email,display_name,role?}` (default user) | 201 `{user,temporary_password}` |
| PATCH `/manage/users/:id` | `{display_name?,role?,active?}` | 200 `{user}` |
| POST `/manage/organizations` | `{key,name}` | 201 `{organization}` |
| PATCH `/manage/organizations/:id` | `{name?,enabled?}` | 200 `{organization}` |
| POST `/manage/apps` | `{key,name,description,launch_path}` | 201 `{app}` disabled |
| PATCH `/manage/apps/:key` | `{name?,description?,launch_path?,enabled?}`; built-ins only enabled | 200 `{app}` |
| PUT/DELETE `/manage/organizations/:orgId/members/:userId` | none | 204 add/remove member |
| PUT/DELETE `/manage/organizations/:orgId/apps/:appKey` | none | 204 add/remove availability |
| PUT/DELETE `/manage/users/:userId/grants/:appKey` | none | 204 add/remove direct grant |
| PUT/DELETE `/manage/organizations/:orgId/members/:userId/apps/:appKey` | none | 204 add/remove explicit scoped grant |
| POST `/auth/change-password` | `{current_password,new_password}` | 204; revoke all sessions, sign in again |

`GET /session` and successful login user DTO add `must_change_password:boolean`; signed-out user null. Catalog/frequent responses retain actor `user_id`, authorized apps now include `description`; launch supplies current validated same-origin path. JSON errors `{code}`, not raw DB/secret details: 401 authentication_required, 403 forbidden/password_change_required, 409 conflict/last_superadmin, 404 not_found, 400 invalid_request etc. No public or reserved-admin user management or entity-delete API.

## First password change

- New user create returns randomly generated strong temporary password only in the successful create response (one-time disclosure). No automatic email or re-display endpoint; never persist/log plaintext or include it in query strings, browser storage, analytics or screenshots. Transient creation result and explicit copy only, clear on dismissal/account/route change/logout. Label temporary password rather than OTP. Share securely with account holder intentionally; no "Invite sent". Interrupted delivery/response is not proof of absence: check actual account state before retrying creation.
- Valid temporary login creates a browser-close pending session for at most 15 minutes, ignoring Remember me. Only session inspection, logout and own password change are allowed; absolutely no catalog/history/launch/management or other protected feature. Temporary credential can be used again to resume restricted activation until changed; no separate credential expiry timer or single-use OTP guarantee.
- Require matching current password and strong different new password (min 15 chars, min 8 distinct, max 1024, no email local part). Exact Origin/CSRF, verify against current user and update hash/flag plus revoke all sessions; old password/sessions denied after success. Sign in afresh; no new authenticated cookie on change. Invalid attempts must not partially activate or reveal secrets.

## UI and copy

- Fully activated superadmins only see Administration. `/admin` Organizations (create/edit/status, members/app availability); `/admin/applications` Applications (create/edit/status, disabled by default, built-in immutable metadata); `/admin/users` Users (create/edit display name, role, status, one-time credential and Manage access). The expandable Administration sidebar has only those three destinations. `/admin/users/:id` is the selected user’s access view (actual membership, direct/scoped grants and contextual removal); back to Users or a protected deep link works. Legacy `/admin/access` canonicalizes to `/admin/users`. The sidebar disclosure retains accessible collapsed/expanded state without a separate Access tab. Other roles have no management access. Users must still sign into CRM/LMS separately. Keep approved launcher, VSPH design and avatar Profile/Logout. Reuse the local Notionists avatar for each stable numeric user ID in user rows, account details and organization member lists. Organization rows, details and user membership lists use one of four original geometric marks assigned from the stable organization ID; these are decorative identifiers, not official company logos. Neither mark uses name/email as a seed, external requests or any persisted fields.
- `/change-password` mandatory current/new/confirm fields, validation/recovery, logout; after verified 204 return to login. Suggested copy: “Password changed. Sign in with your new password.”
- Create user → “Temporary password”; “Shown only once. Share this password securely with the account holder. They must change it before using the portal. No email has been sent.” Manual copy/dismiss, generic copied feedback; do not announce the secret in a toast. Use “Add member”, “Make app available”, “Grant app access” (not interchangeable); note removing one source may leave another grant effective. No unimplemented controls or invented activity. Accessible labels, focus, loading, failure, validation, permissions, responsive lists/forms and reduced motion.

## Verification and upgrade

Follow [existing-install upgrade instructions](13_OPERATIONS.md); use existing isolated MariaDB, credentials and secret, no reset/recreate. Populated DB migration must prove old identity/password/session/grant/name/history preservation, built-ins retained, old users not forced to change. Run actual MariaDB integration, actor/role/CSRF/pending/negative/concurrency/path/last-superadmin/grant-source tests and real browser create → restricted change → re-login → grant and deny/revoke flows. Include old dashboard/auth regression and responsive keyboard states, no real users or external communication. Record exact tested revision and results in [TCT-006](tickets/TCT-006-portal-management.md); human acceptance and any production rollout remain separate.
