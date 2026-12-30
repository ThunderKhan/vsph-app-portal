# UI / UX design

Source [VSPH design system](../DESIGN.md) and actual VSPH Leads branding are authoritative. Supplied screenshot is a composition reference, not permission to copy proprietary art, logos or copy.

## Login
- Desktop split canvas: editorial introduction on one side with soft branded treatment, adjacent generous sign-in panel. VSPH language and original logo, no fake testimonials.
- Small screens compress intro and prioritize form. Visible labels, focus, touch targets, validation and reduced-motion behavior.
- Only implemented auth options. Preview does not authenticate; state unavailable integration truthfully. No password storage or network submission.

## Authenticated launcher (proposed)
- Compact header, greeting, “Your apps” responsive cards for real grants to CRM/LMS. Reference layout not trademarks.
- Zero-grants state directs user to administrator. No fake recent activity/metrics/search.
- Distinct launch boundaries; permission evaluation server-side, product auth remains intact.

Visual acceptance: inspect actual desktop/mobile UI, keyboard and form interaction. Record deviations and screenshot evidence in implementation PR.
