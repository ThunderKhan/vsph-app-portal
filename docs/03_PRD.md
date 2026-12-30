# Product Requirements — VSPH App Portal

One branded shared /login serves superadmin, reserved admin and ordinary users. Existing VSPH composition, marks, accessibility and responsive behavior remain intact.

## Signed out
- Show work email, password, local visibility toggle, remember-me control and sign-in. Use actual authentication status; generic failure, meaningful retry, no simulated success or leaked account existence.
- Session expiry returns to sign-in, logout revokes session. Do not offer identity/reset/registration mechanisms that are not implemented.

## Signed in
- Canonical /dashboard after sign-in, Your apps cards, Show all /apps and current allowed sidebar links; original VSPH banner adapted from supplied layout reference. No top ribbon; default collapsed sidebar; General For you/Recent/All apps/Settings, Applications actual permitted apps, footer Profile/Logout only. /settings contains local shortcut reference only; no Help or fake settings. Sidebar search only permitted apps (Ctrl+K expands/focuses, Ctrl+Shift+S toggles if browser dispatches). Welcome and Your apps cards based only on current server-side authorization. Superadmin sees all active registered apps; normal user sees exclusively explicitly granted apps. Admin is reserved and receives no implicit privileges or administrative rights.
- Zero-grants is valid; show contact administrator. Failure/unavailable policy denies access, not an empty success masquerading as authorization.
- Frequently visited reflects actual authorized portal launch events only, scoped to current account and grants. /recent sorts current authorized last launches. No product activity, fabricated organizations or unrelated widgets.
- Fixed CRM/LMS entry destinations and independent product authentication. Portal access is not SSO or a grant of product-level privileges.

Metrics: real successful/failed sign-in and authorized/denied launch observed through tested behavior, not screenshots alone. See [auth/access contract](08_AUTH_ACCESS_CONTRACT.md).
