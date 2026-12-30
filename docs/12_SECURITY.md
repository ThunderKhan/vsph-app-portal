# Security and privacy

- Login is presentation-only until a trusted approved identity integration exists. Never create fake sessions or store user input as credentials.
- Deny-by-default grants enforced server-side. Hiding cards is never authorization. CRM/LMS independently validate users/sessions/resource permissions for direct requests.
- Explicit allowlisted launch URLs only; no arbitrary redirect, token in URL, shared password, relaxed CORS/CSRF or unapproved SSO.
- Future server handles session expiry/revocation, secure cookies, HTTPS, CSRF, rate limiting and non-enumerating sign-in errors as applicable. Review actual identity system before selecting details.
- Public repo: no real credentials, company/account data, private operational values/logs. Synthetic fixtures; assess vendor licenses and scripts before use.
- No changes to live Cloudflare/Render, CRM/LMS repos, domains, access rules, roles or accounts without specific authorization and verification. Test denial/failure behavior.
