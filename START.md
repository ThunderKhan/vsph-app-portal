# START — Agent Session Bootstrap

1. Verify repository, branch, HEAD, working tree, origin/upstream, existing PRs and scope. Read [AGENTS](AGENTS.md), [ENGINEERING](ENGINEERING.md), [STATE](STATE.md), [index](docs/01_INDEX.md), [TCT tracker](docs/tickets/README.md), [parallel rules](docs/tickets/PARALLEL.md) and selected ticket.
2. Read relevant approved specs, actual manifests and contracts. For UI read [brand](DESIGN.md) and [UX](docs/06_design.md); for identity read [security](docs/12_SECURITY.md) and [decisions](docs/14_DECISIONS.md). No production until explicit release approval.
3. Inspect [catalog](.agents/skills-catalog.md), [integration guide](docs/AGENT_INFRASTRUCTURE.md) and relevant SKILL.md. Do not automatically install or execute vendor scripts. Before completion read [verification-before-completion](.agents/skills/09-engineering/verification-before-completion/SKILL.md).
4. Narrow vertical scope on isolated branch, test observable behavior and actual locked build. Keep real systems untouched absent specific approval. No fake login, grants or demo claims. One implementation PR per ticket.
5. Report branch/commit, paths, acceptance evidence, actual checks, risks and review. Human acceptance/merge is distinct from agent review. Don't claim success from compile only.
