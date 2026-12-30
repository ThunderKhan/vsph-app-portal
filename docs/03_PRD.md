# Product Requirements — VSPH App Portal

A portal user should reach the correct VSPH work application from a coherent branded entry point. Trusted app grants control display and products independently enforce authorization.

## Initial login UI
- Split desktop layout: expressive left introduction with restrained backdrop, adjacent roomy sign-in card. Screenshot governs composition; VSPH-owned marks, fonts, copy and DESIGN.md govern branding. No fabricated testimonials.
- Responsive mobile stacking, correct labels, keyboard/focus/error states. Do not present unsupported third-party auth as operational. No success/persistence of credentials until real integration.
- Explicit preview/unavailable state when identity service isn't connected. No network submission of passwords.

## Proposed authenticated portal
- Compact welcome, “Your apps” section, two responsive CRM/LMS cards, profile/account menu. Show only granted apps from server policy, no fake recent-activity/metrics/search.
- Zero-grants state: contact administrator. Unknown/unavailable policy yields no access. Direct product paths still require product auth.
- Session expiry/sign-out and wrong credentials need safe recovery. Identity provider, grant source, role vocabulary and session model need approval.

Success measured by observable user and negative authorization behavior, not screenshots alone.
