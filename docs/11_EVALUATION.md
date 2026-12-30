# Verification and release gates

| Area | Required evidence |
| --- | --- |
| Docs | Links, truthful statuses, scope/provenance |
| UI | Locked install, actual typecheck/lint/build, desktop/mobile, keyboard/failure handling |
| Preview | No successful login, credentials persisted, token or unauthorized network requests |
| Identity (future) | Valid approved test login, wrong/expired/revoked credentials, logout, failure/retry |
| Grants | Allowed/denied app and direct URL, zero grant/unavailable policy, cross-user isolation |
| Routing | Fixed launch destinations, no open redirects; independent CRM/LMS auth |
| Release | Owner approval, exact CI/review, controlled deploy, rollback/integration checks |

Use synthetic data unless specific integration authorized. Report PASS/FAIL/BLOCKED/NOT RUN separately. Build success does not establish identity or production acceptance. High-risk changes require human review or explicit documented narrow risk acceptance.
