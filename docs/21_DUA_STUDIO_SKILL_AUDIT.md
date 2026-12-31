# VSPH App Portal — 256-skill sequential review

**Source:** ThunderKhan/dua-studio, main skill tree `c2fc3c756c7ecfb97a51db1412050cfadb475b69`. **Target baseline:** ThunderKhan/vsph-app-portal review branch `feat/portal-compose` commit `b79a0aeedfb4a2496bab714415c6a1b1db91db13`, tree `8bfcf637e5f255d91316d38669dad430c87e7bd6`.

Six GPT-6.2 Astra Ultra reviewers individually claimed the 256 exact skill entrypoints in numbered category order. 218 entrypoints were byte-identical to existing portal copies; 38 were retrieved from the Dua Studio source. Each review considered portal applicability, inspected the relevant implementation or documentation, and recorded bounded evidence. Applicable findings were reconciled on the portal review branch. The Dua Studio repository was not modified.

## Results

| Disposition | Count | Meaning |
|---|---:|---|
| Fix | 45 | Proposed and reconciled a relevant improvement; overlapping fixes count once in the final implementation. |
| Pass | 60 | Applicable guidance inspected, no new change warranted. |
| Partial | 66 | Relevant subset reviewed; unavailable tooling, external action or scope limits explicitly recorded. |
| Not applicable | 85 | The skill targets an unrelated platform, artifact, service or workflow; no forced change. |
| Total | 256 | Every entrypoint accounted for. |

The ledger is **not** a universal certification, a production security assessment, or a claim that 256 different code changes were necessary. No external service, live email, production data, deployment, or upstream merge was required. Source review, isolated browser examples and full-suite verification are distinguished below.

## Integration summary

- Reconciled design/brand authority, portal-specific design extraction, token duplication and layout rules.
- Preserved approved UI while improving touch inputs, email error announcements, icon alignment, menu motion, theme changes, scroll containment and number alignment.
- Improved account and catalog microcopy, export status announcements, and typed organization mark inputs.
- Reduced initial JavaScript by deferring privileged page modules; authorization still depends on the current server-verified session. Independently verified role gates and recovery.
- Indexed export association counts once, bounded startup table probes, corrected malformed representation response codes, and hardened test harnesses.
- Added explicit read-only verification workflow coverage, pinned browser tooling, static-document security headers, and limited OpenAPI and accessibility documentation.
- Duplicate findings (004/007, 021/035, 042/046, 208 and the root CI trigger) were reconciled, not applied twice; 082 consolidates an existing selector without claiming a visible defect.

## Integrated verification

- Fresh isolated MariaDB 11.8: nine migrations applied; 53/53 backend tests passed; Prisma schema comparison reported no difference.
- Production frontend TypeScript/Vite build passed. Initial entry was 324.96 kB raw / 95.11 kB gzip (baseline about 489 kB raw / 139 kB gzip); deferred administration and audit modules remain separate.
- Standalone browser regression passed role-gated chunk fetching, delayed navigation, focus, role demotion, failed import, reload recovery and permitted navigation.
- Both generated route-boundary tests and six focused Python verification-harness tests passed.
- Integrated management browser regression passed 23 checkpoints against a distinct fresh MariaDB, covering profile, theme, organization and app CRUD, account access, filtered and selected exports, bulk operations, audit, actor switching, and mobile layout.
- Full login/dashboard browser regression passed on another fresh MariaDB: negative auth, role isolation and authorized launch, history, cross-tab actor changes, search, logout, keyboard and responsive layout, approved artwork, pending email copy, and no unexpected writes or external requests.
- Initial hosted auth regression exposed a viewport-change/shortcut race: Ctrl+K could focus an old desktop input that the new mobile render then unmounted. Two independent delayed media-query reproductions confirmed it. The correction reconciles the actual breakpoint before opening search and focuses the committed layout. A deterministic resize-and-one-shortcut browser assertion covers both directions.
- The next hosted run passed the breakpoint assertion but revealed a separate test timing issue at the sidebar logo: the accessible control state commits before the intended transition makes the logo fully visible. Reproduced with normal Chromium CSS; strengthened the test to await full unclipped logo, opacity, settled geometry and committed breakpoint instead of fixed sleeps. The full local real-backend suite passed again; the product bundle was unchanged by this test-only correction.
- Hosted Docker and full hosted gate results are verified against the published commit separately; local browser tests never contact production.

## Review ledger


### 01-design

**001. algorithmic-art** — NOT APPLICABLE · source blob `73da2a54474ac15c2e05073cc8876b81ff1971a6`
  - Evidence: This skill creates a stand-alone interactive p5 art viewer with parameter/seed navigation and fixed external branding. The portal is a task-oriented launcher; Dashboard.tsx and frontend/public/branding/vsph-dashboard-banner.webp already use the approved scene, AdminEmptyIllustration.tsx uses lightweight native SVG, and AccountAvatar.tsx uses locally seeded Notionists. There is no generative gallery or art-editor surface.
  - Verification: Inspected actual routes, static branded assets, frontend manifest and illustration code. No HTML viewer, CDN, or runtime dependency added.

**002. banner-design** — PASS · source blob `79fa5ee1884ce1b9f76627a1bea073d3dd67ee7b`
  - Evidence: Dashboard.tsx Welcome renders a single View all apps CTA, real date, accessible heading, decorative WebP with matching 800x286 intrinsic dimensions (Pillow). With the exact portal CSS on a representative Welcome fixture, Chromium measured CTA 44px at 320, 375 and 1024 touch widths in light and dark, and 36px desktop fine-pointer at 1600; contain sizing preserves the approved artwork. Not an ad or print campaign.

**003. brand-guidelines** — NOT APPLICABLE · source blob `47c72c607bdb5dd81bdea5de2b5e4f3992a5fd59`
  - Evidence: Anthropic's fixed Poppins/Lora and #d97757 brand styling would conflict with the portal's approved VSPH navy #00255A, core blue #0069C8 and Inter/Arial in DESIGN.md. The portal's own theme.css and login/admin surfaces should not be rebranded to Anthropic; no branded slide deck or third-party co-branding is requested.

**004. brand** — FIX · source blob `3eddf309084e6c4493fa19a6b31e755703ba5e86`
  - Evidence: The root design guide (AGENTS.md task entry point) prescribed VSPH Leads Tabler icons, lead statuses and layout that conflict with the portal’s actual Phosphor, theme, marks and approved UX. Added a portal precedence note linked to the authoritative contract and five local asset/style paths. Compared login/email assets, sidebar, seeded organization and registry marks; verified each new link resolves and git diff --check passes. Did not modify the visual identity or user-facing layout.

**005. canvas-design** — NOT APPLICABLE · source blob `9f63fee82de84cd4230e1d0e322247b61eb4c94c`
  - Evidence: The SKILL.md deliverable is a standalone art manifesto and PDF/PNG poster. Checked DESIGN.md, the branding asset directory (approved WebP banner and login illustration, SVG app marks), and the admin audit workflow. The print/export is structured administrative data, not an art canvas. No requested new poster or missing visual artifact; replacing brand assets or exporting decorative art would not improve the portal.

**006. code-to-design** — NOT APPLICABLE · source blob `c70c6f99ea2f77e93acb6e01193b5f0e810c9c76`
  - Evidence: The target is the deployed-in-Docker React/Vite app, not an import to Stitch. Its source design system is already DESIGN.md; no target Stitch project or authorized upload of authenticated screens was requested.
  - Verification: Checked frontend/package.json (Vite), DESIGN.md, and repository root for Stitch setup; no portal screenshots or private data exported.

**007. design-md** — FIX · source blob `c29a0feb9c06c2fb48dc9114988382e06b1f9d9b`
  - Scope: The portal inherits DESIGN.md from Leads, including a sticky header contrary to the actual sidebar-only app. Added a scoped portal section, not a fictional Stitch project.
  - Evidence: Compared source login, shell, administration, account, light/dark token sheets and docs/06_design.md; verified four dark hex values, all three doc links and git apply --check. No external Stitch project or runtime edit.

**008. design-system** — FIX · source blob `804e553325fedc49dd7e75c30c6cffeebaa6650b`
  - Evidence: Mapped repeated dashboard component color constants (text, muted, active, border, light surface) to the existing semantic theme tokens; dark surface remains intentionally distinct. Settings, login, audit and admin share the same root theme, while the dashboard previously required four duplicate dark overrides to avoid stale colors. No new design system or slide dependencies.
  - Verification: Actual local local Chromium loaded original and modified styles: six computed dashboard color properties matched per mode in light and dark. git diff --check and py_compile for extended profile browser regression passed. Full DB-backed suite not run by this worker.

**009. design** — PASS · source blob `56d809dd879986f505c6ee98d69860bdeb955faf`
  - Evidence: Checked the routing guide against the app's actual assets, icons and design tokens: frontend/public/branding contains VSPH assets, OrganizationMark.tsx reuses the favicon for VSPH and stable local SVGs otherwise, Dashboard.tsx uses the shared Phosphor family, and theme.css scopes theme values. DESIGN.md provides brand guidance. No fresh logo, social collateral or paid generation is appropriate to a review of the existing approved UI.

**010. enhance-prompt** — NOT APPLICABLE · source blob `04aec68becde63e5c1ea14a36c2a9ed51cedc056`
  - Evidence: Design guidelines exist in DESIGN.md. The actual frontend is JSX/CSS (frontend/src/App.tsx, Dashboard.tsx and portal-routes.ts); source and frontend/package.json have no Stitch integration. This is a working-application audit, not a request for a generated Stitch prompt, so no external submission or changes.

**011. extract-design-md** — FIX · source blob `94228a67b62d35afe52b157a6deccfb8d4d9d610`
  - Evidence: Repository-root DESIGN.md documents inherited VSPH Leads Discover/OMEGA behavior and a Tabler scheme, while the actual React/Vite portal uses Phosphor, its own sidebar geometry, routes and themes. Added .stitch/DESIGN.md, a separate extraction of shipped portal styling, colors, responsive states, controls and safe usage. Checked all ten YAML colors, five source links, four responsive breakpoints and git diff --check against actual CSS/source. No external upload or changes to runtime behavior.

**012. figma-designer** — NOT APPLICABLE · source blob `d9aba588919e3dccee89355df8fa8501c2e92eae`
  - Evidence: The skill governs editing Foundations, Screens and Component frames, variable bindings and auto-layout inside a Figma file. No .fig artifact or Figma design-system connection is part of the portal runtime/review input. DESIGN.md and the React/CSS components are the source of truth. The repository already uses Phosphor as specified; did not create an unrelated Figma document or replace brand tokens with a third-party system.

**013. frontend-design** — PASS · source blob `a5333457c414d20d625f307df945842c0952ecc3`
  - Evidence: Compared frontend actions and hierarchy across authentication, dashboard, administration, profile and audit pages against the explicit visual brief. Dashboard uses a local VSPH banner, distinct CRM/LMS product marks, real scoped launch history; AdminEmptyIllustration has an organization pediment rather than a generic metrics hero. dashboard.css and admin.css scope focus and reduced-motion rules, and the established Inter/Arial fallback and System/Light/Dark fixtures take precedence over a new typeface or a sales redesign. Code/asset review only; no new screenshot claim.

**014. generate-design** — NOT APPLICABLE · source blob `f434ad1bf052508d9668508e12250377166fe7d0`
  - Evidence: Stitch screen-generation/edit/variant workflow only. No .stitch project, screen IDs or generated Stitch output in the portal; git-tracked app surfaces are React components in frontend/src and DESIGN.md, so no external screen generation or redundant variant work was done.

**015. hue** — NOT APPLICABLE · source blob `3dc68827a9aad57fb82b6a44ab264fa518bb27d9`
  - Evidence: Hue generates and installs a new reusable design-language skill/preview. This task audits an existing web app, not a new skill; inspected frontend/src/theme.css, the existing VSPH DESIGN.md and brand assets. The approved application already has its own light/dark palette, Phosphor set and responsive surfaces; creating global assistant skills or fake brand mockups has no application fix.

**016. landing-page-design** — PARTIAL · source blob `519a6f2cd6c942c2fb36a906b8ef7d11f78ba6d1`
  - Evidence: Landing traits that transfer: the login gives one clear primary Sign in action, uses a VSPH illustration with decorative alt and a branded favicon, and links validation errors to each field. Dashboard navigation is a deliberately sidebar-only app layout. No marketing conversion funnel, FAQs, invented proof or public indexing is appropriate; explicit visual requirements take precedence over the generic font/navigation prescription.
  - Verification: Checked frontend/index.html robots/title/favicon, App.tsx sign-in/validation and portal-routes.ts; retained existing approved Inter and Phosphor design.

**017. layout-composition** — PASS · source blob `1425fd74cb3ee3b4ab3f0272b019706c9115652f`
  - Evidence: Built production frontend (TypeScript and Vite passed). Exercised login, recovery, dashboard, app catalog, profile, settings, administration, user detail and audit views in Chromium with strictly local synthetic API fixtures. Verified document-width containment at 375 and 768px for 12 routes and at 1440px for login, recovery, dashboard, catalog and profile; viewed fresh dashboard screenshots at all three widths. Content grids stack, forms wrap, and users table remains independently horizontally scrollable rather than forcing page overflow. Kept approved sidebar/drawer and empty-state designs.

**018. manage-design-system** — NOT APPLICABLE · source blob `d45bef7b8c8bd0e1120244c39c0189db787c23b2`
  - Evidence: Requires a Stitch project and screen IDs; its create, update and apply operations target remotely stored Stitch designs. Checked README, portal design docs and frontend/package.json: active asset pipeline is local React/CSS, no Stitch-managed source or approved external design project. No remote operation or source edit warranted.

**019. theme-factory** — NOT APPLICABLE · source blob `90dfceaf2ecdc191a4dcfb0069768a9560638998`
  - Evidence: Checked the actual palette and mode implementation in DESIGN.md, frontend/src/theme.css and PortalTheme.tsx. Portal uses approved VSPH colors with System, Light and Dark; no deck or other artifact was requested for a replacement Theme Factory preset. Keeping the existing identity is intentional.

**020. ui-styling** — PARTIAL · source blob `b5a9acb9643e10b3629c0b9cac7e616c1080b597`
  - Scope: Kept the explicitly chosen non-Radix controls and local CSS, rather than migrating themes or duplicating a library. Portable guidance on dark mode, forms and keyboard menus is implemented; live screen-reader checks not run here.
  - Evidence: frontend/package.json, PortalTheme.tsx and CSS token overrides, dashboard and account styles, feedback/error states, LaunchContextDialog native labelled dialog, AdminBulkStatus focus and menuitem keyboard handling, admin and dashboard reduced-motion/focus rules inspected.

**021. ui-ux-pro-max** — FIX · source blob `e6cfdd50ec8cbf6855d27ee5446424378ea6a416`
  - Evidence: Reviewed focus, modal behavior, semantic labels, dark tokens, breakpoint rules, and priority UX references. Admin toolbar/filter text was fixed at 14px on touch devices while login inputs use 16px. Patched touch inputs on all admin/audit views; retained desktop 14px. Chromium with actual portal CSS measured both text fields 16px at 320, 375 and 1024 touch widths and 14px at desktop 1600, in both light/dark themes; full-stack browser regression updated.


### 02-anti-slop

**022. anti-ui-slop** — PASS · source blob `81761062c1e482ddc7ea30e4f4e250ef67b73c0e`
  - Evidence: Loaded audit, operate and craft playbooks; traced no-grant, loading/error/retry, populated tables and empty-list states in Dashboard.tsx, AuditLog.tsx and Administration.tsx. Built exact-tree frontend with npm run build then rendered a synthetic zero-grant account in Chromium at 390 and 1440px on /dashboard, /apps, /recent, /profile and /settings. All ten visits produced the right task headings and honest empty/disabled copy; no document overflow or uncaught page errors. No external UI service was used; no new styling was justified.

**023. charles-polish** — PARTIAL · source blob `c35ed5463f1623c5b8ddd7b93c642a88259d5e5a`
  - Evidence: Built the checked-out React portal and rendered its real login route with an anonymous synthetic session in Chromium at 390px/dark/reduced motion and 1440px/light/default motion. Verified 44px remember and recovery hit areas, no horizontal overflow, checkbox keyboard activation and two explicit validation errors with focus on Email; sampled five checkbox frames per configuration. Audit times, response values and counts use tabular numbers in admin.css; dashboard.css honors reduced motion. This was not a frame-by-frame sign-off for every authenticated flow. No arbitrary visual changes.

**024. charles-unreasonable-craft** — PARTIAL · source blob `04e6790b3326bf2df1d8653680595f459df08a8d`
  - Scope: Applied system fidelity, original asset, concise labels, route titles, responsiveness and motion checks. Award-style three-way redesign, generated media, fresh jury score and full frame-by-frame review were not undertaken against the approved layout.
  - Evidence: Read Charles verification guidance; UI assets, dashboard art, custom admin empty and audit ledger SVGs, first-paint JS, titles and reduced-motion rules inspected. Chromium with locally fulfilled anonymous session: sign-in in light/dark at 360/768/1280, all images decoded, 16px fields, no horizontal overflow, correct title and preference. Not evidence of authenticated behavior.

**025. charles-unslop** — PARTIAL · source blob `850189ec4ffa7c1d49cf2ae184d7fcdad5031678`
  - Evidence: Direction: a personally recognized launcher, not an analytics landing page. The VSPH folded mark, existing bespoke blue workspace banner, identifiable CRM/LMS icons, local Notionists portraits and ledger/organization empty states already distinguish the UI. True visit-based history and single Edit row actions remove made-up activity and action noise. At 390px the persistent rail and small banner art cost width; reported as a decision, not silently replaced with the previously unapproved mobile drawer. Leave the requested banner and Show all control intact.
  - Verification: Loaded actual compiled React portal in Chromium with synthetic local fixtures; inspected 390px dashboard screenshot, sign-in, settings, apps and recent widths plus administration source, artwork, and reduced-motion CSS. Not a live-account audit.

**026. design-anti-slop** — PASS · source blob `2e13eb4da5b33446bfc1e432f178b90b73f3ba8b`
  - Evidence: Mode B review across login, dashboard, admin, account/settings and audit. As implemented Dashboard.tsx builds Your apps/Frequently visited from authorized server responses and has explicit absent/error states; AuditLog.tsx also distinguishes failed and filtered/empty results. App marks and banner use specific VSPH assets. rg of app source found no empty sales superlatives, fake endorsements or invented KPI strips; only branded CSS radial tints on login, not a reason to redesign an approved screen.

**027. hallmark** — PARTIAL · source blob `d27771723e827baa5e2b34d01492783a42df9174`
  - Evidence: No Hallmark greenfield/redesign requested; apply its audit safeguards only. Whole-app CSS scan found reduced-motion support on login/dashboard/admin and no transition:all. Logo/app artwork and layout are approved; no invented stock photos, random theme, CSS stamp or AI redesign. Sidebar size/label transition is intentional and has a reduced-motion alternative. Full Hallmark generation/retheme workflow is not appropriate for this portal.

**028. impeccable** — FIX · source blob `5d73eefdc64176306d54905f11d45c5ef7a4cb12`
  - Evidence: Compared login, admin, audit, profile and settings UI semantics to Impeccable audit/Operate guidance. Email change was the exception: inline validation focused a field, but the field never exposed aria-invalid or its message to assistive tech. Aligned both fields with the profile password form. Production build and a Chromium exercise of the actual bundled React form passed: two invalid submissions, matching alerts/focus, typing clears stale state, no email or API writes. Added coverage to existing profile browser smoke.

**029. no-slop-design** — PARTIAL · source blob `8db0d99ed2ca453d92495e9c4627a87315238b8e`
  - Evidence: Used the existing-design-system/review mode for a utility portal: production build and Chromium screenshots show one blue illustration anchor on the dashboard, compact real-data app/visit regions, Edit-only admin lists, and deliberate empty states. The login art, local Phosphor glyphs and unchanged VSPH marks are traceable to the approved brief. New-market research, competitor uploads, sales CTAs, moodboards and the omitted proprietary helper workflow are not appropriate to a locked authenticated product; no false grade is reported.

**030. no-slop-ui** — FIX · source blob `53a909e0953fc547526bb62b0f1ac3c71d705174`
  - Evidence: The three real management tables announced e.g. ‘4 of 4 users’ even without filters. AdminFilters.tsx now displays ‘4 users’ unfiltered and ‘1 of 4 users’ (or ‘4 of 4’ if all match) for a query/facet; kept the live region, scope and permissions. Extended frontend/tests/admin_browser.py assertions. Rendered the actual React toolbar for all three record types across unfiltered, space-only, subset, full filtered and empty states: 15/15 passed; git diff --check passed.

**031. taste-skill** — PARTIAL · source blob `7dc7a9fed097364515581a28ec45ef955620eede`
  - Evidence: Reviewed actual VSPH surfaces at 375/768/1440 in a locally built Chromium frontend (36 route/width combinations, no page overflow). The administration table remains a working product UI with edit/export, the branded login and local dashboard image carry the visual identity, and account settings show real state, not promotional claims. The company-site hero, shader, external image sourcing, prescribed site-building hook and tool installation are outside the agreed in-product portal design. No marketing redesign or new external dependency.

**032. unslop** — PARTIAL · source blob `93eed69f2a91b28035e91998a641d6a3faf9b62e`
  - Evidence: Spacing/color/icon/copy/type/layout/details/visual/motion pass: actual audit time and response-code columns already use tabular numerals; human action names, section-specific empty illustrations and local Phosphor glyphs replace decorative chrome. Reviewed dashboard and Users screenshots including 375px mobile. Retained approved greeting and brand artwork, the deliberate checkbox bounce and existing reduced-motion overrides rather than stripping requested behavior solely to meet this generic rubric.


### 03-typography-color

**033. better-colors** — PARTIAL · source blob `75c7d18a22e8c467fc9e181f32b82932d1a52f8c`
  - Evidence: Checked font/semantic tokens and read contrast reference; in Chromium measured computed direct text colors against actual nearest opaque surface on five routes in both themes. Lowest sampled pair light rgb(67,92,125) on (247,248,250) 6.45:1; dark (169,189,212) on (32,47,64) 7.08:1. No failed pairs in this sample. Not an exhaustive AA claim: pixel contrast over artwork, overlays, status/error states, and APCA were not evaluated.

**034. better-layout** — FIX · source blob `7e4c3bf3c479d712c62a02a1e1924d30ed4076d3`
  - Scope: Measured overflow under 320px doubled-label RTL stress. Allow account and empty-state actions to wrap and keep account form inline size bounded without changing baseline English controls.
  - Evidence: Local Chromium synthetic anonymous/superadmin fixtures: 15 routes × 320/768/1280 (no overall horizontal overflow in standard copy). Doubled labels + RTL at 320: Profile 375 -> 320; Organizations 324 -> 320 with proposed CSS. All apps, Recent, Profile, Settings, account email/error routes, Organizations, Users, Applications, edit and Audit covered; contained table scroll intentionally allowed. git apply --check successful.

**035. better-typography** — FIX · source blob `0939acbcb1bac9b3e2b6fedb708a848758b5aeaa`
  - Evidence: Measured the admin table search and filter-dialog search at 14px on coarse touch, unlike the portal sign-in, form and sidebar inputs (16px), which could cause iOS input focus zoom. Added a coarse-pointer 16px minimum (honors larger root type), preserving desktop 14px. Chromium computed-style check: baseline [14,14] vs patched [16,16] touch, desktop [14,14] unchanged. Added browser assertions for both actual management controls; Git whitespace check passed. Browser measurement is not a claim of a physical iOS test.

**036. charles-color-analysis** — PARTIAL · source blob `5141961b3b8050be00d0e3f17f989e2f273ca6c5`
  - Evidence: Classified portal as an operational APP with a single sign-in landing screen, not a poster or marketing page. Verified shared light/dark palette definitions (styles.css/theme.css) and measured actual Chromium text/background RGBs with the WCAG relative-luminance formula on sign-in. Light/dark sign-in button: 14.87:1/5.95:1; supporting access note: 6.85:1/8.25:1; email label: 16.03:1/13.42:1. Brand blue remains appropriate for small controls, no color change justified. Does not claim every pixel, gradient or unaudited admin state passes.

**037. design-spacing-rhythm** — PASS · source blob `e98678df09a353fa7dd15a3af1ac00f32b1c0eec`
  - Evidence: Space read: dense administration tables (4px base, 12/16px cell padding), balanced account forms, fluid shell gutters. The 44px touch rail, minmax(0,1fr) content tracks, stacking account fields, and contained horizontal table scrolling are consistent with high-rigor alignment without forcing a second scale. Original approved sidebar optically positions the favicon independently of labels.
  - Verification: Chromium local compiled app plus synthetic fixtures, 320→1280→320 widths: login, dashboard, recent, all apps, settings and profile returned to 320px root scroll width and no overflowing visible main buttons/fields/headings in the measured round-trip. Inspected admin card and table containment rules; no extra spacing introduced. All four administration/audit views also returned to 320px root width; only Edit on the native scrollable Users table was offscreen until scrolling horizontally.

**038. enforcing-typography-and-spacing-standards** — FIX · source blob `a1543aa3f73eb2e7168f03e160b9b58f9837e256`
  - Evidence: The approved surface already has fluid typography and spacing, but its dashboard contract omitted reusable, checkable typography rules. Added portal-specific font fallback, responsive text/heading and spacing roles, long-identity wrapping and touch field checks to docs/09_DASHBOARD_CONTRACT.md rather than modifying the upstream skill. Verified every named token and the current font declaration against dashboard.css and styles.css; git diff --check passed. No new font or design change.

**039. optical-alignment** — FIX · source blob `7529562da00a16e5f0b1e2b6c52b240082f39a29`
  - Evidence: Rendered the actual sign-in form at 390/dark and 1440/light. Email and Password labels/inputs aligned, but the passive mail icon was 3.5px right of the active eye icon due to two unrelated right offsets. Positioned mail around the existing eye-button center via CSS custom properties, kept both glyphs at 19px and the 44×44 interactive target. Rebuilt and measured centers at x331 on mobile and x1178.078 on desktop for both; added regression assertion in frontend/tests/portal_browser.py.

**040. spatial-rhythm** — PASS · source blob `9ad485f1608449f10cf8442f66d77fc4c77144c0`
  - Evidence: Dashboard section margins are distinct from its repeatable grid gaps; sidebar rows derive from --sb-row, with explicit geometry checks in frontend/tests/portal_browser.py. Administration tables use smaller cell padding vs roomy account panels, where controls are grouped inside 16–24px padded sections separated by 24px (account.css). No indiscriminate density redesign or arbitrary 40–60% blank-area target applied to an operational portal.


### 04-motion

**041. animate-expo** — NOT APPLICABLE · source blob `877eb96b3628af9998132dce49b4493520e4c306`
  - Evidence: No native or Expo app exists in this repository: React DOM mounts into HTML and Vite compiles the frontend. No App.json native manifest, Expo Router, Reanimated or native gesture stack. The existing CSS reduced-motion path is the appropriate web implementation.
  - Verification: Inspected frontend/package.json, frontend/src/main.tsx and dashboard.css touch and reduced-motion media queries; no native package installed or foreign platform changes.

**042. animate** — PARTIAL · source blob `69338805e0ea1c77d6f4c1987d516f46b1657819`
  - Evidence: Creation wizard admin-step-track changed layout width on every animation frame. Switched to left-origin scaleX; same duration, approved progress fractions and ARIA values. Chromium measured 200/400/200px visual width while offsetWidth stayed 400px over 50→100→50%; both regular (transform) and reduced-motion (none) tested. Frontend tsc clean; added geometry and transition assertions to existing browser smoke (full DB smoke deferred to integration). Duplicate verified defect and implementation: integrate 046 only (includes a stronger first/second-step test); 042.patch intentionally withdrawn.

**043. animation-performance** — PARTIAL · source blob `c7dd441dde8d597c877e851ed9f9601249351591`
  - Evidence: Cataloged transitions in dashboard.css and admin.css: cards/rail glyphs use bounded transforms or opacity; no global transition:all, indefinite CSS loop or permanent blanket will-change. Found deliberate 200ms grid-track resizing for desktop rail and 180ms admin disclosure, which incur layout but fulfill the approved stationary-icon, resizing-workspace interaction. Reduced motion disables those transitions. React requestAnimationFrame uses are one-shot focus/print, not per-frame animation state. Physical-device frame timings were not measured; no speculative GPU promotion or redesign.

**044. animation-vocabulary** — NOT APPLICABLE · source blob `e976138ced9ba6e9ecc3d65236c9ec24b753d9c0`
  - Evidence: A reverse-lookup glossary for naming a motion effect, not an audit or implementation workflow. The app has concrete named CSS animations in admin.css and BounceCheckbox.tsx; no ambiguous motion naming was requested and there is no library or code to install.

**045. better-motion** — FIX · source blob `dff8e63fd5a90909e356454ecdd08a247bf994e2`
  - Evidence: Switching System/Light/Dark in Settings fired every resting sidebar control’s hover color transitions at once. Applied the theme under a short-lived CSS transition guard and committed its style synchronously; normal interaction feedback remains enabled. No new library, no animation added, bootstrap and storage contract unchanged.
  - Verification: Actual compiled React Settings page, Chromium with isolated synthetic account fixture: 14 active CSS color transitions on manual Light→Dark before, zero after. Strict TypeScript/Vite production build, git diff --check and test syntax passed. Added same-turn browser regression on active color transitions.

**046. charles-ux-animation** — FIX · source blob `08c791be03bba2db85326c0fcb57e3a6118e93d3`
  - Evidence: Admin creation wizard animated width on every frame. Changed progress fill to a left-anchored scaleX; semantic progress and step ordering unchanged. Chromium verified forward and reverse 0.5–1.0 extents with steady 400px layout width; reduced motion has 0s transition. Extended existing admin browser test to compare rendered extent against aria-valuenow/max.

**047. choreograph** — PASS · source blob `965f7b1ee991adbbc301401cf2f6f6890b247572`
  - Evidence: Timeline checked in the portal styles: on sidebar collapse the rail resizes over 200ms; application labels fade while hit testing/a11y deactivate immediately, with the avatar and General icon spine anchored. Search hint and clear affordance share one footprint; admin wizard steps use directional transitions and no decorative entrance chain. Reduced-motion and superseding state updates remove wait periods. Did not add a stagger or hold actions until an animation completes.

**048. emil-design-eng** — PASS · source blob `5155a4bf33e99028645dbdad4c049a3d209b1f21`
  - Evidence: Reviewed the concrete interaction paths: login/checkbox have immediate pressed/focus feedback, rail disclosure morphs only its icon with stationary controls, audit and filter popovers respond to keyboard and pointer, and admin wizard movement is directional. No scale(0) popover, JS spring state loop or forced entrance wait in these paths. Existing contract explicitly retains small compensated corners and bounded 1% card lift; generic “spring every button” treatment would counter that.

**049. find-animation-opportunities** — PASS · source blob `8a72a1931e82d21ae24cd00834f4f0aaebf58a60`
  - Evidence: Read-only frequency/purpose gate: the infrequent copy confirmation already reports success only after clipboard resolution and gets a short audit-copy-toast animation; filter chip/removal and sidebar disclosure already communicate change. Rejected extra motion on high-frequency row selection, typing, app launch and audit row arrivals: it would add waiting to sensitive or repetitive administration without new information. No additional animation justified.

**050. gestures** — NOT APPLICABLE · source blob `71fb5af14cf57ce9b052bfbf22dad8e4c71e3ac1`
  - Evidence: Source search of all frontend/src found no swipe action, drag-reordering, draggable sheet, velocity or pointer-capture gesture to improve. The compact navigation is toggled by a button/keyboard and native scrolling remains browser-owned. Adding a gesture library is neither required nor a correction.

**051. improve-animations** — PARTIAL · source blob `fb85fcc8c1707010ac0c64250d8a56ed0a68fe2d`
  - Scope: The shell grid width transition is deliberate per the sidebar UX contract; no evidence warrants a replacement. The skill is read-only, and no motion frame-rate or first-hand usability study was measured.
  - Evidence: Inspected all CSS and TSX timing sites: login bounce; high-frequency search/toggle; intermediate admin filters, token chips; occasional wizard and export toast. dashboard.css:230 and admin.css:131,173,253,318 opt out; Dashboard.tsx resets scroll instantly, scope menus use RAF for focus rather than motion. Full app surfaces rendered in reduced-motion fixture; no plan or speculative motion dependency.

**052. interrupt-ui** — PASS · source blob `c4268cf08f9088d4cdf364f35e386ae46b536548`
  - Evidence: Isolated production-bundle Chromium test dispatched a second sidebar click 65ms into its 200ms transition; the rail returned to collapsed. Ctrl+K then expanded and focused Search, typing and clicking Clear removed text while retaining input focus, and Ctrl+Shift+S returned to collapsed. Repeated successfully with prefers-reduced-motion both no-preference and reduce. Direct back-to-back JS calls in one event-loop task are not a physical interruption; tested two distinct actions. No stale timer or blocked hit target observed.

**053. motion-web** — NOT APPLICABLE · source blob `289039a2ecddafded2af34ed36f94e1ba0d97e02`
  - Evidence: Skill expressly excludes dashboards and admin UI; this project has authenticated launcher, account forms and administration tables, not a scroll-driven showcase. Existing import policy excluded noncommercial motion-web materials; no creative-web code, licensed assets or audio copied.

**054. react-view-transitions** — NOT APPLICABLE · source blob `665db73fe55b2504d1123857f14606472cdefd0a`
  - Evidence: Portal runs Vite and pinned React/react-dom 19.1.1, not Next App Router or the React version required by this skill; no ViewTransition usage or route-animation requirement was found. Do not upgrade the framework just to add transitions to an authenticated operations tool.

**055. remove-animations** — PASS · source blob `ccd6070c53575a9e96995de805eee9ad7d81bc58`
  - Scope: No motion removals justified: preserve the explicitly requested working sidebar tween, search clear morph and checkbox, and the low-frequency feedback on filter chips and copied results. Business data are not reanimated on refresh.
  - Evidence: Swept frontend CSS keyframes/transition declarations and callback dependencies across sign-in, launcher, admin/audit and profile. Dashboard contract records sidebar intent; backend/record lists have no animation-coupled events; static empty illustrations have no animation; admin.css guards wizard, tags and toast in reduce mode.

**056. review-animations** — FIX · source blob `70bb73c016d0dafc28c03272a205cd97ece9f06d`
  - Evidence: Fixed a direction mismatch: account footer menu is above its trigger but shared the search dropdown entrance from above, rather than moving upward from the avatar. Per-component entry distance preserves search animation. Verified actual Chromium initial frames at +4px (account) and -4px (search), with no animation under reduced motion; added desktop menu assertion. Wizard layout-property finding addressed separately in 046.

**057. scroll-craft** — NOT APPLICABLE · source blob `ac879a75e6b8a07cf1c431d421623bb954d3caba`
  - Evidence: This skill designs new scroll-driven marketing experiences. Checked frontend/src/portal-routes.ts, Dashboard.tsx, frontend/package.json and source for scroll-timeline/Kie integrations: this is a login, launcher and admin tool, not a scrolling product story. Adding video, telemetry, new art or scroll hijacking would undermine the approved operational shell; no changes or external services.

**058. slack-gif-creator** — NOT APPLICABLE · source blob `51f8b4c4ca64c775928b3395c1551044fcc616bf`
  - Scope: This skill produces frame-based uploads for Slack; the portal is neither a Slack app nor an asset creation project. No GIF requested; no third-party uploads or dependency changes.
  - Evidence: Reviewed exact entrypoint and portal frontend/public/branding (WebP and SVG originals), manifests and product boundaries. UI feedback uses CSS, not rendered Slack media.


### 05-ui-ux

**059. affectui** — NOT APPLICABLE · source blob `fc1d7fdda72c59f66b940bf689ca2b7fd1653dc4`
  - Evidence: No @affectui dependency, chat composer, agent execution trace or token-usage model exists in frontend/package.json or src. Generic table/filter/toast roles are already real interfaces: AdminFilters.tsx, Administration.tsx and AuditLog.tsx use existing user-provided interaction patterns, not AI or cloud toolkit components. No registry/paid install or replacement is warranted.

**060. apple-design** — FIX · source blob `a25a8a3c9e5712373a42665b595362b5f23a1e0e`
  - Evidence: In the real authenticated Settings route, the first theme choice mounted a separate success panel and pushed Keyboard shortcuts down exactly 51px at both 390px and 1440px. Reused the Appearance help line as a polite status (e.g. ‘Dark theme saved.’); storage failure still explains visit-only behavior. Verified actual Chromium System/Light/Dark changes under both OS schemes with synthetic API data. Keyboard shortcuts heading now remains at y=407 and y=316.5625 respectively. Added profile_setup_smoke.py regression.

**061. ask-emil** — PASS · source blob `8e55f5e07c8afdc34bf676e13e301f22f0f8506d`
  - Scope: Router maps existing maintenance to stress testing, breakpoints and animation audit. Routed those concerns through actual layout and motion checks; no new design library or independent product feature implied.
  - Evidence: Portal AGENTS.md already routes React/UI craft/motion/mobile, docs/09 and frontend/tests declare route and interaction contracts. This pass used 45 route/width measurements and targeted doubled labels, plus component-by-component motion audit; see #34 and #51.

**062. better-interface** — PARTIAL · source blob `64095eb409214878d78b809d14ac67e01b3556d3`
  - Evidence: Consolidated confirmed baseline issues by impact instead of duplicating patches: (1) email-change validation association (028), (2) admin/search touch text sizing (021/035), (3) unfiltered data count copy (030), (4) width animation in wizard (042/046). Inspected dashboard/all-apps/recent/profile/settings at 390 and 1440, confirmed no overflow in those states and measured passing sampled text pairs in both modes (022/033). React/Vite, local CSS, Phosphor and approved docs are the implementation boundary. Not a blanket approval: final combined branch, all seven individual domain verdicts, every error state, and manual assistive-technology coverage are not established here.

**063. better-ui** — FIX · source blob `b8bcea2a025607627c987f5db8c975178d3f5ab4`
  - Evidence: Found open menus, dialogs and the scrollable sidebar allowed wheel input at their boundary to scroll the page underneath. Local Chromium wheel test with the portal’s actual filter-popover CSS: underlying page moved 420px before the fix, 0px afterward. Apply overscroll-behavior-y:contain only to outer panels (nested options can still reach their parent); added actual rail style assertion to portal_browser.py. No global body scroll lock or changes to normal table scrolling.

**064. build-design** — NOT APPLICABLE · source blob `0d0c30190835b83fa6762344e1f5f0168e1e098a`
  - Scope: No new frame or design-to-implementation request: this pass audits approved screens. A historical composition reference and existing built UI are not an exact new design file, so no fidelity percentage or new screen was invented.
  - Evidence: Compared portal UX/login/dashboard contracts, design token sources, owned brand assets and live local screenshot-sized views. Portal has real state from APIs; no replacement design or dimensions supplied for this pass.

**065. charles-design-laws** — PARTIAL · source blob `1aaba67d572106ac07607721a4df07826f0280c2`
  - Scope: Audited the core job (sign in, open an authorized app; administrators create records and grant access) and cognitive load across the principal flows. Coherent progressive disclosure; did not claim independent first-use completion, direct product login or full user-study results.
  - Evidence: Administration.tsx role chips explain selected permissions and the creation stepper provides progress; AdminBulkStatus confirms selected scope before mutation; per-record Edit contains access/status; launcher, Recent and Audit use distinct genuinely empty states. Browser rendered entry routes including synthetic per-user Edit at 320,768,1280. Profile narrow translated overflow is covered by #34.

**066. charles-design-tips** — FIX · source blob `c10bc614b4eb7040aa3ea29018369e4bebe0a274`
  - Evidence: Organization table member/app counts (columns 3/4) inherited default left alignment and proportional digits, unlike the audit timestamps. Set header+value pairs to logical end and tabular numerals; names, selections, actions and other tables unchanged. Chromium checked both counts and headings using real stylesheet with 2/13 sample totals in LTR and RTL; added actual org-table assertion to admin_browser.py, syntax-checked. No decorative CTA added to the read-only audit empty state or disabled profile uploads.

**067. charles-hero-mockups** — NOT APPLICABLE · source blob `ef0f95177e88701eb9fff5ffee3ef634012a6437`
  - Evidence: This is an image-generation pitch/landing-page hero workflow, not a review of portal code. The signed-in dashboard and login both already use approved assets (vsph-dashboard-banner.webp and branded doorway art). No concepts.json or new marketing hero is called for; did not spend paid image calls or replace accessible HTML with image copy.

**068. design-system-patterns** — PASS · source blob `6c1763c811e37a918938dbd6e18b7d5a38bcf46a`
  - Evidence: Verified primitive → semantic → component CSS tokens and first-paint bootstrap against PortalTheme.tsx and theme.css; Chromium rendered the actual Settings page through explicit dark, explicit light, system, OS dark change, and reload. No external token pipeline is warranted for this single Vite/React portal. Existing DESIGN.md cleanup is covered by 004/007.

**069. explain-interface** — PASS · source blob `c40dacde86b60bd698a0313287731257ed581fb1`
  - Evidence: The visual system can be explained from source without reverse-engineering an unrelated site: React DOM renders each route into a Vite page; the desktop sidebar width derives from the same row/padding used for icon alignment. The collapsed control layers the local V favicon and expand glyph on one shared target, exchanging opacity on hover/focus. The dashboard scene is a static WebP placed on a separate banner surface, not a canvas or dynamic tracker; local Phosphor glyphs and lazy local Notionists make up the remaining identity treatment. No feature or branding changes required by this explanatory skill.
  - Verification: Read dashboard.css and Dashboard.tsx plus SharedAccountAvatar.tsx; inspected compiled local 390px and 1280px dashboard, account and settings renderings. No external asset reconstruction or scripts used.

**070. interface-design** — PASS · source blob `92e1df4eb5ca30923149c60f142db7ebeaaad334`
  - Scope: Existing portal system serves dense operations and lightweight self-service distinctly. Do not introduce a second design spec, generic card system or overlay kit.
  - Evidence: Inspected token-to-role mapping across authenticated and sign-in surfaces, sidebar geometry, 6px controls/10-12px overlays, compact tables/real date columns, large empty artwork only on genuine empty lists. Actual local fixture browser loaded 15 paths at 3 widths; #7 clarifies scope of inherited design doc. No rebrand.

**071. interface-review** — PASS · source blob `5430aa6f297faca3c61cf85feac9475dded515e0`
  - Evidence: Computed change-scoped review against the exact audited baseline tree for worker patches 008 and 045 (dashboard.css, theme.css, PortalTheme.tsx and profile smoke). Expanded shared tokens through shell→nav/cards/forms and theme through login/profile/settings/admin. No aria/focus/media guards were removed; stored system/light/dark values and first paint remain intact. The new conditional avoids a style flush on ordinary renders. No actionable introduced regression in these changes. Other workers’ not-yet-integrated patches require the root combined regression.
  - Verification: Compared local diff against baseline 4e37d966 (tree equals remote review tree), 12 before/after computed color samples, actual built React Settings before/after count, and route layouts at 320/390/1280. Static architecture checked; did not claim an upstream PR or combined run.

**072. mobile-native** — PARTIAL · source blob `715f41c737b32c551bcb79b7f7b4c550df72f32c`
  - Evidence: Reviewed authored responsive web app, not a React Native app: viewport preserves pinch zoom; theme-color bootstraps and tracks system/light/dark; login, rail and dialogs use svh, coarse pointers enlarge controls. Actual 375px Chromium test on 12 core routes showed no page overflow. The 14px management search and overlay scroll chaining were concrete deficiencies already corrected and measured in 035 and 063, so no duplicate patch. Physical notched iOS/Android hardware was not available; no hardware certification or unsafe global user-select/zoom prevention.

**073. prototype** — NOT APPLICABLE · source blob `f077c5c1d8456595b5aa4b37c0a2627272195873`
  - Evidence: This produces multiple isolated, competing prototype UIs with a picker and explicitly forbids production integration until a user-selected variant exists. Existing dashboard, admin and profile design was approved; request is a current-branch audit, not a choice among prototypes. No picker or synthetic records added.

**074. state-machine** — PARTIAL · source blob `22ebdfd7168be129464b99d4e4dfba88211fdfba`
  - Scope: Exercised the existing production component via an isolated, non-shipping state harness rather than exposing a mocked session or a state-switcher route in the app. No visual behavior change warranted.
  - Evidence: Chromium at 390px, /apps, local-only fixture boundary: authorized no records rendered contact-admin copy; 1 app rendered name/description; HTTP 503 and mismatched response user ID both rendered retry, no unauthorized data. Existing harnesses cover busy states. Did not publish a throwaway developer route.

**075. ui-design** — PASS · source blob `32c51b8d03e8bae52c0094b6ae04b2b5f45a4413`
  - Evidence: Used the existing-product critique path: verified the authenticated launcher and three administration list/editor workflows against the project’s own source assets and prior approved brief; reviewed actual fresh dashboard and Users screenshots at 375/768/1440. Actual grant-aware app launch, separate metadata/edit, and neutral sidebar match the intended jobs without importing another design language. No need to send proprietary portal material to the optional external screen-reference service.

**076. ui-radar** — NOT APPLICABLE · source blob `77de69c7ad9db38331b52d59d47b2ad15f215357`
  - Evidence: Reference discovery is for a new design decision. The person has already specified the portal, supplied the desired references, and approved the current visual language. The task is verifying existing surfaces, not shopping for competing dashboards. Screens captured locally for the audit suffice; no unrelated outside catalogue, product account, private screenshot upload or subscription was needed.
  - Verification: Compared the scope in docs/06_design.md with the retained real VSPH banner/marks, sidebar and admin visual patterns. No external data sent.

**077. ui-research** — NOT APPLICABLE · source blob `b1de78155c9a2282164583bc178fc0aa2f492e44`
  - Evidence: This is pre-build comparative UI research for an unresolved component decision (use four to six external products and measure). Checked docs/07_LOGIN_SKILL_REVIEW.md and docs/09_DASHBOARD_CONTRACT.md: sidebar, login, filter and admin patterns are already specified from owner-selected references and implemented, not an open redesign question. The existing usage/keyboard/empty-state checks were exercised under 022. No external reviews or subscriptions and no speculative redesign.

**078. variant** — NOT APPLICABLE · source blob `1441f2af12b7cafaf13953e57e74cf56af4eabeb`
  - Evidence: Three-way component variant picker with user choice, not an interface review (as this SKILL.md explicitly distinguishes). There is no named UI piece awaiting a choice. Kept approved sidebar/search/account layout and fixed actual accessibility issues separately rather than inserting prototype controls.

**079. web-design-guidelines** — PARTIAL · source blob `6e67f6e080d104973fe89a7903464c74d980edca`
  - Evidence: Read bundled pinned command.md, then checked form labels/autocomplete, image dimensions/alt, focus restoration, popover scroll containment, keyboard navigation, record routes and theme metadata. App.tsx labels email and password without blocking paste; Dashboard.tsx uses native sidebar links and a skip control. Missing overlay overscroll and undersized touch search are addressed in 063/035. Account form navigation does not implement a universal unsaved-changes prompt, and large management lists are not virtualized; these merit separate UX/scale validation, not a claim of blanket compliance. Do not put actor-sensitive filters or tokens in shareable URLs.


### 06-frontend

**080. ask-sonner** — PARTIAL · source blob `9fbedd10da8d9bc2bd3aa521becbd93207266930`
  - Evidence: The portal intentionally uses a small local confirmation rather than installing Sonner. AuditLog and AdminRecordExport write to the clipboard first, only then announce Copied via status; explicit failure is distinct, and the timeout is cleared on cleanup. The same themed toast CSS handles dark mode and mobile offsets. No absent-library Toaster bug to fix.
  - Verification: Reviewed frontend/package.json, actual clipboard lifecycle/role in AuditLog.tsx and AdminRecordExport.tsx, plus .audit-copy-toast rules in admin.css and theme.css. No dependency change.

**081. composition-patterns** — PASS · source blob `d07025bf943345bc1cf15eb923594f889ff881f0`
  - Evidence: PortalThemeProvider owns browser storage/media subscriptions; consumers receive mode and choose through a narrow context. Shared administration Table composes ReactNode children and a toolbar slot; create and confirmation dialogs use discriminated kind unions. BounceCheckbox checked/disabled/indeterminate map to native states; replacing them with a family of components would complicate semantics. No React forwardRef wrappers or render-prop API proliferation found. No speculative abstraction or changes.

**082. css-expert** — FIX · source blob `170f7c136895460121d11bcce2b5612dce497f3e`
  - Evidence: Consolidated the generic .account-detail-value and lower scoped override into one .account-panel .account-detail-value rule. The pre-existing computed weight/size and ink were correct, not a visual regression. Verified 16px ink identity vs 14px muted helper in Chromium light/dark and added a real-profile browser assertion.

**083. every-layout** — PASS · source blob `12ab5533b0d9d9a6b1d1a6c553fedc4fcbf33107`
  - Evidence: Existing vanilla CSS already uses the relevant primitives: Sidebar plus shrinkable content track in dashboard.css, Cluster for wrapping header/actions, responsive Grid for cards/settings/fields, and horizontally contained Reel for genuine multidimensional management tables. Login uses a two-pane cover that collapses to a single stack. No replacement framework, global width clamp on forms, or second layout library needed.
  - Verification: Confirmed 320→1280→320 root scrollWidth on all ten primary route views in Chromium with local fixtures, including Users with an intentionally horizontally scrollable table; account and dashboard responsive rules inspected.

**084. modern-javascript-patterns** — PASS · source blob `a7739c7372c520ae6370fad2d8ee0b1a9c1a057d`
  - Evidence: Both packages declare ESM; scan of production frontend/src and backend/src found no legacy var declarations, new Promise(async…) or unawaited async forEach loops. Dashboard catalog and auth effects use AbortController, scoped awaits and stale-actor checks; the one then/catch startup chain in AuthPortal has real cancellation and rejection handling. TypeScript build succeeded; no cosmetic syntax rewrite justified.

**085. narrow-react-prop-types** — FIX · source blob `5ee3644aa827eb2452be3ead8f66c3b97ad7f4e5`
  - Evidence: OrganizationMark accepted an optional duplicated brandMark even though every live organization arrives with a normalized, required brand_mark: vsph|null. A future call could omit it and silently replace the default organization favicon with a generic mark. Replaced the split ID/optional flag with Pick<Organization, id|brand_mark> from the actual decoded record and updated the sole live wrapper. Frontend tsc --noEmit passed; added detail-view coverage alongside existing seeded/default and generic mark browser assertions. No server or visual behavior altered for valid existing callers.

**086. nextjs-app-router-patterns** — NOT APPLICABLE · source blob `571bf12ba83ee25891bac1a5762a8b9e3d822057`
  - Evidence: frontend/package.json uses Vite and React and frontend/src/main.tsx createRoot renders the client. portal-routes.ts and AuthPortal.tsx explicitly coordinate local route/session state against separate Express APIs. No Next dependency, App Router tree or React Server Components exist. Introducing SSR or next/font is outside the requested audit and contrary to locally served assets.

**087. pick-ui-library** — PASS · source blob `708884d2bb3f2edeb21c01d6768a447b8e58178a`
  - Scope: No dependency gap justifies replacing the native dialog or introducing Radix, a toast stack, charts or Motion. User explicitly preferred local Phosphor and non-Radix menus. Retain current code.
  - Evidence: Read frontend/package.json, LaunchContextDialog.showModal, AdminBulkStatus menu focus restoration and AuditLog polite result feedback; dashboard CSS handles simple transitions. Target is a portal, not an OTP input, chart, drag or command palette product. Skill allows existing working primitives.

**088. react-best-practices** — FIX · source blob `237988de4a66dd8a71d30a2c24ebe1a86b58d04e`
  - Evidence: buildRecordExport previously scanned every organization membership and availability link again for each matching row. Counts are now indexed once by organization ID when exporting organizations. Users, apps, matching rows, stable sort/order, scope, field visibility and serialization are untouched. Other filter-model lookups are separate; this does not claim all filtering is linear.
  - Verification: Bundled the actual original and modified export modules and compared six selected/filtered/all fixture combinations across 500 organizations. Objects were deep-equal. Getter instrumentation on 200 membership rows measured 100,000 reads before versus 200 after. Test syntax, esbuild and git diff --check passed; database-backed browser smoke now includes distinct nonzero and zero association counts, not executed here.

**089. react-modernization** — PASS · source blob `bf9a545b589b4ad0fb9fb0a4440f965023fe0c88`
  - Evidence: React/ReactDOM 19.1.1, createRoot and StrictMode in main.tsx, Suspense+lazy for the account avatar. All business components use hooks. The lone AvatarBoundary class is an intentional React error boundary, not a migration candidate. No ReactDOM.render, findDOMNode or unsafe lifecycle APIs; no version upgrade justified.

**090. react-state-management** — PASS · source blob `da38fd61487b59664025faaa7937e56e624e7877`
  - Evidence: Global theme in PortalTheme.tsx, actor-bound session/sidebar preferences in AuthPortal.tsx, URL route parsing in portal-routes.ts, and local filter/selection state in Administration.tsx have distinct owners; no new global state library is justified. Rendered two simultaneously open authenticated Settings tabs with a synthetic session; switching Light then System in the second tab updated the first tab's selected radio and HTML theme in Chromium at 390px and 1440px.

**091. responsive-design** — PARTIAL · source blob `caec2b194f22e940260a3b697919884c15b346e8`
  - Evidence: Measured the ordinary-account dashboard/apps/history/profile/settings at mobile 390px and desktop 1440px (022): no document overflow. Checked sidebar mobile drawer, clamped font/gap, app-description and long-query wrapping in dashboard.css; wide admin tables intentionally scroll inside their own regions. Independent 034 verified 320/768/1280 and fixed narrow RTL/long-label stress. No duplicate CSS added. Real Safari/touch hardware and text-zoom not independently verified by this worker.

**092. shadcn** — NOT APPLICABLE · source blob `54da13fb6fdca971ec9ee4651cf5ff2cdab2236d`
  - Scope: Portal does not use a shadcn registry, components.json, Tailwind scaffold or shadcn CLI. Installing a replacement UI framework to make this skill apply conflicts with the established non-Radix component choice.
  - Evidence: Checked all non-vendored paths for components.json (none), package dependencies, React component imports, portal design contract and native form/dialog usage; no target registry or preset exists.

**093. tailwind-design-system** — NOT APPLICABLE · source blob `17c4fd0ec99c26254e58288b7219dfe44d0a20ba`
  - Evidence: No Tailwind package or CSS directive in frontend/package.json, lockfile or authored styles. Native CSS variables and portal-specific component styles already implement dark mode; introducing Tailwind v4 would be a framework migration without an identified user need.

**094. typescript-advanced-types** — PASS · source blob `5057af799047bbae1a066ffead0b6e298f0ef7ff`
  - Scope: Portal already uses strict TS, narrow route/template-literal types, discriminated sessions/management actions and runtime data guards. No concrete unsafe use justified introducing generic type machinery.
  - Evidence: Ran frontend node_modules/.bin/tsc --noEmit --incremental false on exact baseline tree 8bfcf637: exit 0. Reviewed portal-routes.ts per-resource routes and guards, admin-api.ts runtime parsers and action unions, audit-api.ts status/target unions, admin-record-export.ts explicit export fields.

**095. web-artifacts-builder** — NOT APPLICABLE · source blob `4300bf31ad64aef8eccd76b18fa94c5bcd95662a`
  - Evidence: Target is a Vite-built, Docker-served portal with real Express/Prisma authentication, not a single-file claude.ai artifact. Production build already emits separate CSS/JS and a deferred avatar chunk (verified build); bundling private app into an artifact or adopting shadcn/Radix conflicts with the requested workflow.

**096. write-swift** — NOT APPLICABLE · source blob `7b449976b8800fe8a705fdca6f9477b6dea8c65a`
  - Evidence: No production Swift, Xcode project, Swift package manifest, actor or native Apple build target in git-tracked application files. React/TypeScript frontend and Node/Express service cannot be tested with Swift concurrency or ARC rules.


### 07-backend

**097. api-design-principles** — PARTIAL · source blob `e914fb423af914a6213a72ea537df179a7768233`
  - Evidence: REST audit: server.js 181–216 separates read-only GET launch from count-recording POST; management.js 383/407–415 has no-body 204 vs structured JSON errors, protected mutation methods, and audit cursor pagination. Registry snapshot management.js 89–98 still materializes seven complete ordered collections. Unmeasured scaling limit; pagination requires versioned matching/selection/export contract so totals and selected rows remain correct. Did not silently cap data or claim GraphQL/OpenAPI coverage.

**098. async-python-patterns** — NOT APPLICABLE · source blob `15905ae02e745a00cd235dfb18665344ca76d7d0`
  - Evidence: The backend is JS/Express; tracked Python files are synchronous Playwright acceptance helpers, with ordered UI operations and no asyncio/async def call path. The skill itself recommends sync for simple scripts. No Python async backend or scheduler to optimize.

**099. error-handling-patterns** — FIX · source blob `856a064920bde207de4360afa66d8b9a39afd55f`
  - Evidence: Global error middleware conflated a known client request representation error with temporary service outage: body-parser charset.unsupported/encoding.unsupported fell through to generic 503. Mapped only these known types to sanitized 415 invalid_request. New database-independent loopback Node test exercises both cases through Express; 1/1 passed. Unrelated server and database failures remain generic.

**100. nodejs-backend-patterns** — FIX · source blob `516bae620afc0afa257fed08e3def7549e6a33fb`
  - Evidence: Express already supports dependency injection, private no-store responses, structured error codes, origin and CSRF controls, startup and graceful shutdown. Startup readiness nevertheless executed nine full COUNT aggregates over operational tables just to test their existence. Replaced them with bounded findFirst/projected key probes, leaving migrated-column checks, required registry and audit sentinel intact. backend/tests/readiness.test.js tests both valid empty tables and fail-closed registry/table errors. No production data, operations or migrations.

**101. python-anti-patterns** — FIX · source blob `ee62f8c14f15fbcb5b83d9d0417ef72b53416d72`
  - Evidence: Production backend is Node/Express, but Python acceptance scripts use assertions both for DB-scope safeguards and result checks. Optimized Python (-O or PYTHONOPTIMIZE) would strip them, allowing execution with checks disabled. Four test/verification entry points now refuse optimized mode before importing test tooling, reading credentials, launching processes or touching fixtures. A stdlib regression checks all four subprocess exits under isolated optimized Python (1 test / 4 cases passed); defaults and legitimate CI runs unchanged.

**102. python-background-jobs** — NOT APPLICABLE · source blob `0ada2d32cd386e5369199486fd9ad8533d92e998`
  - Evidence: Inspected compose.yaml (database, initialization, API and frontend), backend/package.json and backend/src/account-email.js: native Node/Express service with a direct bounded provider send; no Python application worker, durable job processor, Celery or broker manifest. Python fixtures/smoke scripts are short-lived local tests, not background jobs. Adding Celery or delivering duplicate queued invites would change operation and token semantics.

**103. python-code-style** — FIX · source blob `61cf0ba92206bf23e916ad0dabdb434294e78792`
  - Scope: Separated imports and made the disposable admin-browser readiness probe a named, documented, typed helper. Unexpected programming errors now fail immediately; terminal readiness failures report which local listener failed, preserving the cause.
  - Evidence: Audited all 8 non-vendored Python acceptance/ops scripts, not Node application code. Parsed patched harness without running DB setup; isolated mock verified transient URLError then success, non-retryable ValueError, and 100 timeouts with chained cause. git apply --check passed.

**104. python-configuration** — PARTIAL · source blob `c5097fd5a006b82cfeaeffa4f008a6afa5c99d98`
  - Evidence: Python-specific pydantic-settings is not used because startup is Node; equivalent requirements are implemented by backend/src/config.js and account-email.js: PORTAL namespace, local/production validation, early errors and explicit Resend mode. Ran scripts/verify-env-example.py through its preliminary assertions with synthetic values; Docker Compose validation could not run because the docker executable is absent. No real .env read, no duplicate configuration model introduced.

**105. python-design-patterns** — PARTIAL · source blob `93e8a7daf8187c11d0a798fde87d86b1fc7c6449`
  - Evidence: Portal production domain uses JavaScript functions in distinct modules (registry, access, account actions/email, management policy) rather than Python classes. In Python support code, portal_browser.py delegates browser checks to dedicated modules such as profile_setup_smoke.py and record_export_smoke.py; scripts/verify-env-example.py keeps a standalone small validation task. The large imperative admin_browser fixture remains a maintenance candidate, not a functional defect warranting arbitrary class extraction.

**106. python-error-handling** — FIX · source blob `41214dab84b84df78724236a0da61e7a6209aa8a`
  - Evidence: Portal service is Node, but its real Python browser-fixture runner performed filesystem setup before validating its database environment and used an assertion as the pre-migration safety guard. Move validation before fixture allocation; reject missing/malformed and non-test targets with one redacted message; refuse optimized Python rather than silently skipping all acceptance assertions. No database connection or external request involved in these tests.
  - Verification: Direct stdlib unittest run of new negative-only CLI tests: two tests passed (missing/malformed/wrong database plus optimized interpreter), no screenshots directory created; git diff --check passed.

**107. python-packaging** — NOT APPLICABLE · source blob `c594b06b0dad18178133aab80fdc18f0bc719a31`
  - Evidence: No Python library, published CLI, setup.py or pyproject distribution at the portal root. Compose builds frontend and backend npm packages; Python scripts and Playwright smoke helpers are repository-local, not a PyPI product. No wheel/sdist build, package metadata or publishing changes warranted.

**108. python-project-structure** — PASS · source blob `504df638b71a09c24f5e6f0a993a4e2f3eaf01f7`
  - Evidence: Directly checked scripts/ and frontend/tests/: Python is limited to isolated, flat, descriptive utility/test modules (compose-smoke, verify-env-example, audit_smoke, admin_bulk_smoke, profile_setup_smoke). No distributable Python package or implicit public import API to reorganize. Business code remains under Node backend/src. No added __all__ or synthetic package nesting.

**109. python-resilience** — PARTIAL · source blob `89c1e9d9ba0134709f9b1ac876d0b401362afd4d`
  - Scope: No production Python service in this tree. Existing Python smoke probes retry read-only localhost health checks with timeouts and attempt caps. Identified a process hiding non-network errors; covered by focused patch #103, not duplicated.
  - Evidence: scripts/compose-smoke.py:51–65 limits 120 attempts/2 s read; portal_browser.py:35–42 limits 60 × 1s; admin_browser.py:33–36 blanket exception replaced in #103 and verified with transient, terminal and permanent failures. No retries added to application mutations or mail.

**110. python-resource-management** — FIX · source blob `6f9d63b942bbe416253aedee5a03d955f7b57671`
  - Evidence: Browser harnesses launched npm run preview and owned the wrapper, not the Vite listener; the admin harness also launched the second child outside its cleanup try, and the portal harness did not kill/reap on timeout. Both now own the actual pinned Vite Node entry point, use shared terminate/wait/kill/wait cleanup, and always release the first listener when preview startup fails. Three focused stdlib helper tests passed, plus git diff --check. Production runtime unchanged.

**111. python-type-safety** — PARTIAL · source blob `cce23771e21618d659eba1f7e8b1cd4e75926b0f`
  - Evidence: No Python production API or declared mypy/pyright gate; the runtime frontend already enables TypeScript strict, noUnusedLocals and noUnusedParameters. Python Playwright helpers accept dynamically typed page/context and JSON fixtures; compileall of scripts/ and frontend/tests/ passed (syntax only). No strict type-check result claimed; wholesale Python tooling would be a new dependency for a non-Python product.

**112. uv-package-manager** — NOT APPLICABLE · source blob `ee7814cc131d74373d132e0a1f86fac1e4448238`
  - Evidence: The runtime dependency graphs are locked npm projects (backend/package-lock.json and frontend/package-lock.json), not a Python package. scripts/compose-smoke.py and frontend/tests/*.py are test harnesses rather than distribution targets. Existing Python browser tests work in the prepared environment. Introducing a second runtime package manager and uv bootstrap for this operational portal is not required.


### 08-architecture

**113. architecture-patterns** — PASS · source blob `d893cabeab6a84c17bd0dd4ea9f56b3c4d02c0f5`
  - Evidence: Computed a topological ordering of all 14 local modules under backend/src: no circular local imports. createApp accepts its database and email transport, HTTP routing is separate from registry launch-path rules, rate/account policy and email formatting, with transaction boundaries kept explicit. No duplicate microservice/hexagonal scaffolding warranted; database-independent Express case in 099 illustrates the existing test seam.

**114. codebase-design** — PASS · source blob `3f63c8146dd2604b419c929e9876b90c30d410e9`
  - Scope: Existing domain seams hide actual policy and effects: small registry and access contracts, transactional management/audit, injected mail transport, typed frontend export data. Avoided an artificial shared package/DI stack without a behavior change.
  - Evidence: Compared backend/src/registry.js launchPathFor against frontend/src/portal-api.ts isLaunchDestination for built-in, dynamic and reserved paths; reviewed management-policy.js, audit.js append allocation, account-email.js and createApp(db,config,{emailTransport}) plus account-actions/auth tests. Checked frontend typed model/export boundaries.

**115. dependency-upgrade** — FIX · source blob `88aa04a8df13e5382f79ab86364a2f219177d6a5`
  - Evidence: Two CI gates tested the same UI with different dependency policies: portal-auth.yml had playwright==1.62.0, portal-compose.yml fetched floating latest on every run. Centralized the already-used pin in frontend/tests/requirements.txt, in both workflows' path triggers. An offline pip --dry-run --no-index --no-deps resolves the exact installed 1.62.0; existing Chromium acceptance runs use that library. No production or framework upgrades were introduced.

**116. domain-modeling** — FIX · source blob `a4438c6879c517d1a08e2b5fbca049b632688dfe`
  - Evidence: Reconciled glossary entries that still described portal as never SSO and always opening native login with both native and opt-in binding modes in docs/20_IDENTITY_INTEGRATION_PROFILE_CONTRACT.md and backend/src/sso.js. Explicitly distinguished organization membership from application availability and a scoped grant against Prisma OrganizationMembership, OrganizationApplication and OrganizationGrant. Documentation-only; git diff --check passed.

**117. improve-codebase-architecture** — PARTIAL · source blob `f1eabb568464f03ae79a3346fc1918fdde6d8285`
  - Evidence: Concrete deepening candidate: AuditLog.tsx and AdminRecordExport.tsx both manage keyboard-driven export menu state, one-click copy, print handoff and confirmation/error UI. Their data seams must remain separate: audit export is cursor/watermark bounded and admin export refreshes a management snapshot and selected rows. Extract only the common presentation/interaction module on the next change to either menu; do not unify authorization or export datasets. No evidence a new service layer or platform-wide rewrite is justified.
  - Verification: Read docs/GLOSSARY.md, decisions, recent integration history, actual export components, record export/audit contracts and existing separate checks. Kept candidate in shared audit rather than opening an external CDN report.

**118. monorepo-management** — FIX · source blob `bfbbe788707edbca50359db8e63b96dd59a9f040`
  - Scope: Separated the backend lockfile installation layer from authored source and Prisma generation. Edits to backend source no longer invalidate an otherwise unchanged npm ci layer. Kept isolated frontend/backend manifests and contexts; no workspace/tool migration.
  - Evidence: backend/Dockerfile vs frontend/Dockerfile and Compose contexts/CI reviewed. Emulated layers in fresh scratch on Node 24: manifest-only npm ci --offline exit 0, then copied existing prisma.config.ts, prisma/, src/, npm run build with disposable existing engine cache/localhost dummy URL: generated Prisma Client 7.10.1. git apply --check passed. Docker daemon unavailable in this worker; no image timing claimed.


### 09-engineering

**119. ask-matt** — NOT APPLICABLE · source blob `4bfeeb61dae548b8b7754c4fba7bd40ab3926099`
  - Evidence: Ask Matt chooses a workflow when the user is unsure which skill to use. The owner explicitly selected one-skill-per-worker in directory order and a portal review branch; AGENTS.md/ENGINEERING.md and docs/tickets already define build and review approach. No additional router session or new project workflow needed.

**120. brainstorming** — PASS · source blob `9eb0edc7fedf26e1d3e2f3f223e5bcc5058aed6a`
  - Evidence: The user explicitly picked the target branch, one-skill per worker, ordered folders, and meaningful fixes preserving the existing approved portal. The design conversations are reflected in docs/09_DASHBOARD_CONTRACT.md, 15_MANAGEMENT_CONTRACT.md, 17_AUDIT_LOG_CONTRACT.md and 20_IDENTITY_INTEGRATION_PROFILE_CONTRACT.md. No unresolved product choice or requested new feature warrants opening a speculative design gate, so kept the audit bounded to these requirements.

**121. executing-plans** — PASS · source blob `ea23196d745043eefb0287387112825d2ca99f05`
  - Evidence: Applied the per-task completion contract to this rolling worker: before every change verify exact skill SHA and baseline, isolate one diff, measure the actual issue, record targeted verification and limitations, then return the job and claim the next. Examples: 035 recorded measured 14→16px; 063 compared 420→0px unintended scroll; 101 and 110 have focused stdlib regressions. The user chose six coordinated workers, so no inline-only rewrite, unrequested merge or task-specific branch churn.

**122. grill-me** — NOT APPLICABLE · source blob `3947ff9c4ad980d14fc07fccbf659d47c114e81d`
  - Evidence: This is an alias for a design-interview workflow, not an implementation or product requirement. The target branch, sequencing, delegation, change bounds and acceptance evidence were already specified, and D-001 through D-008 pin the portal role and operations boundaries. No material question blocks the audit; avoid re-interviewing the owner.
  - Verification: Read the alias, checked local grilling guidance and the scoped decision register; did not invent a new product direction or pause the worker queue.

**123. grill-with-docs** — NOT APPLICABLE · source blob `62b9efb6f991d1b229adee7506962f13ced0c499`
  - Evidence: The underlying grilling/domain-modeling workflow is a requirement interview with captured glossary and ADR decisions. This is an approved implementation review with no unresolved feature brief; checked docs/GLOSSARY.md and docs/14_DECISIONS.md and use the documented portal role/grant/launch terms. No invented decision or interruption for a redundant interview.

**124. grilling** — NOT APPLICABLE · source blob `d2f09a18e6a6c65c55f1271ba08dfeaf06f0bed3`
  - Evidence: This is a facilitated design-decision interview, not a runtime technology or code check. The user explicitly selected the VSPH target, branch and dispatch order; important existing decisions are recorded in docs/14_DECISIONS.md and the app contracts. No new unresolved decision justifies delaying the requested audit with an interview.

**125. implement-spec** — PARTIAL · source blob `73d36c23958bd04423ba3ded1c90ff0d0b858b72`
  - Evidence: The approved skill audit has a shared ordered queue, per-worker copied source and per-skill patches and tests. Actual product tickets already exist under docs/tickets, and issues were not requested. Preserve the user-selected current branch, six workers and parent integration instead of creating an extra draft PR, reassigning branches or nesting another agent pipeline.

**126. implement** — PASS · source blob `bd49e472984c7b99aac40286fdae749bb955a842`
  - Evidence: Applied the requested scoped-ticket workflow to concrete portal changes rather than starting a new feature: theme token deduplication (008), actual theme transition bug (045), organization export counts (088), and fixture validation (106). Tests use public browser behavior, returned records, and the fixture CLI rather than private internals. Patches are separated so the current-branch integrator can review and apply without overwriting teammates.
  - Verification: Actual isolated production frontend build, source/compiled comparison and two negative CLI tests recorded per change; exact patch evidence retained. Full combined test intentionally remains the final root integration gate, not claimed by this skill.

**127. rpi** — NOT APPLICABLE · source blob `5a1b7da6b4813cc44d81b8f034a6d4191bcc2f0f`
  - Evidence: RPI explicitly requires invocation by name to start a research/design/implementation-document flow; no new standalone research or design phase was requested. The portal already carries docs/03_PRD.md, 04_TRD.md and numbered tickets. The current sequential, tested on-branch changes should not create a competing routing process or hidden duplicate plan.

**128. setup-matt-pocock-skills** — NOT APPLICABLE · source blob `2df0b07981718fa5d9a51526dfbcaee87e3a543d`
  - Evidence: AGENTS.md:8/22/28 points to docs/tickets/README.md and PARALLEL.md and explicitly says the local TCT workflow supersedes generic tracker setup. docs/GLOSSARY.md and docs/14_DECISIONS.md already serve as domain vocabulary and decisions. No GitHub issue/label creation, install, or global configuration needed; doing so would duplicate a working owner-approved tracker.

**129. to-spec** — NOT APPLICABLE · source blob `3f52599ae2a4347aee5a07432c2707518e691a7f`
  - Evidence: No new feature spec was requested or unresolved; the portal has current implementation contracts such as docs/20_IDENTITY_INTEGRATION_PROFILE_CONTRACT.md and TCT-012, plus the approved audit queue. Publishing a ready-for-agent issue externally is neither necessary nor authorized by a reference file.

**130. to-tickets** — PASS · source blob `9b77a01db9460c99c22d03c910c349f890f12c0e`
  - Evidence: Verified the local ticket conventions in docs/tickets/README.md, PARALLEL.md and ticket files for auth, grants, app management, audit and account integrations. The requested six-worker queue already creates one independently checked unit per skill with evidence and fixes; no new product initiative or permission to publish GitHub/Linear tickets. Kept work in the existing queue rather than duplicate 256 tickets.

**131. verification-before-completion** — PARTIAL · source blob `7d45333cc4a49c57a80df6c1fe2fa777a207afbc`
  - Evidence: Checked all seven prior w2 patches individually with git apply --check --cached against the baseline index (021 028 046 056 082 099 116), ran the focused Node request-format regression (1 passed), all three touched Python test modules compile, and git diff --check passed. Does not claim combined upload/deployment/full CI; final integrated verification remains an orchestration step.

**132. wayfinder** — PARTIAL · source blob `975d6bf9c0a49d18a651f3335e0b4dcf8650fe31`
  - Evidence: This planning workflow separates decisions, unresolved dependencies and the executable frontier; the portal TCT tracker, decision register and current ordered skill queue already distinguish those. Pending release authorization, real mail and optional product SSO activation stay out of scope. Do not replace a functioning local tracker with an externally published GitHub issue map or dispatch more agents; neither was requested.
  - Verification: Checked docs/tickets/TCT-012-product-identity-profile-appearance.md, docs/tickets/README.md and docs/14_DECISIONS.md; left external issue/hosting state unchanged.

**133. writing-plans** — PASS · source blob `4cf0275d88d67aa4ef09f4bbca9970ed6ff74a00`
  - Evidence: Checked docs/tickets/TEMPLATE.md and PARALLEL.md for single-scope, independent tasks, acceptance evidence, verification/rollback and shared-file coordination. The explicit dependency-ordered 256-skill queue already acts as the implementation plan, with distinct review target, isolated patch per skill, reproducible checks and parent integration after review. A second unrequested plan or 256 ticket files would duplicate that source of truth and conflict with the repo’s no claim-only PR rule.


### 10-testing

**134. break-ui** — PARTIAL · source blob `bc3c59908610eed7858a9528a77a0c37a863ccfd`
  - Evidence: Exercised the real signed-in Profile route with deliberately unbroken 100-character display name and long multi-label email at widths 320, 390 and 1440px in Chromium, including dark/reduced motion. Client and scroll widths were 320/320, 390/390 and 1440/1440; the actual display-name field retained all 100 characters. No public demo toggle or dummy records introduced. This covers profile extremes, not every admin record permutation.

**135. coverage-analysis** — NOT APPLICABLE · source blob `7e171db0ccb636a40c7ae3683f91fee1c6a91272`
  - Evidence: This specific coverage skill examines an existing native fuzz-campaign corpus and llvm-cov/lcov artifacts. Checked manifests, CI workflow and docs/11_EVALUATION.md: browser/e2e and Node backend tests are the first-party gates; there is no native fuzzer harness, CMake/Cargo target or campaign coverage directory to interpret. Did not produce a fictitious coverage percentage or launch an offensive workflow.

**136. e2e-testing-patterns** — PARTIAL · source blob `b3f258d2afc635866a7d264d6f817b467c037e2b`
  - Evidence: Existing real-browser acceptance covers sign-in, account-bound lists, admin edits/export, theme, audit and bulk statuses using role locators and disposable data; separate backend integration tests assert permissions. New work extends the two relevant browser suites instead of adding parallel Cypress tooling. Limitation: repository CI’s portal-auth job runs portal_browser.py, compose acceptance calls profile/audit/bulk, but the separate admin_browser.py invokes record_export_smoke.py; that latter suite must be run explicitly for full export evidence.
  - Verification: Traced actual .github/workflows/portal-auth.yml and scripts/compose-smoke.py imports/calls, admin_browser.py and focused smoke modules. Exercised Chromium fixture route and theme behavior; did not represent fixture mocks as backend-integrated E2E.

**137. javascript-testing-patterns** — PASS · source blob `9102d72c46491ba9b36886fc10603e4583e524d9`
  - Evidence: Tests use native node:test + strict assertions and real disposable MariaDB data/isolated mail transport; browser tests exercise semantic controls and actual clipboard/export outcomes. The focused representation test from 099 uses a real Express HTTP boundary with synthetic state and an awaited close cleanup and passed independently. Did not introduce Jest/Vitest or synthetic snapshot churn when the existing framework meets the behavior requirements.

**138. mutation-testing** — PARTIAL · source blob `f4e993352968b9b188feb991e7e38a81372d2be3`
  - Evidence: Neither mewt nor muton nor a preconfigured campaign is installed; did not add a toolchain or fabricate a mutation score. Performed an isolated, disposable single-mutant test of route arithmetic: Number.isSafeInteger → Number.isInteger in adminUserId. Baseline accepted /admin/users/1 and rejected /admin/users/9007199254740993 (exit 0); mutant returned rounded 9007199254740992 and was killed by the same assertion (exit 1). No mutant was applied to portal code or exercised against a server.

**139. playwright-interactive** — PASS · source blob `7d85f8284014c8c2690918a596a4b5bef7cb86e1`
  - Evidence: Ran interactive local Chromium (installed Playwright Python equivalent, no new runtime/MCP) against built frontend with synthetic no-grant API and external requests blocked. Desktop 1440 and mobile 390 each passed Ctrl+K focus → type query → clear button/retained search focus → submit with Enter → All apps → clear filter and visible empty guidance, no document overflow or page errors. Actual browser input, not a screenshot-only or real-account test; sessions closed.

**140. playwright** — PASS · source blob `77c01afb31aa602d0b002ae2438c2b67f0335fcb`
  - Evidence: Drove actual headless Chromium using the portal’s existing Python Playwright stack, rather than installing an extra wrapper. Verified sidebar keyboard search, clear control and focus restoration, actual light/dark transition behavior and ten distinct route views at responsive widths. Used synthetic network fixtures for UI isolation and real production-built TS/CSS; no live credentials or third-party traffic.
  - Verification: Chrome Ctrl+K focused visible Search apps, typing produced Clear search, clicking cleared and preserved focus. Geometry and color logs documented in 008/037/045, fresh browser contexts for each run.

**141. property-based-testing** — FIX · source blob `1cc39d8d8cba5955bf9c8d7c9a2aef348722a55e`
  - Evidence: Added dependency-free generated property tests on the Node 24 toolchain: both organization and user route builders must round-trip all representational boundaries below 2^53; leading zeros and 64 consecutive unsafe integer strings must be rejected, and trailing slash normalization preserves the canonical route. Two suites passed. Tests kill the separately demonstrated safe-integer-guard mutant and run in the existing frontend CI job; no new testing library or runtime code.

**142. python-testing-patterns** — PASS · source blob `4fe8a4245c55e9e79e70b5f75ab387e2349f91dc`
  - Evidence: Inspected frontend/tests/portal_browser.py and admin_browser.py browser-fixture setup/finally cleanup; compose-smoke.py restricts mutations to hosted, explicitly disposable fixtures. Independently exercised read_fixture with isolated patched environments (neither flag, GitHub-only, disposable-only) and a sentinel Path.read_text: all three raised before reading any .env. Kept existing integration harness rather than open real services or introduce pytest as production dependency.

**143. screenshot** — PASS · source blob `1d967bfb1d7d38874147b5810f2a19677bc3161b`
  - Evidence: Used purpose-built browser capture rather than the OS/whole desktop: headless Chromium rendered the production frontend Profile using a local synthetic session only; PNG [temporary test artifact] read back at 1280x720. Kept the screenshot temporary; no external page, account, mail, desktop or session captured.

**144. tdd** — PARTIAL · source blob `01eadaa34e7c9a63a67d6dc3cce1cc81b0e49985`
  - Evidence: Validated one small browser-facing seam independently: the exact same check for end-aligned, tabular organization counts failed on baseline styles and passed on 066. Existing repo Playwright covers visible state and interaction; did not pretend the historical codebase or all other accepted fixes were developed test-first, nor add a second implementation.

**145. test-driven-development** — PARTIAL · source blob `46838cc9e893c06259e3bdad0fc2425b36242f15`
  - Evidence: For theme switching we observed the fault first in a real browser on the baseline (14 unrelated active transitions), identified its cause and retested the new assertion after the minimal change (zero). For export counts, differential verification preserves existing behavior while measuring eliminated work. Some tests in this audit were characterization/regression tests added alongside an existing implementation, not retroactively represented as test-first.
  - Verification: Read the repository test seams and skill checklist; independent before/after browser probe for 045, before/after differential check for 088, and explicit fixture validation checks for 106. No historical TDD claim for unobserved development.

**146. webapp-testing** — PARTIAL · source blob `4726215301db64a0cc4d41fc3219c61f37a30f4a`
  - Evidence: Used native Python Playwright with the actual built Vite app and request-isolated synthetic sessions. Collected actual login screenshots, tested email/password hit areas and keyboard validation, checked System/Light/Dark and cross-tab preference changes, and tested long profile identity at 320/390/1440px. Full server-coupled browser tests in frontend/tests/portal_browser.py and admin_browser.py require newly seeded disposable databases and were not claimed as part of these component browser runs.


### 11-debugging

**147. debugging-strategies** — PASS · source blob `2ea9e9ce7420c26faba5635522e0d0c6e1aa65d6`
  - Evidence: Reproduced issue 099 in isolation on the unchanged server.js using the same database-free loopback test: 503 !== 415 before the change. Restored the narrow handler mapping, reran unmodified test, 1/1 passed. Rechecked apparent CSS discrepancy 082 against full baseline cascade and recorded accurate no-visual-change outcome, rather than treating a style suspicion as a demonstrated defect.

**148. diagnosing-bugs** — PASS · source blob `d039541ddd1c46e6ddbd662fe99d49b686fc5e12`
  - Evidence: Applied the diagnosis loop to the observed settings shift in #060: before/after fixed-width Chromium measurements isolated the 51px movement to the conditional status panel, not the color-mode swap. Preserving the same help/status node produced zero movement at both widths while all three choices still applied. Added a regression assertion to the project browser harness; no production traces, private logs or instrumented code retained. No duplicate patch.

**149. parallel-debugging** — PASS · source blob `8c84fa3b1ea65e09b606839a124885bdd3d19843`
  - Evidence: Separated competing explanations for theme smear: repeated rerender or network delay versus global color transitions inherited by idle controls. On frontend/src/PortalTheme.tsx:11 the theme is applied synchronously; on dashboard.css:118 rows transition color and background independent of navigation. The unchanged synthetic session plus before/after CSS transition list confirms the latter. No user data, DB rollback, or runtime change implicated. Other workers preserved independent scopes instead of duplicating this investigation.
  - Verification: Same rendered Settings route and same click before/after 045 with computed animation classes and properties, 14→0. Root received bounded patch and test results.

**150. post-patch-validation** — NOT APPLICABLE · source blob `fff1346bc3b8a58caf26e2ad2c9569d4a9f55acd`
  - Evidence: This workflow assumes an identified security remediation and exploit artifact. The verified worker changes (typography contract and numeric table alignment) are not security patches. Baseline-vs-fixed benign behavior was tested for 066 under 144; no adversarial reproduction, exploit creation or unrequested target probing was attempted. No security-patch signoff claimed.

**151. regression-hunt** — NOT APPLICABLE · source blob `b76d396a093c078dace9acb80007f92bd18e4360`
  - Evidence: This skill excludes general audits and requires a change-specific PR/commit regression campaign, including historical replay. The approved target is a single current portal tree for a full catalog audit; no regression-inducing commit was nominated. Focused behavior regressions have their own tests (e.g. profile_setup_smoke.py), not a replay campaign.

**152. reproduce-bug** — PASS · source blob `1f40f0031afebb4a78a8d632c2bba0d4e68bf66a`
  - Evidence: Independent functional UI reproduction in a new headless Chromium context: with an overscrolled fixed filter panel and a long host page, pointer wheel delta +420 moved the host by 420px on the exact baseline, 0px after the narrow 063 containment fix. Same control dimensions/content and wheel input both times; no production requests, user data, or hypothetical exploit. Separate touch metric confirmed baseline 14px vs fixed 16px, which demonstrates size only, not a physical Safari zoom capture.

**153. systematic-debugging** — PASS · source blob `62fc752aaef59a8bbed5d305f4cadc60f8ae07ed`
  - Evidence: Reproduced and localized the organization count-alignment issue to inherited table cell alignment plus missing tabular figures (not data or API ordering). Compared with audit table time/count CSS, applied the minimal paired header/body rule, then ran identical local Chromium probe on unchanged and patched CSS. Baseline false → fixed true in 144; LTR/RTL verified in 066. Separate evidence: Docker not found in 104 is an environment limitation, not an application fix.


### 12-code-review

**154. code-improver** — PARTIAL · source blob `56622aa9b6e4178de6466bebc887ccc16afd15de`
  - Evidence: The portal already has the owner’s explicit one-skill-per-worker review loop and bounded change queue. Recorded per-skill baseline, patch, checks, and residual concerns; running a second third-party code-improver workflow would conflict with the six-worker cap, requires an explicitly chosen separate reviewer, and offers no evidence the combined branch has converged. Kept independent integration pending rather than falsely certifying a clean review.
  - Verification: Checked current queue claims/dispositions, actual worker patch 008/045/088/106 paths and git diff --check; no external workflow scripts executed, no new workers spawned.

**155. code-review-excellence** — PASS · source blob `7ffef3d96996eaaa6ee7e1d17dd5ed7681969bb1`
  - Evidence: Cross-review: checked 099 and 100 patches where both touch backend/src/server.js (independent error middleware vs startup, no conflicting handler change). Compared readiness projected Prisma field names against current schema incl LoginWindow.digest, AppVisit.userId and SSO digests. Corrected 082 evidence/patch after parent noticed an existing cascade override, instead of reporting a nonexistent visual fix. Existing ENGINEERING.md already requires behavioral evidence and review.

**156. code-review** — PARTIAL · source blob `83183e0ad36fd0eef25d37c7e483284b7e34c1f0`
  - Evidence: Standards: locally reviewed the six worker patches against AGENTS.md/ENGINEERING.md and the exact baseline tree (all six pass git apply --check). No new runtime dependency, paid integrations, public demo routes or edits to upstream skills. Spec: compared changes to docs/09 dashboard, 15 management, 19 email, 20 identity/profile contracts: preserve VSPH marks, actor scoping/launch permissions, thresholds and 44px reveal target. CI and browser verification must still run on the combined branch; this was not a second independent review of every other worker's patch.

**157. differential-review** — PARTIAL · source blob `536e9258092876017b098f1712a92e7d06bb1480`
  - Evidence: Defensive diff review of 099/100/115/118/141 plus worker UI/docs diffs: 099 maps two known parser failures to generic 415, not raw bodies; 100 replaces the nine COUNTs with bounded projections and keeps the registry and audit-sequence sentinel; 115 pins the same browser dependency, 118 changes only cache-layer ordering, 141 only tests route bounds. Checked server callers and Prisma fields. No new authorization decisions, environment disclosure or broadened data recipients seen in the inspected changes. Not a final integrated branch security signoff; no adversarial steps.

**158. gh-address-comments** — NOT APPLICABLE · source blob `0ee19e080dc9f0b082157080d1e65511ddc49e7e`
  - Evidence: This work targets the current portal review branch and a skill catalog; no pull request comment, review-thread URL, or request to respond to reviewers was supplied. Nothing in the issue-specific workflow warrants selecting unrelated comments, contacting reviewers, resolving conversations, or posting changes to a PR. This is not a claim that the repository has no PRs.

**159. receiving-code-review** — PASS · source blob `950da7b74bf6dbed6b8726d12ddadd65a9f5fda7`
  - Scope: Verified individual suggestions against the current tree before accepting any change; no identified review comment to reply to or public review communication authorized.
  - Evidence: Strict TypeScript passed on original tree, candidate layout repro/after confirmed in Chromium and rejected forcing framework/animation replacements; candidate Docker cache-layer suggestion independently validated with manifest-only npm ci plus Prisma generation. Applied review discipline rather than changing policy files.

**160. requesting-code-review** — PASS · source blob `68d338a58ecdd8b77bfbb519b781ef223dbbb842`
  - Evidence: Sent parent integrator an explicit independent review request for the four worker patches against the verified remote tree, including acceptance criteria for computed colors, transition count, selected export cardinality and disposable-only fixture setup. Specified the previously easy-to-miss dedicated record export smoke and new Python guard check. Did not ask an external person, merge, or declare review approval prematurely.
  - Verification: Handoff delivered to active coordinator; checked frontend/tests/record_export_smoke.py and scripts/compose-smoke.py gate distinction.

**161. review-walkthrough** — NOT APPLICABLE · source blob `fff168a0e0edd2d80843a07e516c749e11da7b1e`
  - Evidence: Only triggered by an explicit request for an interactive HTML diff walkthrough. User asked for applying the catalog to the portal, written progress, and a review of verified changes; there is no agreed final combined diff yet. Individual patch/evidence records already exist and the repo's TCT tracker remains authoritative. No publication or review submissions.

**162. show-me** — PASS · source blob `f0ccd047c136d7b702b385e0ecad775ccb773eae`
  - Evidence: The concrete visual evidence for this audit is the frontend’s sampled dashboard/Users screenshots and intact details at 375, 768 and 1440px; they directly show stacking and independent table scrolling. The access/evidence contracts already separate actor/session, authorized catalog and native product boundaries. No request for a new tutorial or speculative HTML mockup; audit ledger links the behavior to tested changes rather than committing screenshots of accounts.

**163. spec-to-code-compliance** — FIX · source blob `b10d8a081c39dd8f89bdc0559da3074f367ec869`
  - Scope: docs/06_design.md incorrectly prohibited all invitation wording after the opt-in invite flow was added. Corrected the design requirement to distinguish one-time manual password disclosure, provider acceptance, and unconfirmed inbox delivery. Behavior unchanged.
  - Evidence: Traced identity/app contracts, selected/filtered export and audit behavior against runtime API clients plus UI; confirmed concrete docs contradiction against docs/19_ACCOUNT_EMAIL_CONTRACT.md, management.js delivery result and Administration.tsx accepted/failed branches. Verified links, assertions on actual code and git apply --check; not an exhaustive formal proof.

**164. visual-pr** — NOT APPLICABLE · source blob `28fc3324e6c7dc91b7140728347afcd5f4c430b8`
  - Evidence: visual-pr describes publishing a PR and changing its external description only when explicitly invoked. The user authorized skill application on the existing portal branch, not a new PR, PR body changes, or merge; no externally visible GitHub action taken. Patch and verification summaries are available to the root for final branch handoff.


### 13-security

**165. agentic-actions-auditor** — NOT APPLICABLE · source blob `efdeacdf470d5bd1d714ca231d6276f086214971`
  - Evidence: Both repository workflows are build/test acceptance jobs (portal-auth.yml, portal-compose.yml), not agent integrations. Their steps use checkout/setup-node/setup-python, subprocesses and database/browser checks, with contents: read; no Claude, Codex, Gemini, GitHub inference, local composite agent or AI prompt wiring to audit.
  - Verification: Inspected all .github/workflows files and their uses fields. No remote triggering, scanning, exploitation or CI permission changes.

**166. attack-tree-construction** — PARTIAL · source blob `b58a37e6dabcbda17838e0300bd27183f6d860e0`
  - Evidence: Defensive scope only: docs/12_SECURITY.md and server.js document current role checks, authorized org/app assignments, session boundaries, origin/CSRF controls, generic errors and auditable operations. Did not develop attack paths, plan penetration tests, generate exploit scenarios or probe live infrastructure. Refer to existing control contracts and regression tests rather than adding offensive content.

**167. audit-context-building** — PARTIAL · source blob `5f25f70751c688685e22f40ddae125d9411d2b77`
  - Evidence: Mapped defensive ownership rather than performing vulnerability hunting: server.js principal resolves the verified session; access.js allowedApplications and recordAuthorizedLaunch use the app policy, management.js registerManagement checks an active superadmin and verifies the current actor again in the mutation transaction. Frontend route and sameIdentityLease checks restrict presentation, not backend authority. docs/08_AUTH_ACCESS_CONTRACT.md and docs/20_IDENTITY_INTEGRATION_PROFILE_CONTRACT.md cover the boundaries; no production probes or new per-function security dossier.

**168. entry-point-analyzer** — NOT APPLICABLE · source blob `a9807fe70afc4149acc8b0cd7474096341c129de`
  - Evidence: Tracked portal product sources comprise React/TypeScript and Node/Express with Prisma/MariaDB; no Solidity/Vyper/Move/Solana Rust/TON/CosmWasm program, contract manifest or on-chain state mutation entry point exists. Did not install or run an on-chain analyzer, substitute offensive HTTP reconnaissance, or treat skill-library examples as project contracts.

**169. sast-configuration** — PARTIAL · source blob `3dd02c74b2a4f1b7702c154213d79a7a04b1e720`
  - Evidence: Inspected .github/workflows/portal-auth.yml and portal-compose.yml. They include npm dependency audit, TypeScript, browser and DB gates, but neither is a first-party SAST rule pack. No Semgrep, CodeQL or Sonar scanner installed and no existing rule config; registry metadata scanning is not SAST. Did not enable a hosted analyzer, grant workflow security-event write permissions, install a service, or disclose source to an external scanner. Proposed optional repository-owner decision on JS/TS CodeQL or vetted offline rules.

**170. security-best-practices** — PARTIAL · source blob `45ccbd8d671c4c4cc3e7e0645a16a3f80ec50de7`
  - Evidence: Defensive source review: Express creates HttpOnly, SameSite=Strict cookies and secure mode for production, enforces canonical host/HTTPS, origin/CSRF for writes and no-store/nosniff framing protections; account-email policy stores hashed one-time links and requires synthetic transport in tests. React uses typed DTOs, renders text instead of raw HTML and isolates nonsecret theme preference in browser storage. The Python pre-migration runner guard was hardened under 106. No new external service, weak default, attack reproducer or production testing performed.
  - Verification: Read framework-specific Express/React guidance, backend/src/server.js/config.js and documented mail lifecycle; searched all frontend TSX for raw HTML injection. Static scope only, not a security certification.

**171. security-ownership-map** — PARTIAL · source blob `0164d0d8809825dc5bccc99e87cafb8345a6be72`
  - Evidence: Mapped stewardship-relevant source boundaries to portal auth/account-email, access registry and SSO modules plus the ticket reviewer/writer policy. The provided checkout is a tree-equivalent integration snapshot with a different commit history from the published branch; git-blame authorship or bus-factor counts from its history are not reliable. No CODEOWNERS file in .github; do not infer maintainers, export identities or grant access from commit counts. Personnel attribution not verified.

**172. security-requirement-extraction** — PASS · source blob `a56194330bf9f70cc78a24539d1ce6c5fea8845d`
  - Evidence: Mapped real acceptance criteria: current superadmin required for management/audit; current account and last usable superadmin protected; reset revokes existing sessions. Requirements are in docs/12_SECURITY.md, 15_MANAGEMENT_CONTRACT.md and 19_ACCOUNT_EMAIL_CONTRACT.md, implemented in management.js/management-policy.js/account-actions.js, and named auth/account-actions tests cover them. No certification or compliance claim inferred.

**173. security-threat-model** — PARTIAL · source blob `abd3c1c95d49c4e0e0664f198f4bf168c6291aec`
  - Evidence: Verified the existing defensive security model in docs/12_SECURITY.md and the portal auth/identity contracts against the code ownership mapped in #167; separate portal, CRM and LMS trust domains, local-only Compose startup and private integration configuration remain in place. No deployment/production authorization, attacker workflows or explicit new threat-model deliverable; did not invent deployment exposure or run probes.

**174. sharp-edges** — PARTIAL · source blob `44ea7876d7e5f3b5599c64684eb1a02c1500cb7a`
  - Evidence: Applied to appropriate defensive configuration ergonomics only: .env.example leaves DB/bootstrap/integration secrets blank, optional mail disabled, and scripts/verify-env-example.py validates a disposable copy without replacing a user's .env. backend/src/config.js distinguishes local vs nonlocal, rejects incomplete settings, and refuses unexpected origin/host combinations. No exploitation, crypto analysis or real credential access. No additional speculative configuration switches added.

**175. stride-analysis-patterns** — FIX · source blob `458a8074cda1ef9b24fa8cbbda6dc0a7498426d2`
  - Evidence: Added a concise six-category defensive control map to docs/12_SECURITY.md, relating browser→portal→database/product boundaries to existing session/auth, transactional authorization, audit, redaction/no-store, workload bounds and native binding controls. Cross-checked server.js, management.js, security.js and 08/17/20 contracts; highlighted unpaginated management snapshot separately from audit. git diff --check passed. Documentation only, no attack reproduction or configuration changes.

**176. supply-chain-risk-auditor** — PARTIAL · source blob `83affaaf2841182c5eb610338256f7f540b270aa`
  - Evidence: Local manifests/lockfiles: 5 direct / 74 resolved frontend entries, 4 direct / 211 resolved backend; 74/74 and 211/211 have integrity fields and resolve to registry.npmjs.org; all nine direct dependency versions are exact. Install hooks are declared by esbuild 0.25.12, optional fsevents 2.3.3, prisma and @prisma/engines 7.10.1. Backend CI has a high-severity npm audit gate; this local inventory does not establish current advisories, publisher concentration, archive status or absence of risk. No dependency hooks or third-party collector executed.

**177. threat-mitigation-mapping** — PARTIAL · source blob `c1efac0676bf9754b163aae1dded7be7696c8bf1`
  - Evidence: Mapped preventive controls (strict same-origin requests and server-side explicit scope grants), detective controls (sanitized append-only audit events, actor/result) and corrective controls (account/session and scoped product binding revocation) to code and docs. 12_SECURITY and 17_AUDIT_LOG_CONTRACT are authoritative; production perimeter/backup verification is not possible from this branch, and no external attack/probe was conducted.


### 14-database

**178. database-migration** — PASS · source blob `c5a4e4273866a7dd4e8bfd09ab2224300ac06475`
  - Evidence: No schema change is necessary for this skill pass. Portal uses checked-in Prisma/MySQL migrations and a persistent Compose volume, with migrate-before-backend startup and explicit CI status/drift verification. New historical dates remain nullable; product integrations and VSPH seeding are additive rather than recreating accounts. Preserve the documented backup/restore release gate, do not edit historical migrations or simulate rollback by dropping tables.
  - Verification: Enumerated migration directories and inspected SQL for DROP TABLE/TRUNCATE, compose dependencies and CI migrate diff. No DB was modified by this review and no live migration was claimed.

**179. postgresql-table-design** — NOT APPLICABLE · source blob `40133536f73d0d345dd159d41c2e2b93c0a67bd6`
  - Scope: No PostgreSQL schema belongs to this requested portal branch. Do not impose PostgreSQL-only GIN, enum, exclusion or partition techniques on the MariaDB implementation or reach into the separate LMS repo.
  - Evidence: backend/prisma/schema.prisma provider mysql and migration_lock provider mysql, Compose MariaDB service, Prisma MariaDB adapter; schema contains explicit composite keys/grants and indexes. PostgreSQL docs focus checked against actual target.

**180. prisma-8** — NOT APPLICABLE · source blob `abcd41f8f78193d8e268b4d99343be5eff7c45ee`
  - Evidence: Explicit skill exclusion: backend/package.json and its lock pin Prisma ORM 7.10.1 @prisma/client with @prisma/adapter-mariadb. backend/prisma/schema.prisma and pre-existing migrations are not Prisma 8's contract format, and no @prisma/orm-* package or Prisma 8 upgrade is requested. No migration or dependency changes.

**181. supabase-postgres-best-practices** — NOT APPLICABLE · source blob `6400792389dfcc82c81953054e546bd72ebcd259`
  - Evidence: App Portal Prisma provider is mysql with @prisma/adapter-mariadb and its Compose database is MariaDB, not Postgres/Supabase. Postgres RLS, pg_stat, index types, triggers and migration advice cannot be copied here; downstream LMS database is outside this branch.

**182. supabase** — NOT APPLICABLE · source blob `66093e0a0f8d9268094c1a4b38c04419b787ca89`
  - Evidence: This portal owns a Prisma MySQL/MariaDB database and Express cookie session system. There is no Supabase client, Supabase migration directory, PostgREST API, Edge Function, Storage client or RLS schema in either application manifest. No provider resources are needed to implement the current portal, and the user deferred photo storage.
  - Verification: Checked backend/prisma/schema.prisma provider, both package manifests, compose DB service, and profile settings. No external vendor project touched.


### 15-performance

**183. best-practices** — FIX · source blob `54e6c16cd981be84f25804ff7c1bffa4bc5cefa4`
  - Scope: The Express API had no-referrer, deny framing and nosniff but nginx-served HTML did not. Apply the same headers to the SPA entry document (including fallback navigation); retain existing asset/proxy behavior and no-cache. Adds local Compose smoke assertions.
  - Evidence: Inspected frontend package/runtime/HTML, metadata, clipboard failure handling and API/static header owners. Verified nginx index-location directive map and SPA fallback, syntax-checked Python regression, and validated patch. No nginx/Docker binary locally; actual response test belongs to hosted Compose gate; no live probes.

**184. core-web-vitals** — PARTIAL · source blob `60343a52d1832f89eb0ebf6722f4d150fe806777`
  - Evidence: Followed the measurement workflow on a local built sign-in route, synthetic in-process API, one unthrottled Chromium session per viewport. Raw buffered observers: 390px dark H1 LCP candidate 840ms and non-input layout-shift sum 0.0104; 1440px light IMG candidate 516ms, shift sum 0.00377. Previously measured 51px Settings shift (#060) was user-triggered, not evidence of poor field CLS. No production CrUX/RUM p75, INP claim, telemetry deployment or additional speculative preloads.

**185. fix-layout-shift** — PARTIAL · source blob `e4d9d2706d8531237d103d1d6fd37f4e1623d488`
  - Evidence: Actual production frontend, synthetic session/empty catalog, no database writes: instrumented Layout Instability API, six routes at 375 and 1440, 150ms delayed APIs and 400ms lazy avatar. Profile, Settings and all three management lists reported 0 at both widths; dashboard 0 desktop and 0.00664 mobile when longer empty-state text wrapped. No large fixed blank region added for negligible movement. Nonempty organizations, real network distributions and post-interaction video were not part of this measurement.

**186. performance** — PARTIAL · source blob `913a36c6ad869d530053f20fd05698804cb24e3e`
  - Evidence: Measured fresh Vite output, not an estimate: public entry index-CnbKfeRj.js 489.15 kB raw / 139.06 kB gzip; local avatar already separate (412.88/96.56 kB). Dashboard is statically imported by AuthPortal, so admin/audit code lands on anonymous login. Coordinated one change owner, worker 1 #189, to avoid competing route-split patches. Branding images are 30,324 and 29,896 bytes in WebP with reserved dimensions; no remote font load. No physical-device/Lighthouse field score claimed. Independent post-change Chromium instrumentation at eight route/role combinations confirmed both privileged chunks absent for signed-out and ordinary actors (including direct links), both absent on the superadmin dashboard, only Administration on /admin/users, only AuditLog on /audit-log.

**187. python-performance-optimization** — NOT APPLICABLE · source blob `32d8363f3d69f19f77368724690269e79b604f88`
  - Evidence: No Python executes on the production portal request path. The browser harness and Compose verification use Python for orchestration and bounded waits, not for app rendering or DB service. Profiling those with NumPy, native extensions, or an always-on production Python sampler would not improve portal response time. The actual JS export bottleneck was measured and treated separately (088).
  - Verification: Verified Node and nginx Docker build/runtime stages, no Python runtime service source and Python fixtures under frontend/tests/scripts. No live profiler or dependency added.

**188. vercel-optimize** — NOT APPLICABLE · source blob `c8a6d6d7075b2cc3f7921da89de86e6926f78985`
  - Evidence: This rubric requires deployed Vercel telemetry (route usage, costs and project ID) before recommendations. Portal review is a Vite SPA with frontend Dockerfile building assets for nginx and Compose running Node/MariaDB; no Vercel target or live telemetry requested. Did not infer costs from static code or touch another VSPH product’s deployment.

**189. web-quality-audit** — FIX · source blob `581ec7c5e8e05e6ac93d99d872906595581efc42`
  - Evidence: Public entry contained all management and export code, even for ordinary users. Two superadmin-only route components now load on demand behind existing AuthPortal and Dashboard role checks. Sidebar and main remain usable during load, with accessible fallback and recovery after a failed/stale chunk. Frontend build entry ~489KB → 324.48KB raw, ~139KB → 95.01KB gzip; private management payloads remain validated.
  - Verification: npm run build (strict tsc and production Vite) and new offline Chromium regression passed anonymous/ordinary/reserved-admin/owner gates, deferred focus, principal demotion during suspended import, failure, full reload recovery and navigated audit/org pages. Existing layout/contrast and motion checks from 008/045 reused. No live Lighthouse/CWV field data claimed.


### 16-accessibility

**190. accessibility-compliance** — PARTIAL · source blob `d77b1c59d48d18efcccaf921ee35ea55206c5f45`
  - Evidence: Actual Chrome/Playwright at 390 and 1440: first Tab reaches Skip to content; Enter focuses main; Ctrl+K focuses app search; Escape closes results while retaining focus; reduced-motion clear-control duration is zero; Dark radio checks and live status announces Theme preference saved. Sample contrast pairs exceed 4.5:1 in 033. This is not a WCAG certificate: physical screen-reader, 200% zoom, full color contrast and all flow combinations were not audited here.

**191. accessibility** — PARTIAL · source blob `22a244430f890fe44cbd7a50590d5cbf8528c77b`
  - Evidence: Measured rendered WCAG-relevant behavior rather than claiming compliance: Chromium accessibility snapshots at 390/dark/reduced and 1440/light exposed named Email, Password, Remember me and Sign in controls; Tab follows Email→Password→Show password, Space activates reveal, updates accessible name and aria-pressed. Additional checks #023/#036 verified error focus, target sizes and text contrast. Native screen readers, full automated WCAG gate and every authenticated state were not verified.

**192. better-accessibility** — FIX · source blob `e882d3cb0aee1ed4beb2f8f85a03b8ed79aedd9b`
  - Scope: Clipboard confirmations in all management exports and the Audit log mounted the live region with its text, which can leave a screen reader unaware of success. Mount an empty atomic polite status first; insert the existing visible toast into that same node on success. Preserve failure alert/dismiss, count and timing.
  - Evidence: Inspected keyboard/focus, dialogs, labels, zoom & reduce handling across app; 30 local Chromium AX trees (15 routes × 360/1280) had no unnamed exposed link/button/textbox/checkbox/radio/combobox. New code typechecked and production-built; local clipboard write on Users proved the same preexisting DOM status node changed to “1 user copied” and only one toast rendered; Audit empty status verified. Actual screen-reader speech not tested.

**193. screen-reader-testing** — FIX · source blob `8d6c003befb793a0fc298fd96e42cc60f175b7e8`
  - Evidence: Browser QA exercised keyboard and role semantics (190), but repo evaluation docs had no actual assistive-technology check. Added a concise repeatable NVDA/VoiceOver fixture checklist for invalid fields, search announcement/focus, named menus/dialog step/focus return and mixed row selections/copied status. Static checks tied instructions to existing labels, progressbar and indeterminate checkbox. git diff --check passed; no NVDA, JAWS, VoiceOver or TalkBack speech output claimed.

**194. wcag-audit-patterns** — PARTIAL · source blob `c071acee41a2a2c7d4df04da7281d193215dfca7`
  - Evidence: Fresh 375px reduced-motion Chromium checks on 9 routes (login, password reset, dashboard, profile, settings, audit log, users, user detail, not-found) found lang=en, exactly one main landmark, no missing image alt, and no visible input/select/textarea without an associated label or ARIA label. Keyboard focus/clear/rail checks passed in both motion preferences; 36 route/width combos had no overflow. A subset screen is not WCAG certification: physical assistive technology, speech input and independent disabled-user testing were not run.


### 17-seo

**195. ai-seo** — NOT APPLICABLE · source blob `2869ca89116540ad34437c90888a9322553dc69d`
  - Evidence: This is a private authenticated operations portal, not a public reference intended for AI citations. Account/administration routes require real authorization; creating agent-readable account catalogs, llms.txt listing tenant data, or public SEO endpoints would conflict with the access boundary. No need for AI discovery changes.

**196. programmatic-seo** — NOT APPLICABLE · source blob `09a87f78a6f86e30a4333a7f7623425588b13961`
  - Evidence: frontend/index.html deliberately sets noindex,nofollow and Organizations/Applications/Users list records are private authenticated data, not a public keyword directory. Publishing generated per-organization SEO pages or a sitemap of user/app records would counter that privacy requirement.

**197. schema** — NOT APPLICABLE · source blob `a152e5e59496740caf18ba0f0c74f4ef0e383c39`
  - Evidence: There is no SEO-facing public product, review, FAQ, recipe or candidate rich-result page or schema.org markup in app src/index.html. The intentional noindex directive and private tenant record scope take precedence; kept private user/org/app data out of JSON-LD.

**198. seo-audit** — PASS · source blob `8e969c81b41f5ebc820de2ecd51a7c8ab85847c0`
  - Evidence: Checked production HTML entry frontend/index.html: meaningful sign-in title and description, lang=en and an intentional robots noindex,nofollow. All authenticated areas derive routes/actors from session and do not require public sitemaps, indexing or promotional schema. SEO goal here is *not* to grow traffic; no private portal source, URLs or account data submitted to external crawlers or Search Console.

**199. seo** — NOT APPLICABLE · source blob `015c2f589896bcb0b08b5b77e058ca3bedcfe9b7`
  - Evidence: VSPH portal is an authenticated internal launcher, not a public acquisition page: frontend/index.html deliberately sets robots noindex,nofollow and a generic sign-in description, locale en and title; client supplies route-specific titles including NotFound. No public catalog, sitemap, structured user/tenant entities or AI-discovery feed should be added to improve indexing. Robots is not access control; API auth remains independent.

**200. site-architecture** — PASS · source blob `870d187c42ab3c5d748fcae46284583e62ad0dfe`
  - Evidence: Authenticated IA matches the explicit operator workflow: portal-routes.ts defines three admin collection destinations and scoped record pages; Administration.tsx links each detail back to its own collection. Audit log is a standalone General destination, not an extra Administration tab. Account, settings and launcher have separate stable routes/titles. No public marketing hierarchy or vanity SEO pages needed.


### 18-devops

**201. cloudflare-deploy** — NOT APPLICABLE · source blob `e2d73abb7e5a550af3d9e40797a28259bddba97d`
  - Evidence: No Cloudflare deployment was requested; this is a review branch with local Compose runtime. Neither a root Wrangler manifest nor an approved target zone was found. docs/13_OPERATIONS.md keeps gateway/TLS/deployment separate; do not modify app.vsph.in or adjacent CRM/LMS workers for an audit. No remote configuration, authentication or deployment performed.

**202. deploy-to-vercel** — NOT APPLICABLE · source blob `f3bb68ba31294f0edf81fdb326ddc2666a24e0e0`
  - Evidence: No Vercel preview or production deployment requested. The portal's verified delivery target here is the existing review branch with root compose.yaml, local Nginx/Vite and backend Dockerfiles; deployment would publish private source or service outside the specified task. No provider CLI, publication, DNS or secret access.

**203. deployment-pipeline-design** — FIX · source blob `af677b4ff576edd4bfc9db9d0b4326be3c81eeae`
  - Evidence: CI push gates were limited to two historical branch names; other review branches could not request the same checks without a PR. Added optional workflow_dispatch to both read-only verification workflows and documented GitHub’s default-branch availability condition. Parsed both YAML files and verified unchanged push/PR filters, existing job definitions and contents:read. No CD, deployment, credentials or live workflow run added.

**204. devcontainer-setup** — NOT APPLICABLE · source blob `7e00563a8557433e768ae46427e768f54d3702eb`
  - Evidence: No .devcontainer or request to switch editors/AI runtime. README and docs/16_LOCAL_COMPOSE.md describe the owner-approved one-command Windows/Linux Docker Compose setup; adding a Claude-specific devcontainer and additional credential/cache volumes would introduce a second environment, not fix the portal.

**205. finishing-a-development-branch** — PARTIAL · source blob `fa8aecaf8813f1b19d19996f7957d1b0121f2d9c`
  - Evidence: Per-user instruction current feat/portal-compose is the target, not main. Isolated worker snapshot matches the pinned tree, and separate patches apply cleanly. Parent owns integration and full combined tests; partial unit/browser checks do not authorize merge, PR, force-push, worktree destruction or deployment. No branch finalization performed prematurely.

**206. gh-fix-ci** — NOT APPLICABLE · source blob `76bdeb6a7bff93cbe924c0652f1fd7a3c3ffc46c`
  - Evidence: No failing PR check or run was supplied for this baseline. Audited the two actual portal workflows and verified a reproducibility issue under #115 rather than claiming to repair a nonexistent CI failure; no PR, credentials or external job logs opened. A failure on the eventual integrated commit would be a separate concrete input.

**207. git-advanced-workflows** — PASS · source blob `f91082a8e145ee07d46dc13dcc7cc176b99074bc`
  - Evidence: Worker edits in isolated git clone; both clone and integration baseline resolve to tree 8bfcf637e5f255d91316d38669dad430c87e7bd6. git apply --check succeeded per worker patches 038, 066, 175 and 193 against untouched baseline. Overlap 042/046 was reconciled without rebasing or duplicating shared work. No main writes, force push, destructive reset or merge.

**208. github-actions-templates** — FIX · source blob `d8a3d05497c3a46b2452d1f887895b5dc7bcab1d`
  - Evidence: portal-auth.yml runs npm test, Prisma migration/diff and full browser tests, but push triggered only on the former feat/portal-auth-crm branch; the active feat/portal-compose branch only had the narrower Docker smoke push gate. Added current review branch to the full suite push trigger; preserved path-scoped PR checks, read-only token and unchanged jobs. Parsed both YAML versions and validated exactly one review branch was added. No main trigger, deployment, secrets or outbound contact added.

**209. netlify-deploy** — NOT APPLICABLE · source blob `52075090a6644b104fc34837c9923b403d949369`
  - Evidence: No Netlify configuration/linked site in repository or runtime manifests; the existing app uses Compose with same-origin proxy/server routes. User authorized branch changes and local review, not hosting a site. Did not install Netlify CLI, link a site, request credentials or deploy a preview.

**210. render-deploy** — NOT APPLICABLE · source blob `a0f78c13b07df3def82c16bccf4a1c17c4d8e30d`
  - Evidence: The existing product API deployment is not the app portal target. The audited portal branch has Compose build/runtime and production deployment gates rather than an authorized Render service or render.yaml. Did not create a Render Blueprint, inspect sensitive service variables, deploy the portal or modify the LMS.

**211. using-git-worktrees** — PASS · source blob `1381dacb3516b94382dd6ec736ede21ee8ede2b3`
  - Evidence: w2 is already a separate private Git clone with its own index/worktree and detached base tree 8bfcf637e5f255d91316d38669dad430c87e7bd6. git rev-parse verified independence from the integration checkout; tested changes supplied as individual patches. No reset/switch of user work, nested clone, main update or deploy.

**212. vercel-deploy** — NOT APPLICABLE · source blob `a7e6faf3b999d31e8224e232d39fbf58952b7a5b`
  - Evidence: Second Vercel deployment workflow in the source catalog, assessed separately. There is no request to deploy the portal to Vercel or to publish an anonymous preview; doing so would conflict with review-only intent and the existing local Compose target. No deployment or fallback upload performed.


### 19-observability

**213. distributed-tracing** — PARTIAL · source blob `2ae052f1f640f4302eefda0720243af477f99781`
  - Evidence: No Jaeger, Tempo, OpenTelemetry or trace-exporter in the Node, frontend or Compose runtime; management audit timestamps/action codes are business events, not end-to-end spans. Optional SSO crosses an external product boundary, but no deployment, sampling policy, recipient or approved telemetry destination was supplied. No tokens, callbacks, email or request details were shipped to tracing. Distributed measurement remains unverified.

**214. grafana-dashboards** — NOT APPLICABLE · source blob `0d67ccf0e7e28208378831cf38f969621b48c62d`
  - Evidence: No Grafana resource, provisioned dashboard, Prometheus scrape, metrics datasource or telemetry endpoint in portal Compose, runtime manifests or operations contract. /healthz and the privileged user-facing audit event table solve different jobs; inventing service metrics or sending portal event data to a provider would not satisfy this skill. No external dashboard, credentials or alerts provisioned.

**215. prometheus-configuration** — NOT APPLICABLE · source blob `f38371dd5bc691e97c11709298a61060928f1ade`
  - Evidence: No Prometheus server/scrape config, prom-client, Grafana dashboard or monitoring cluster is in the portal source or Compose topology. Existing readiness/Compose health and application audit logs serve different purposes. Introducing a metrics service, exposing endpoints or shipping telemetry was not requested.

**216. python-observability** — NOT APPLICABLE · source blob `5d3b9c844469926164d349be4f91fa80d6e3d927`
  - Evidence: No Python service entry point: Python files are local smoke/tests and no FastAPI/Django, structlog or metrics exporter is deployed in the portal. The actual Node startup emits intentionally generic operational messages; audit operation codes are bounded and separate from server diagnostics. Did not add private-payload logging, external tracing or production Python middleware.

**217. sentry** — NOT APPLICABLE · source blob `c94f7efa9d513f381d5fcd07912d56581ec3dc2a`
  - Evidence: No Sentry dependency or SDK usage in the frontend/backend manifests/sources and no Sentry issue, DSN or monitored deployment supplied. The feature is local branch review, not investigation of private production events; used existing browser/CI evidence instead, no Sentry authentication or telemetry.

**218. slo-implementation** — PARTIAL · source blob `f740d0975b0b1004cb52e2e3293118f5fbd02dc0`
  - Evidence: Mapped prospective availability/latency indicators to same-origin session lookup and successful authorized launches; expected 401/403/404 grant denials are not backend availability failures. Repo currently supplies health/readiness and CI, not a deployed observation window, request histogram, agreed target, budget or on-call policy. No invented uptime or 99.9% commitment, and no production monitoring changes.


### 20-documentation

**219. architecture-decision-records** — FIX · source blob `c3170c4044880480f2c4c0ee8f2b3b3df1006f31`
  - Evidence: docs/14_DECISIONS.md is the project’s existing decision index with D-001 through D-016, confirmed/deferred/authorized status and links by ticket; docs/20_IDENTITY_INTEGRATION_PROFILE_CONTRACT.md carries current TCT-012 context and consequences. Two blank lines incorrectly split D-014 to D-016 out of the Markdown table. Removed separators only; structural assertion verified every decision is contiguous and all 16 IDs are in order; git diff --check passed. No duplicate ADR system or new architecture introduced.

**220. changelog-automation** — NOT APPLICABLE · source blob `babb783123990bd403157bfd1de271d2224be833`
  - Evidence: The current branch is for review; no release/version or publishing workflow requested. Checked repository root, existing CI workflows and recent git subjects; STATE.md and TCT ticket histories already record milestones. No changelog generator, semantic-release commit convention, fabricated release date, tag or GitHub Release introduced.

**221. doc-coauthoring** — NOT APPLICABLE · source blob `a5a69839ef4a161131d80b6daef10037a9686f4a`
  - Evidence: This is a facilitated human co-authoring and reader-testing workshop. The request is a repository audit, not a new substantive document or a new decision to solicit; existing docs/01_INDEX.md and docs/08_AUTH_ACCESS_CONTRACT.md through 20_IDENTITY_INTEGRATION_PROFILE_CONTRACT.md already organize the product guidance. Source-backed design documentation is addressed separately in #011; did not invent stakeholder tests or duplicate that document.

**222. docx** — NOT APPLICABLE · source blob `59f6946d1cb319fc5043ea707c3333ca400c9ec9`
  - Evidence: No .doc/.docx input, schema or user-requested Office document for this audit. Actual product exports explicitly target TXT/JSON/CSV/copy and browser print, not OpenXML. Adding Word support or manufacturing a document with portal users/records would be an unrelated product/data scope change.

**223. internal-comms** — PARTIAL · source blob `a2df27c62a83383aba453ea39f2dc82e13ba1828`
  - Scope: The applicable communication is the audit handoff to the requester, not a company announcement, FAQ or Slack post. Handoff uses milestones, concrete results, limitations and the next gate. No external reports or new portal code appropriate.
  - Evidence: Verified existing portal STATE.md and ticket handoff conventions; sent parent concrete updates naming proposed fixes, measured widths, exact local test status and pending hosted Docker gate. No fabricated completion or external recipients.

**224. openapi-spec-generation** — FIX · source blob `6f86431cdd092ff5edfc8b70b2a0d30481428da8`
  - Evidence: Added and indexed an explicitly scoped OpenAPI 3.1 contract for GET /apps and GET /apps/frequent (not an API-wide spec). Verified both session cookie variants, actor ID, ordering and DTOs with config.js, server.js, access.js, registry.js and portal-api.ts; documents empty successful lists, 401, 403 and sanitized 503. PyYAML parsing, local reference resolution and Draft 2020-12 schema checks passed with valid and invalid synthetic envelopes. No external validator or production endpoint used.

**225. pdf** — PASS · source blob `948fbf6d02c4d0009349ff36e3dcc8b4c6c1aaa1`
  - Evidence: Executed a real Chromium print-to-PDF from the Users export with one synthetic record and no external services: 1 A4 page / 11,921 bytes, PyMuPDF recovered the selected record email and no sidebar or root chrome.

**226. pptx** — NOT APPLICABLE · source blob `95aea31e283f0bb3a11e1c5ff142cb18f1a73005`
  - Scope: The authenticated app has no presentation input, deliverable, acceptance test or runtime interaction: creating an unrelated deck would not improve the portal.
  - Evidence: Non-vendored tree has no .ppt/.pptx/.potx; application exports are TXT/CSV/JSON, clipboard and print, and no presentation format is in the scope/contract.

**227. writing-for-agents** — FIX · source blob `a37608daf6e835e767deecfb498facecaaba82ba`
  - Scope: Route auth/grant work straight to the implemented identity/SSO contracts and email onboarding changes to the separate mail contract. Keeps AGENTS short instead of restating changing rules or treating every task as an architecture survey.
  - Evidence: Compared AGENTS route table, START/STATE, actual docs/08, /19 and /20 headings and frontend/Node ownership. Validated all added relative pointers and patch applicability. No behavior or skill-vendor files changed.

**228. writing-guidelines** — FIX · source blob `63facf310252a990d154bed12b3dcdd295ba771a`
  - Scope: Separated the startup readiness check from sign-in in the Windows how-to: executable PowerShell command, exact expected service states, then a named sign-in link. A finished build is not a healthy stack.
  - Evidence: Applied the referenced Vercel Writing Guidelines to task steps and link labels; compared README, START and docs/16_LOCAL_COMPOSE.md:22 with actual Compose service names/healthchecks and supported /login. Site-specific MDX metadata and Vercel navigation do not apply. git apply --check.

**229. xlsx** — NOT APPLICABLE · source blob `1db3b2f0b0224cf8bcd0082aaf0a05752878ac75`
  - Evidence: No tracked workbook, formula model, or spreadsheet deliverable. The portal intentionally exports safe, flat CSV files, not editable XLSX financial sheets. Formatting finance cells or adding workbook macros would misapply this guide.
  - Verification: Reviewed tracked spreadsheet paths and frontend audit-export / admin-record-export. CSV serialization and escaping are covered by existing report export smoke tests; did not generate a workbook.


### 21-product

**230. ab-testing** — NOT APPLICABLE · source blob `ca458508b02ae91f6dd2f724ac0095eafa0e2996`
  - Evidence: No competing approved variants, stable population, consented analytics or traffic allocation in the private VSPH launcher; this is local branch QA, not an experiment rollout. Real admin actions and authorization should not vary by randomized cohort for this audit. No sample-size, conversion winner, telemetry or feature flag invented.

**231. analytics** — PARTIAL · source blob `5429676635189949c029bd9bfd537c1f3a5717f9`
  - Evidence: The portal has first-party event evidence for decisions: server-side launch history for Frequently visited and privileged actor/action/result events for accountability. These are not campaigns, session replay or conversion analytics. No business KPI, paid acquisition or tracker consent was requested; do not add third-party trackers or copy identifying account data into analytics.
  - Verification: Traced launch-history and audit event paths in backend/src, front-end Dashboard authorized filtering, and checked the application source for PostHog/GA/Mixpanel/GTM scripts. No third-party events fired or metrics invented.

**232. better-writing** — FIX · source blob `f52f9afef8d6a001beb9bccf26e921aeb4873587`
  - Evidence: Compared immutable TS/TSX interface strings across login, profile, admin, dashboard, audit export, forced password change and EmailAccess against better-writing/patterns.md and reporting.md. Four different transactional email operations collapsed into the same “Working…” message, losing the action when users needed to distinguish request-an-email from reset/set-a-password. Replaced with typed, action-specific in-progress pairs for each route. Typecheck/Vite build passed and the exact new Chromium test passed for all four routes with locally intercepted synthetic pending writes, busy form + disabled button; no email sent. Other reviewers independently cover filtered-count and empty-state wording; no new tone change.

**233. conversion-tracking** — NOT APPLICABLE · source blob `89c5e0573f631011a38ef0d77f73499dbd420163`
  - Evidence: docs/02_MVP.md specifies an authenticated launcher, local administration and opt-in product handoff, with no lead-gen, commerce, paid ad destination or signup conversion. Frontend entry and frontend/src/backend/src scan found no dataLayer, GTM, gtag or fbq hooks. Private audit/history are not conversions; no ad pixel, user identifiers, conversion send, or assumption about third-party account state.

**234. copy-editing** — PASS · source blob `2065709be9c2571fc34ad79a0f453fb040d8c1c0`
  - Evidence: Reviewed copy in Dashboard, AccountPages, EmailAccess, AuditLog and the three administration lists; checked no-grant guidance, app launch vs product activity, locally unavailable photo/email actions, specific export error fallback and signed-out email link wording. Existing texts state the user action without marketing claims; the unnecessary “N of N” unfiltered count is already fixed in 030. Did not reintroduce previously removed subtitles or change exact owner-approved action labels.

**235. copywriting** — PARTIAL · source blob `d70d0b8855f2dc1ed06b9d72a373cdc448ed4e8e`
  - Evidence: Approved task copy is already specific: Sign in to VSPH / Sign in, Add organization, Reset your password, and audit/export recovery have actual outcomes instead of conversion language. Copy for the new deferred admin failure names the missing page and provides one concrete reload action. Marketing testimonials, free trials and pricing pages have no place in an internal launcher.
  - Verification: Inspected the rendered login, organization and audit empty states, and source App.tsx, EmailAccess.tsx, Administration.tsx and AuditLog.tsx; a new deferred-page error/success distinction is evidenced separately in #189. No duplicate copy rewrite.

**236. cro** — NOT APPLICABLE · source blob `194df7e3b26a7ce523739053c06605cc22622a14`
  - Evidence: docs/02_MVP.md specifies login for existing users rather than a marketing, signup, purchase, subscription or lead funnel. Frontend has an explicit Sign in action and password recovery; these are product/account operations, not advertising conversion targets. No sales CTAs, social proof, analytics experiments, or speculative conversion redesign added.

**237. customer-research** — PARTIAL · source blob `6fb68214bda721ddeff6a63266ce6d0ceaddefc9`
  - Scope: The owner feedback is a valid single-source design signal, not evidence of general customer demand or research-backed personas. No external participants, testimonials, or outreach requested. No new product change from this research lens.
  - Evidence: Mapped actual instructions to observable portal: individually granted app visibility, condensed admin lists and editable access, plus real empty states instead of fake activity; docs/03, docs/06 and dashboard/admin components agree. Synthetic fixtures verify behavior, not user demand.

**238. humanizer** — PASS · source blob `64965f62df71424f22830047a1914f0c228de207`
  - Evidence: Reviewed the voice of account, login, management and audit tasks for generic sales framing, staged openers and repeated headings. The approved copy already names the result with no invented evidence: Changing your password signs you out of the portal on all devices; Choose a theme for this browser. Password limits and account-neutral reset wording are material security facts, not filler to remove.
  - Verification: Inspected visible text from App, EmailAccess, AccountPages, Administration, AuditLog, PasswordChange and Dashboard and checked for stock marketing phrases. Scope is interface prose, not vendored code, quoted legal copy, or third-party email template rewrites.

**239. improved-copywriting** — FIX · source blob `5fcadb9ca130d59f92a3b072e95f5604b4dba2cc`
  - Scope: Remove “Choose an app to open it” on All apps: especially misleading beside no authorized apps or failed catalog load. Keep query summary/Clear search only while filtering and the distinct actionable empty/error copy. No sales copy added.
  - Evidence: Observed conflicting instructions on original /apps with zero grants, success, catalog error, and actor mismatch. Typecheck + production build passed; Chromium on patched 390px fixture verified four states, Ctrl+K search -> query -> clear -> full list, and absence of stale instruction. Integrate jointly with independent #189 on the same JSX line.

**240. onboarding** — PARTIAL · source blob `519090b30db8bae9bdfcc83012a71f08fb3649fd`
  - Evidence: First-value path is invite/set password or administrator-issued temporary credential → sign in → assigned dashboard app → launch; name, photo and appearance are not setup gates. Dashboard.tsx gives a zero-grant account the administrator next step, and Administration.tsx offers a single create CTA per truly empty list. docs/19_ACCOUNT_EMAIL_CONTRACT.md explains expiring invitation recovery. Product-first onboarding guidance applies; no real cohort/drop-off/activation metrics were available, and a trial funnel, dummy data or re-engagement mail would be outside scope.

**241. product-marketing** — NOT APPLICABLE · source blob `a8197bddb8739b62c0e35504207d2565396d3915`
  - Evidence: Portal product scope and account roles live in docs/03_PRD.md and access contracts; existing authenticated users explicitly do not want sales copy. No public positioning exercise, ad spend, market evidence, competitor research or new campaign requested. No invented testimonials/ICP or unrelated .agents/product-marketing.md created.

**242. signup** — NOT APPLICABLE · source blob `1a507f48103480b344b2a31dd70a951b122d0904`
  - Evidence: This is invitation-only enterprise access, not public sign-up or free-trial conversion. Inspected frontend route and account email contracts: issued invite lets the recipient set their password; role, membership and product grants remain administrator-controlled and are not self-selected. Do not add social sign-up, a trial, bypass email verification, or collect conversion telemetry.

**243. taste-copywriting** — FIX · source blob `569ea990d25a54a31325dbe388a4e5a9340b96ce`
  - Evidence: A failed catalog request displayed two identical “Try again” buttons simultaneously for different sections; the accessible names did not identify their target out of context. Dashboard.tsx names them Reload apps and Reload activity, including app search recovery, and portal_browser.py now tests distinct recovery names. TypeScript+Vite production build passed. Actual Chromium synthetic 503/200 test saw both specific button names and no Try again duplicate, clicked Reload activity and observed successful recovery with zero writes. No sales copy or change to approved empty states.

**244. ux-writing** — PARTIAL · source blob `5ce630bfa51d9c2dc15100b57aeabd623d7599dc`
  - Evidence: Checked important state pairs rather than broadly rewriting approved text. Create your first organization describes zero total records; no filter matches offers a clear-filter path separately. Copied is set only after clipboard success. Bulk updates distinguish verified rejections with no changes from an unknown confirmation requiring reload. New loading and retry labels from #189 also identify the affected page. These are practical, specific and non-blaming.
  - Verification: Reviewed actual Administration/AuditLog bulk/clipboard workflows, Dashboard search and the new route-failure Chromium acceptance. The portable SKILL.md was available, but its optional product overlay/checker and detailed references were not present locally; no external script executed.


### 22-agent-workflows

**245. build-iterated-agentic-loop** — NOT APPLICABLE · source blob `6ac5e0e4f81d52fe0657745257d15e3aa9d160ae`
  - Evidence: The portal uses npm ci and scoped code/Docker verification workflows; this request is a bounded audit of an existing branch, not a permanent GitHub Actions coding agent. Installing a scheduled PR-writing workflow, storing new agent secrets or creating recurring PRs would add authority/cost outside this review.

**246. define-goal** — PASS · source blob `87f111bd700e0d993465f7ac741847b5daee57d6`
  - Evidence: Success criteria already pinned by the authorized task: ordered 22-folder/256-entry inventory, six workers, one active skill per worker, concrete portal-specific evidence for every disposition, verified patches against one baseline and no main/deploy. queue.py serializes claims/completions with transactions. Exact source/target are known, so no new goal service, interview or scope expansion necessary.

**247. design-control-loop** — PARTIAL · source blob `c9abc1b884d6002b4b76a7f611cf7686e91d59c8`
  - Evidence: Applied the feedback-loop discipline to this finite audit: ordered queue/sensor, one claimed skill per worker; bounded diffs returned to a separate integrating reviewer; check failures prevent accepting a fix. The portal already has CI regression gates. A permanent scheduled code-writing agent that opens unsolicited PRs, uses vendor secrets or modifies future runs was not requested.
  - Verification: Inspected queue claim/complete and branch CI workflow files; 189 verified from bench to production browser before admission. No new scheduler, workflow_dispatch, credentials or PR created.

**248. dispatching-parallel-agents** — PASS · source blob `3fa091b348bbe0a18eaa0e17e9092c97f7005cbe`
  - Evidence: Six-worker ownership verified from live shared queue: each active job is claimed once, independent work uses private clone and read-only common baseline, result patch per skill, root handles overlaps and final integration. Concrete case: both 042 and 046 found the wizard progress fix; 042 implementation withdrawn rather than racing or duplicating. No second team or user-visible thread was spawned.

**249. handoff** — PASS · source blob `a224edc643a20ddb989f9bca1547440169159810`
  - Evidence: Created a short private handoff referencing numbered evidence/patches, patch order, independent validation and outstanding integrated verification. It lists suggested continuation skills, not copied account context or secrets. The aggregate deliverable remains the coordinator’s reviewed report.
  - Verification: Verified the temporary handoff exists with owner-only permissions, references actual 008/045/088/106/189 artifacts, and does not change the portal repository.

**250. improve-claude-md** — NOT APPLICABLE · source blob `89a1333fbba11e623cef81925361dd098a81443e`
  - Evidence: No root CLAUDE.md (checked); AGENTS.md + ENGINEERING.md + docs/tickets are the deliberately model-independent portal instructions used across agents. No request for a Claude-specific fork; did not manufacture or rewrite agent/global instruction files.

**251. learn-taste** — PARTIAL · source blob `5904f450da65b88943b3f03928981f04e7b84ad2`
  - Evidence: Matched the explicitly approved distinctive Phosphor icons and the no-fabricated-records direction to existing implementation/docs, not globally inferred preferences. The old Leads/Tabler DESIGN.md contradiction already has an evidence-backed source-of-truth correction in #004. The session correction about target repository is not a design rule. No new project/global instructions, inferred taste rules, or duplicate CSS introduced.

**252. mcp-builder** — NOT APPLICABLE · source blob `d61a9056202a0f8b2d064c896e62f415c45b1bf1`
  - Evidence: This is an authenticated human-facing launcher with Express HTTP routes and a React SPA. Neither side exposes MCP tools, resources, a protocol transport or related SDK. Adding an agent-accessible admin API is a new surface, not a portal quality fix.
  - Verification: Verified current frontend/backend manifests and sources contain no MCP SDK, server instantiation or MCP transport. Existing audited management API remains behind portal sessions.

**253. skill-creator** — NOT APPLICABLE · source blob `65b3a402dbd09b8e83f9d637c6b553875189085c`
  - Evidence: Task is to apply existing skills to the target portal. Original SKILL.md hashes are pinned in inventory; the 218 matching portal copies are not a request to redesign trigger descriptions, create a skill or benchmark agents. No changes to upstream skills, no external evaluation data, and no additional agents were created.

**254. subagent-driven-development** — PARTIAL · source blob `45195787cb3f5d141af203e2fdc12f158be14522`
  - Evidence: The explicit six-worker reuse contract takes precedence over spawning a new reviewer for every skill. The requested execution has isolated worker checkouts, serialized skill leases, per-skill proof and bounded diffs; the root integrates and selects acceptance tests. W1 and W4 deduplicated an overlapping bundle opportunity and split implementation from independent verification.
  - Verification: Confirmed worker-specific diff artifacts and shared queue leases; route split unit is under separate worker review, rather than treating a competing second implementation as verification. No additional agent, remote change or claim of final integration made.

**255. using-superpowers** — NOT APPLICABLE · source blob `069d578445805a28b8dacbf70cdf045e1673def0`
  - Evidence: This is a conversation bootstrap for choosing skills before responding; its subagent scope explicitly excludes workers already dispatched on a concrete assignment. The explicit queue/portal audit is already in progress with user-selected skills; did not override project instructions or alter global behavior.

**256. writing-skills** — NOT APPLICABLE · source blob `09d76b79dd4080fe4dcc9bfb3c54d05dbff8a563`
  - Evidence: Verified 225/225 existing portal skill entrypoints expose a discoverable name and description. The 256-source-skill application audit does not create or edit a skill; this skill’s RED/GREEN pressure-testing and deployment procedure has no newly authored or changed skill to validate. Application behavior is tested in code, not converted into speculative instructions.
