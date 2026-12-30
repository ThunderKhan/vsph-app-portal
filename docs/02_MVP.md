# MVP — Scope and release stages

**Current directed deliverables:** real portal identity/session and app authorization baseline; authenticated /dashboard and /apps, genuine frequent/recent portal launches, Profile/Logout and honest Settings shortcut reference. Retain the branded and responsive VSPH login composition from the reviewed UI. No fake successful login.

1. Prove sign-in, sign-out, bounded session expiry/revocation with synthetic portal identities.
2. Server grants: superadmin all active registered apps; admin reserved with no implicit privileges; ordinary user only explicitly granted active apps, including zero.
3. Link to validated canonical same-origin product entry paths; each product independently enforces its existing login and permissions. No shared credentials or implied SSO.
4. Reference-adapted VSPH dashboard, real per-account launch history, collapsible/mobile navigation and profile; no broader Settings controls, organization switcher or fabricated activity.
5. Real superadmin-only management: portal users, organizations, membership, app availability, safe registry entries and explicit scoped/direct grants; required first password change. No email or downstream product provisioning.
6. Establish scoped negative tests, mobile/keyboard interaction, protected paths/failures, and operator provisioning/configuration checks. Release needs independent review and separately authorized deploy.

Out of scope: changing CRM/LMS auth, acting on live customer accounts during local development, unapproved Google login, replacing live root routes/DNS, shared SSO claims, paid services, real user data in test/preview and speculative role delegation. See [auth/access contract](08_AUTH_ACCESS_CONTRACT.md).
