# Portal-owned data model

Required logical relations; actual schema/migrations authoritative after implementation.

| Entity | Invariants |
| --- | --- |
| Principal | Stable ID, unique normalized email, password hash only, restricted role enum (superadmin/admin/user), enabled status, nullable display name (trusted operator only; optional, existing accounts remain null). No imported production records. |
| Session | Cryptographically random database-backed opaque session; token digest, principal relation, bounded expiry/revocation, optional remembered duration. No plaintext token stored/logged or in response body. |
| App registry | Unique stable key, approved name/description, fixed allowlisted entry path and active flag. Unknown/inactive app not launchable. |
| App grant | Unique principal+app relationship; foreign keys; current policy evaluated on every protected request; remove/disable revokes access. |
| Frequent portal launch summary | portal_app_visits: unique account/app composite FK, positive count and last accepted timestamp; atomic update only on authorized POST launch; list filtered by current policy. No downstream usage or org/global history. |
| Provisioning/audit | Offline operator-only provisioning, validated unique grant writes; no public role/grant-management endpoints. Retain appropriate operational audit without password/token data. |

Portal records never reference CRM/LMS reusable credentials. Registry/assignments cannot be forged from browser requests. No real accounts or credentials committed. Test with isolated synthetic data and temp database.

See [auth/access contract](08_AUTH_ACCESS_CONTRACT.md).
