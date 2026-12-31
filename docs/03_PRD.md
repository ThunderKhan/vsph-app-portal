# Product Requirements — VSPH App Portal

One branded shared /login serves superadmin, reserved admin and ordinary users. Existing VSPH composition, marks, accessibility and responsive behavior remain intact.

## Signed out
- Show work email, password, local visibility toggle, remember-me control and sign-in. Use actual authentication status; generic failure, meaningful retry, no simulated success or leaked account existence.
- Session expiry returns to sign-in, logout revokes session. No public registration; configured optional enumeration-safe email reset under TCT-012 only, otherwise manual local credential flow. New managed users must change their generated temporary password before protected content, then sign in again.

## Signed in
- Canonical /dashboard after sign-in, Your apps cards, Show all /apps and current allowed sidebar links; original VSPH banner adapted from supplied layout reference. No top ribbon; default collapsed sidebar; General For you/Recent/All apps/Settings, Applications actual permitted apps, footer Profile/Logout only. /settings contains browser-local appearance and shortcut reference; no Help or fake settings. Sidebar search only permitted apps (Ctrl+K expands/focuses, Ctrl+Shift+S toggles if browser dispatches). Welcome and Your apps cards based only on current server-side authorization. Superadmin sees all active registered apps; normal user sees exclusively explicitly granted apps. Admin is reserved and receives no implicit privileges or administrative rights.
- Zero-grants is valid; show contact administrator. Failure/unavailable policy denies access, not an empty success masquerading as authorization.
- Frequently visited reflects actual authorized portal launch events only, scoped to current account and grants. /recent sorts current authorized last launches. No product activity, fabricated organizations or unrelated widgets.
- Fixed built-in native CRM/LMS entry destinations, validated additional registry paths and optional configured registered SSO start with explicit native account/org binding. Portal access alone is not a grant of product-level privileges.

Metrics: real successful/failed sign-in and authorized/denied launch observed through tested behavior, not screenshots alone. See [auth/access contract](08_AUTH_ACCESS_CONTRACT.md).

## Directed superadmin management

- Administration navigation only for fully activated superadmins. Real Organizations, Applications and Users lists with dedicated record/access pages. Manage account role/status, organization membership/app availability; grant an individual user explicitly. Membership/availability alone confer no access. Revoke only the specified source; another qualifying grant may remain. Retain disabled entities instead of deleting them; protect the last usable superadmin.
- Create portal user with generated temporary password shown once by default; explicit configured invitation email can supply a one-use set-password link instead, no automatic unrelated email. Pending user must change password at `/change-password` and sign in again to access any protected pages/APIs. Existing users do not require activation just because of upgrade.
- Newly registered apps are disabled until deliberately enabled. Built-in CRM/LMS native path/key stays fixed, verified display metadata editable; new paths must be safe same-origin login paths. No downstream account, tenant, SSO or product deployment. See [management contract](15_MANAGEMENT_CONTRACT.md).

## Directed portal audit log (TCT-010)

A standalone General sidebar destination after Administration, visible only to fully activated superadmins. Show actual actor, action, affected record, time, result code and outcome for portal management changes and eligible sanitized failures. Read-only table, real filters/older events, accurate first-use and no-match states, safe local export of matching events. No invented historical records, raw operational logs, product events, or secret values. [Contract](17_AUDIT_LOG_CONTRACT.md).

## Directed administration exports and bulk status (TCT-011)

Fully activated superadmins on the three administration list pages may export selected matching rows or all current matching records locally, with explicit count and no raw DTO/secret data. Selection-driven confirmed enable/disable acts on those specific records atomically; protections for self/last-superadmin, valid registry paths, revocation and existing assignments apply. Meaningful counts, cancellation and errors; no mass delete, bulk role/grant change, external delivery or product activity. Keep audit log strictly read-only. [Contract](18_ADMIN_EXPORT_BULK_CONTRACT.md).

## Directed native identity integration and account preferences (TCT-012)

Seed the real portal-only VSPH organization and CRM/LMS availability, without granting users or creating downstream native accounts/tenants. When explicitly configured, permitted launchers choose from actual organization bindings and use the registered product authorization-code paths; products independently verify matching existing accounts, native roles, tenant and entitlement. Missing mapping is a clear denial, not an invented product session. Keep native login as separate default when integration is disabled. Profile current-user name/password and verified email changes, local avatar with deferred upload, Settings System/Light/Dark and shortcuts, accessible theme and real UI feedback. Optional explicit invitation/reset links reuse VSPH CRM/LMS branded email, local delivery disabled/manual fallback, no reusable passwords by email. [Integrated contract](20_IDENTITY_INTEGRATION_PROFILE_CONTRACT.md) and [account email](19_ACCOUNT_EMAIL_CONTRACT.md).
