# TCT-001 — Branded login UI

- Milestone / track: Initial portal experience
- Status: IN_REVIEW (combined branch; independent checks passed, human review pending)
- Owner: Coordinated frontend work
- Blocked by: None
- Suggested parallel partner: Documentation foundation
- Shared-file writer: Slot required for scaffold

## Outcome
Responsive branded login page matching reference composition and VSPH Leads design/assets, no fake auth.

## Write boundary
Frontend UI, manifests, assets and root DESIGN.md. No invented backend/identity or live route changes. Coordinated docs and implementation branches combined for review; scope otherwise unchanged.

## Acceptance and verification
- [x] Desktop/mobile visual review, VSPH logo/favicon, appropriate copy.
- [x] Labels/keyboard/focus/validation, no fake auth or credential storage/transmission.
- [x] Locked build, type/lint/test where available and browser screenshots.
- [ ] Exact tested revision and human acceptance in implementation PR.

## Evidence and handoff
Reviewed frontend revision: [55352b5](https://github.com/ThunderKhan/vsph-app-portal/commit/55352b5557caeb496de264f212b168d4367b7b8d). Combined tree preserves exact frontend, DESIGN.md and README.md. Locked npm ci, TypeScript check and Vite production build passed. Independent real browser acceptance on this exact frontend passed at five desktop/tablet/mobile sizes: VSPH artwork/favicon, focus, native validation, 3:1 field contrast, reduced motion, squircle fallback; no credential transmission, persistence or session. An initial local browser rerun on the combined tree could not launch the system Chromium wrapper; this is an environment limitation, not an app assertion failure. Human acceptance and merge remain pending; no live identity/deployment exercised. See [workflow](README.md), [parallel rules](PARALLEL.md).
