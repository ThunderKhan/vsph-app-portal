# TCT — VSPH App Portal ticket tracker

VSPH Leads convention: one ticket, one implementation PR, one observable outcome. No separate claim/status/closure PRs or duplicate GitHub issues. Directed scope authorizes work; backlog is proposed, not blanket approval.

1. Read [STATE](../../STATE.md), [engineering](../../ENGINEERING.md), [START](../../START.md), selected ticket and prerequisites.
2. Select eligible OPEN work, coordinate write intent; branch from reviewed main (tct/TCT-001-login-ui or coordinator's assigned branch). Use [parallel rules](PARALLEL.md).
3. Minimum vertical slice; verify observable behavior and record owner, branch, revision, checks/review in same PR.
4. Human maintainer integrates accepted work; DONE (on merge) only with evidence. No force push or unauthorized deploy. Routine state in ticket/PR.
5. Next ticket requires directed scope and actual merged blockers.

States: OPEN, IN_PROGRESS (optional), IN_REVIEW, DONE (on merge)/DONE, BLOCKED, DEFERRED. Owner unassigned until coordinated claim. Never reuse IDs.

| Ticket / outcome | Actual blockers | Shared writer |
| --- | --- | --- |
| [TCT-001 — Branded login UI](TCT-001-login-ui.md) | None; directed separate implementation | Slot |
| [TCT-002 — Real identity and session contract](TCT-002-identity-session.md) | Owner-approved identity decision; TCT-001 if reusing UI | Slot |
| [TCT-003 — Permission-aware application launch](TCT-003-app-grants.md) | TCT-002, approved grant policy | Slot |
| [TCT-004 — Verified protected launcher and rollout readiness](TCT-004-release-gate.md) | TCT-002, TCT-003 | Slot |

No production deployment follows from ticket backlog. See [template](TEMPLATE.md), [parallel rules](PARALLEL.md), [MVP](../02_MVP.md) and [decisions](../14_DECISIONS.md).
