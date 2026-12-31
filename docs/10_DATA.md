# Portal-owned data model

Required logical relations; actual schema/migrations authoritative after implementation.

| Entity | Invariants |
| --- | --- |
| Principal | Stable ID, unique normalized email, password hash only, restricted role enum (superadmin/admin/user), enabled status, nullable display name (trusted operator or fully activated superadmin; optional), must_change_password (existing accounts false; newly managed users true until change). No imported production records. |
| Session | Cryptographically random database-backed opaque session; token digest, principal relation, bounded expiry/revocation, optional remembered duration. No plaintext token stored/logged or in response body. |
| App registry | Unique stable key, approved name/description, server-validated same-origin login path, enabled flag and built-in marker; immutable built-in key/path; editable display name/description, new apps initially disabled. Unknown/inactive app not launchable. Management record dates are nullable and only actual entity writes capture them; unknown legacy dates remain null. |
| App grant | Unique direct principal+app association; existing direct grants retained; current policy evaluated on every protected request. |
| Organization | Stable portal ID/key, name and enabled flag; not product tenant. |
| Membership | Unique organization+principal association; membership alone grants no access. |
| App availability | Unique organization+app association; availability alone grants no access. |
| Scoped grant | Explicit organization+principal+app assignment; effective with current member/availability and enabled org/app/user. Removing membership/availability cascades affected scoped grant only; readding link does not regrant. Disable hides rather than deleting configuration. Any valid direct or scoped source authorizes. |
| Frequent portal launch summary | portal_app_visits: unique account/app composite FK, positive count and last accepted timestamp; atomic update only on authorized POST launch; list filtered by current policy. No downstream usage or org/global history. |
| Portal audit event | Append-only application-level log: committed sequenced ID, actual occurrence time, actor snapshot or operator/system kind, fixed action/operation and target IDs/label, safe field changes, status kind/code and outcome/static reason. Additive empty ledger/counter; no pre-migration backfill, no password/session/raw request/log data. See [audit contract](17_AUDIT_LOG_CONTRACT.md). |
| Provisioning/audit | Trusted operator and fully activated superadmin provisioning; validated unique direct/scoped grants; no public role/grant management. Temporary password shown once on create, only hash stored. Retain appropriate operational audit without password/token data. |

Portal records never reference CRM/LMS reusable credentials. Registry/assignments cannot be forged from browser requests. No real accounts or credentials committed. Test with isolated synthetic data and temp database.

See [auth/access contract](08_AUTH_ACCESS_CONTRACT.md).

TCT-012 additive models: `Organization.brandMark` nullable code-owned VSPH mark; `portal_sso_clients` exact disabled-by-default registrations, `portal_sso_subjects` stable unique native subject per client/portal account, `portal_sso_bindings` explicit account/client/org/native tenant and revocation epoch, `portal_sso_codes`/`portal_sso_tokens` digest-only purpose/client/session/binding/expiry with cascades, `portal_account_action_tokens` digest-only user/version/purpose/original+recipient email and expiry. Seed one VSPH organization with available CRM/LMS, no user mapping or grant; preserve existing records. No native product DB writes by portal; product-owned mappings and independent checks. No plaintext reusable credential, portal bearer or private client secret in data exports/logs. Appearance stored only as a validated browser-local enum. [Contracts](20_IDENTITY_INTEGRATION_PROFILE_CONTRACT.md), [email](19_ACCOUNT_EMAIL_CONTRACT.md).
