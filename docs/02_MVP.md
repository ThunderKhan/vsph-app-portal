# MVP — Scope and release stages

**Current directed deliverables:** real portal identity/session and app authorization baseline; authenticated /dashboard and /apps, genuine frequent/recent portal launches, Profile/Logout, current-user profile and Settings appearance/shortcut reference. Retain the branded and responsive VSPH login composition from the reviewed UI. No fake successful login.

1. Prove sign-in, sign-out, bounded session expiry/revocation with synthetic portal identities.
2. Server grants: superadmin all active registered apps; admin reserved with no implicit privileges; ordinary user only explicitly granted active apps, including zero.
3. Link to validated canonical same-origin product entry paths; each product independently enforces its existing login and permissions. Native routes remain default, with separately configured, exact mapped CRM/LMS SSO only under TCT-012. No shared credentials or implicit native identity.
4. Reference-adapted VSPH dashboard, real per-account launch history, collapsible/mobile navigation and profile; browser-local System/Light/Dark and actual per-launch organization choice when several verified SSO contexts exist; no global fake organization switcher or fabricated activity.
5. Real superadmin-only management: portal users, organizations, membership, app availability, safe registry entries and explicit scoped/direct grants; required first password change. Manual local temporary credential or explicit configured invitation/reset email; no automated downstream product provisioning.
6. Establish scoped negative tests, mobile/keyboard interaction, protected paths/failures, and operator provisioning/configuration checks. Release needs independent review and separately authorized deploy.

Out of scope: replacing independent CRM/LMS native password auth, acting on live customer accounts during local development, implicit cross-product provisioning/privilege transfer, unapproved Google login, replacing live root routes/DNS, paid services, real user data in test/preview and speculative role delegation. TCT-012 explicitly authorizes only the reviewed additive product bridge, default organization, own-profile/email flows and appearance. See [auth/access contract](08_AUTH_ACCESS_CONTRACT.md).
