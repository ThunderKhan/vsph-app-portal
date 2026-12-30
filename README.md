# VSPH App Portal

A VSPH-branded application portal sign-in UI, based on the original VSPH Leads design system and brand artwork.

## Run locally

```powershell
cd frontend
npm ci
npm run dev
```

Open **http://localhost:5173/login** (or add `/login` to the local address printed by Vite). The root path and `/login/` replace to the canonical `/login`; direct visits and reload work. Unsupported paths show a not-found page. No login query/return-to contract exists, so unsupported URL context is discarded, never followed. Production ingress is not configured by this prototype; a future host must support the static SPA entry for `/login`.

```powershell
npm run typecheck
npm run build
npm run preview
```

The styling uses the original brand tokens and local VSPH SVG wordmark and mark (favicon). An original locally bundled transparent WebP illustration occupies the compact signed-out visual area without revealing app entitlements. No remote fonts or third-party scripts are used.

## Current boundary

This branch is **a sign-in design preview, not an authentication implementation**. The email/password fields illustrate the interaction; the form never submits, reads or persists values, never creates a session, and clears both fields after local feedback. No Google OAuth, account registration, SSO or production app redirects are simulated. Do not enter real credentials. The Remember me control is local and ephemeral; it does not persist a session or credential. The eventual backend must implement an approved session-duration contract. Public sign-in intentionally does not reveal which apps an account could access. Terms and Privacy Policy are unlinked plain footer text until their approved destination pages exist. Actual identity and app access must be integrated separately and verified server-side before deployment.

## Browser acceptance

After building, install Python Playwright and Chromium once (`python -m pip install playwright`, `python -m playwright install chromium`), then run:

```powershell
python tests/portal_browser.py
```

The test serves only the local built files, checks the canonical login route, root/slash aliases, direct reload and unknown-route recovery, desktop/mobile layout, logo and favicon, 3:1 field-boundary contrast, keyboard focus, compensated squircle corners and circular fallback, enabled pointer hover/press and reduced motion, field-specific inline validation driven by native validity flags, correction timing, 16px input text and accessible password visibility. It also confirms there is no network submission, browser session or storage activity.
