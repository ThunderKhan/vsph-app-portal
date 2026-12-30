# MVP — Scope and release stages

**Current directed deliverable:** Branded, responsive login UI following supplied composition. Validate input locally and explain sign-in is unavailable until approved integration; no fake success. The UI is a demonstration until backed by real authentication.

**Proposed subsequent deliverables:**
1. Select identity/session mechanism and prove sign-in, sign-out and expiry with approved test identities.
2. Evaluate per-app grants on server, deny by default; show CRM/LMS cards only to granted users. Show a zero-grants state with administrator contact guidance.
3. Link to fixed canonical product entry URLs; each product independently enforces its existing login and permissions.
4. Verify mobile/keyboard interaction, protected paths, failures, absence of regressions, rollback/release decision.

Out of scope: changing CRM/LMS auth, creating accounts, unapproved Google login, replacing live root launcher or DNS now, shared SSO claims, fake metrics/recent activity/search, speculative products, paid services, real user data in previews.
