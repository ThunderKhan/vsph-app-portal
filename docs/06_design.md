# UI / UX design

Source [VSPH design system](../DESIGN.md) and actual VSPH Leads branding are authoritative. Supplied screenshot is a composition reference, not permission to copy proprietary art, logos or copy.

## Login
- Desktop split canvas: editorial introduction on one side with soft branded treatment, adjacent generous sign-in panel. VSPH language and original logo, no fake testimonials.
- Small screens compress intro and prioritize form. Visible labels, focus, touch targets, validation and reduced-motion behavior.
- Only implemented auth options. Shared login connects to approved same-origin backend; no preview fallback, fake authentication or browser storage of credentials.

## Authenticated dashboard and all apps
- Adapt the supplied Atlassian Home screenshot’s header/sidebar/banner/app card geometry and hierarchy using VSPH DESIGN.md, original banner art and distinct legitimate app marks. /dashboard canonical, Your apps and Show all /apps; sidebar mirrors server-allowed active apps.
- Frequently visited is real per-account authorized portal launch history, no product records/fake metrics; /recent sorts those real last launches. No-history is distinct from load failure. Zero-grants directs user to administrator.
- Locally rendered deterministic account-ID-seeded, MIT-licensed Boring Avatars component (no initials, no email seed or external fetch). Avatar dropdown exactly Profile and Logout; authenticated Profile shows real existing identity without invented organization or profile edits. Settings/help absent.
- Exclude What’s next, notifications, chat, create, projects/status, organization membership. Functional search matches only current allowed app names and filters /apps. Responsive collapsible sidebar/mobile drawer; apply Apple Design and Sidebar Polish for restrained motion, coherent corners and keyboard/focus behavior, with reduced-motion support.
- Distinct launch boundaries; permission evaluation server-side, product auth remains intact. See [dashboard contract](09_DASHBOARD_CONTRACT.md).

Visual acceptance: inspect actual desktop/mobile UI, keyboard and form interaction. Record deviations and screenshot evidence in implementation PR.
