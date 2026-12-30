# TCT-003 — Permission-aware application launch

- Milestone / track: Authorized app launcher
- Status: BLOCKED
- Owner: Unassigned
- Blocked by: TCT-002 and approved grant source/policy
- Shared-file writer: Slot required

## Outcome
Authenticated user sees only trusted granted CRM/LMS cards and can launch allowed destinations.

## Write boundary
Portal grant evaluator, display-safe app metadata and UI only. No direct authorization bypass, shared tokens or unapproved routes.

## Acceptance and verification
- [ ] Server computes grants, denies missing/unknown/failed policy.
- [ ] Responsive accessible grid, zero-grant contact admin state and truthful errors.
- [ ] Fixed links; CRM/LMS direct routes independently protected.
- [ ] Negative access/cross-user tests, exact revision evidence and human review.

See [security](../12_SECURITY.md), [workflow](README.md).
