# TCT-002 — Real identity and session contract

- Milestone / track: Authentication
- Status: BLOCKED
- Owner: Unassigned
- Blocked by: Approved identity/session mechanism and directed scope
- Shared-file writer: Slot required

## Outcome
Approved test identity signs in/out; invalid or expired/revoked session fails safely.

## Write boundary
Approved identity/session integration with UI/tests only. No CRM/LMS auth changes or speculative SSO.

## Acceptance and verification
- [ ] Authorized contract/threat model documented.
- [ ] Success, wrong credentials, expired/revoked session, logout, CSRF/rate-limit as applicable.
- [ ] No logging or browser storage of passwords/fake success.
- [ ] Tested revision, required human review and handoff.

See [security](../12_SECURITY.md), [decisions](../14_DECISIONS.md), [workflow](README.md).
