# Parallel execution and vertical slice boundaries

Adapted from VSPH Leads. One coherent slice per owner across UI/server/data/tests only as necessary; no claim PR.

- Inspect main, worktrees, PRs and actual teammate intent. Use isolated branches/worktrees. Shared-file writer is a coordination slot, not permanent role.
- Only one active writer to manifests/lockfiles, shared config, route registry, global styles, auth contracts or CI. Serialize actual shared edits; feature-local work against agreed contracts.
- Prefer additive typed contracts. Do not invent plugin loaders or duplicate access rules. Missing prerequisite blocks/splits scope rather than prompting shortcut.
- Auth/grant changes: verify positive and denied paths; review security/rollback; retain product auth. No live route modification without approval.
- Before merge sync exact base, review actual tests and combined results, preserve other work. No force-push/auto merge.
- Claim, verification, review and closure in one ticket PR; no standalone claim/status PR. Human review distinct from agent self-review.

See [tracker](README.md), [template](TEMPLATE.md), [engineering](../../ENGINEERING.md), [architecture](../05_architecture.md).
