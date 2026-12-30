# Technical Requirements — Portal

Initial UI: React + Vite + TypeScript under frontend/; actual lockfile and scripts govern commands. Reuse VSPH design assets/provenance. Validate inputs at meaningful seams; no hidden browser storage of credentials or simulated authentication. Local preview first.

Proposed integration contracts (not implemented):
- Trusted portal server verifies approved identities and sessions. Use opaque/signed session identifiers with secure cookie handling where applicable; never expose reusable credentials.
- Server derives permitted app keys from explicit grants. Client consumes authorized display-safe metadata only; no role inference from URL, local storage or client claims.
- Canonical destination allowlist maps app keys to existing product URLs; reject arbitrary redirect targets. CRM/LMS retain independent sign-in and authorization boundaries.
- Document failure/expiry/logout states, response schemes, security controls, identity source and owner decision before coding. No undocumented cross-product credential exchange.

Test UI build and browser behavior; for future identity, invalid/expired/revoked sessions, unauthorized grants/direct paths, sign-out and cross-user isolation.
