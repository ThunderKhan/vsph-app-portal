# Login skill installation and review

Review target: exact source [55352b5](https://github.com/ThunderKhan/vsph-app-portal/commit/55352b5557caeb496de264f212b168d4367b7b8d), included unchanged in [be7ef35](https://github.com/ThunderKhan/vsph-app-portal/commit/be7ef35f85f02c8258f47052a1889a60a98680ac). This is a **design preview**; no real portal authentication or session exists.

## Installed, pinned, provenance-tracked

| Skill | Source revision | License |
| --- | --- | --- |
| [web-form-password-fields](../.agents/skills/06-frontend/web-form-password-fields/SKILL.md) | [therealvandad/claude-web-skills@a0ccbe5](https://github.com/therealvandad/claude-web-skills/tree/a0ccbe54f8bebfbd65e2cea7874910c01c3cd2a2) | [MIT](../.agents/sources/therealvandad/claude-web-skills/LICENSE) |
| [ux-login-signup](../.agents/skills/05-ui-ux/ux-login-signup/SKILL.md) | [uxcel-lab/product-skills@5007cd0](https://github.com/uxcel-lab/product-skills/tree/5007cd0241ccaa51ae2e4681f9618912dc10e239) | [MIT](../.agents/sources/uxcel-lab/product-skills/LICENSE) |
| [ux-inputs-and-forms](../.agents/skills/05-ui-ux/ux-inputs-and-forms/SKILL.md) | Same | MIT |
| [ux-error-recovery](../.agents/skills/05-ui-ux/ux-error-recovery/SKILL.md) | Same | MIT |
| [ux-heuristics-audit](../.agents/skills/05-ui-ux/ux-heuristics-audit/SKILL.md) | Same | MIT |
| [login-flow](../.agents/skills/05-ui-ux/login-flow/SKILL.md), [checklist](../.agents/skills/05-ui-ux/login-flow/references/checklist.md), [example](../.agents/skills/05-ui-ux/login-flow/example.html) | [nexu-io/open-design@aab2390](https://github.com/nexu-io/open-design/tree/aab2390249f4ec90277dee0da01fb5d39ab9d695) | [Apache-2.0](../.agents/sources/nexu-io/open-design/LICENSE) |

No upstream NOTICE was present in the inspected source roots. The corresponding LICENSE files and exact source file contents are retained. Optional Uxcel audit handoffs are not required dependencies and are not recursively imported. Uxcel's referenced orchestration-policy.md is not present at the pinned source; follow local AGENTS and scoped existing accessibility/microcopy/security audits, not missing policy or hypothetical automation. The OpenDesign example is reference-only, not application code. Existing vendor library and Better Microcopy remain unchanged apart from additive catalog/provenance metadata.

[UX Patterns for Developers](https://github.com/thedaviddias/ux-patterns-for-developers) has a noncommercial restriction; no material from that repository is copied into this commercial workspace. General independently understood UX principles can be used without copying restricted content.

## Applied review — findings

| Area | Current preview assessment |
| --- | --- |
| Password input | Visible label, password masking, explicit accessible show/hide toggle, correct button type, local state. No strength meter or confirm-password field because those belong to registration/change-password. Production autocomplete tokens deferred; preview deliberately does not encourage storing real credentials. |
| Login and form | Two minimal fields, explicit fictional-credential hint, native required/email validation, primary action, matched brand and accessible focus. No unimplemented account creation, password reset, social sign-in, SSO or remember-me options. |
| Error recovery | Local truthful feedback indicates sign-in unavailable and nothing was sent. No fake network loading, successful login, retry guarantee or backend failure. Any real authentication error recovery belongs to TCT-002. |
| Heuristics | Visible feedback, predictable action, clear labels, consistent brand conventions, no fake grants or flows. Access help directs to administrator. Minimal layout preserves the supplied design. |
| Mobile login flow | One-column mobile layout, labels, touch-friendly controls, password visibility, keyboard/focus, no horizontal overflow. Desktop/mobile acceptance at five responsive widths, independent QA at additional sizes. No phone/SMS or social controls without an approved identity contract. |

Evidence: independent source-matched browser test for 55352b5 passed, including focus, contrast, native validation, password toggle, viewport/motion and zero storage/session/submissions. Combined baseline locked npm install, typecheck and build passed. The combined baseline's repeat browser run was unavailable because its local Chromium wrapper was missing the executable, not a failed assertion. No frontend files are changed by this follow-up.

**Decision:** current preview meets the applicable core guidance. No immediate mandatory visual change found; preserve UI pending the user's requested design directions. Real password-manager integration, authentication, reset, cancellation/failure states, application grants and target authorization remain gated by TCT-002 and TCT-003; no live route changes.

See [TCT tracker](tickets/README.md), [Security](12_SECURITY.md), [design](06_design.md) and [VSPH DESIGN](../DESIGN.md).
