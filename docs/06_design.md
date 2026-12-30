# UI / UX design

Source [VSPH design system](../DESIGN.md) and actual VSPH Leads branding are authoritative. Supplied screenshot is a composition reference, not permission to copy proprietary art, logos or copy.

## Login
- Desktop split canvas: editorial introduction on one side with soft branded treatment, adjacent generous sign-in panel. VSPH language and original logo, no fake testimonials.
- Small screens compress intro and prioritize form. Visible labels, focus, touch targets, validation and reduced-motion behavior.
- Only implemented auth options. Shared login connects to approved same-origin backend; no preview fallback, fake authentication or browser storage of credentials.

## Authenticated dashboard and all apps
- Adapt the supplied Atlassian Home screenshot’s sidebar/banner/app card geometry and hierarchy (owner revision removes top ribbon/Home label) using VSPH DESIGN.md, original banner art and distinct legitimate app marks. /dashboard canonical, Your apps and Show all /apps; sidebar mirrors server-allowed active apps.
- Frequently visited is real per-account authorized portal launch history, no product records/fake metrics; /recent sorts those real last launches. No-history is distinct from load failure. Zero-grants directs user to administrator.
- Sidebar footer locally rendered deterministic account-ID-seeded exact DiceBear Notionists, @dicebear/core and @dicebear/styles 11.2.1; core MIT, Zoish style CC0 1.0, license/attribution bundled. Footer uses enlarged 32px avatar bounded by row height and centered on the shared spine. Expanded footer displays authenticated optional account display name (full email when null) with truncation/accessibility. Avatar dropdown exactly Profile and Logout. Profile displays real existing identity without invented organization or edits. /settings contains only honest shortcut reference; no broader settings until owner defines them, Help absent.
- Exclude What’s next, notifications, chat, create, projects/status, organization membership. Sidebar search above For you matches only current allowed app names and filters /apps. Default collapsed desktop rail V mark with hover/focus expand affordance; expanded full VSPH logo and collapse; Compact General For you/Recent/All apps/Settings (heading morphs to a divider with no row drift); Applications authorized only when expanded, fades and is immediately inert when collapsed. Ctrl+K expands/focuses search, Ctrl+Shift+S toggles when browser dispatches. Responsive mobile drawer. Apply supplied full Apple compensation/elevation/1% hover and Sidebar Polish parametric geometry plus Unslop video craft for restrained motion, coherent corners and keyboard/focus, reduced-motion support.
- Distinct launch boundaries; permission evaluation server-side, product auth remains intact. See [dashboard contract](09_DASHBOARD_CONTRACT.md).

Visual acceptance: inspect actual desktop/mobile UI, keyboard and form interaction. Record deviations and screenshot evidence in implementation PR.

- Expanded search displays a quiet decorative Ctrl K keycap on Windows/Linux and ⌘ K on Apple platforms; the actual Ctrl+K or Command+K shortcut opens the rail and focuses search. Hide the hint on coarse touch devices without removing search.
