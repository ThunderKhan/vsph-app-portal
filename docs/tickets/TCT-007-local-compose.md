# TCT-007 — Local Docker Compose

- Status: REVIEW (local checks passed; real hosted Docker Compose acceptance pending)
- Scope: root local-only Compose, private service configuration, first-start bootstrap.
- Requires: existing tested portal management review. No production, CRM/LMS, or main-branch change.

## Acceptance

- [ ] Root `docker compose up --build -d` starts a standalone portal on loopback port 5173 after one-time ignored environment initialization.
- [x] MariaDB is private, dedicated, persistent. API is private, frontend same-origin proxy preserves strict host/origin/CSRF. Health-gated Prisma migrations and bootstrap before backend.
- [x] Strong initial owner password from private environment; no secrets committed, printed, or copied into images. Existing nonempty user table never re-seeded or overwritten.
- [ ] Full hosted real Docker browser sign-in and management mutation; down/up/rebuild persistence and changed-bootstrap no-op. Do not claim Docker execution until completed.
- [x] Manual database/container not removed or automatically reused. Safe documented optional empty-target import; local Docker Desktop commands and troubleshooting.

## Evidence

Verified locally against fresh, disposable resources:
- PASS: Compose YAML/topology invariants (only frontend publishes 127.0.0.1:5173; database isolated; persistent named volume; exact health prerequisites; no bootstrap password in backend env); exact Nginx config syntax using official checksum-verified Debian Nginx 1.26.3.
- PASS: independent genuine MariaDB 11.8.9 cold database, migrations, 4/4 bootstrap tests including concurrent once-only creation, invalid/production rejection, actual owner sign-in, restart/session retention, no schema drift; separate independent browser/database stop/start verification preserves owner password changes, organizations, users, grants, sessions and launch history with changed bootstrap settings.
- PASS: native actual Nginx + built portal + isolated real MariaDB, health endpoint, actual login, exact Host/Origin rejection and CSRF, same-origin cookie, direct SPA link and organization mutation. The proxy test substitutes local listen/root/upstream address because Docker runtime/DNS are unavailable in the local executor; the unchanged Nginx server snippet separately passed syntax validation.
- HOSTED PASS: [run 52749996258](https://github.com/ThunderKhan/vsph-app-portal/actions/runs/52749996258) passed PowerShell initialization, actual Docker Compose config/cold build, browser login and management mutation, private ports and Host/Origin guards, down/up rebuild and retention of previous owner password, session and organization despite changed bootstrap values. Full backend suite 31/31. Follow-up local localhost-cookie allowance regression is tracked separately in the same hosted smoke workflow. [Local Compose guide](../16_LOCAL_COMPOSE.md). Production deployment and main merge are outside this ticket.
