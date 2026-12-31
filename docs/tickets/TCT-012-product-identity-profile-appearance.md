# TCT-012 — Explicit product identity, profile and appearance

- Track: Portal identity and product integration
- Status: IN_PROGRESS (owner-directed integration review; exact common revision evidence pending)
- Owner: coordinated portal broker, account email/profile, frontend/theme, CRM and LMS integrations, security/QA
- Prerequisite: verified prior portal list/export/audit baseline tree `48e60bb7867a665a1e8ed81903248346c24cd620` and actual independent CRM/LMS product repos
- Shared-file writer: slot required

## Outcome

The standalone portal retains all existing access and hosting boundaries while supporting explicit native-account/organization bindings and opt-in real CRM/LMS authorization-code handoff; no role or tenant is inferred. Add default VSPH organization/brand mark and app availability without user grants. Authenticated users can edit own display name, password and mailbox through verified flow, choose System/Light/Dark appearance, and retain existing shortcuts/avatar navigation. Account invitations and password reset support dedicated optional Resend with the existing branded email template, expiring one-use links and local manual fallback. [Integration contract](../20_IDENTITY_INTEGRATION_PROFILE_CONTRACT.md); [account/email contract](../19_ACCOUNT_EMAIL_CONTRACT.md).

## Write boundary

Additive portal migrations 8/9 (registry/explicit binding/token epochs and account-action digests), server-authorized context launch, broker and operator setup, real CRM/LMS product adapters on their own review branches, profile/settings/theme and auth routes, local configuration template and scoped tests/docs. No implicit user grants, data migration into products, fake product accounts/tenants/sessions, actual provider sends, live customer data, photo/custom-logo storage provisioning, production routing/deployment or unauthorized main merges. Existing direct product login retained, not promised revoked.

## Acceptance and verification

- [x] Populated portal 7→8→9 migration and drift preserve users/hash/session/roles/grants/visits/timestamps/audit, one-time VSPH org/mark/availability, no default member/grant or active configured clients, pre-existing `vsph` preserved.
- [x] Exact current actor/app/organization/native binding launch rules; missing and ambiguous context safe denial, actual multi-org accessible chooser, no count on deny/read/cancel, fixed native or SSO route validation. Superadmin has no implicit product user/tenant or role.
- [x] Actual portal confidential broker state/PKCE, exact URI/client/origin, short one-use code, atomic hash-only token exchange, current introspection, wrong tuple/actor/role/pending/CSRF and replay/expiry/concurrent denial; old bindings invalidated across revoke/regrant/logout/disable and no secret logs.
- [ ] Matching actual CRM and LMS independent reviewed native integration tests, browser portal-to-product protected requests, tenant/native-role/entitlement/refresh/revoke and product-resource denial, direct native login preserved. No mock success or live product acceptance inferred; report each repo's exact review status.
- [x] Current-user Profile name/password and verified email change, actor revalidation, link fragment scrub, real password policy/credential version/old-session revocation; optional dedicated Resend config disabled locally, no external sends in tests, exact CRM/LMS HTML and text, real invite/resend/reset/replay/expiry/rate/non-enumeration and manual temporary fallback.
- [x] Actual Settings appearance and System/Light/Dark across signed-out/authenticated/management/audit/dialog/print states, local validated non-sensitive preference only; OS updates, storage/cross-tab, first paint, keyboard/focus/contrast/mobile/reduced motion. No fake upload or settings, approved assets/layout preserved.
- [ ] Existing portal auth/management/audit, exact integrated dependencies/browser and real Compose gate; `.env.example` no secrets, manual and preserved-existing env/volume path. Record exact tested revisions, tests/results and limitations per workstream. Maintainer review and coordinated deployment separately authorized.

## Evidence and handoff

Portal local review evidence (disposable synthetic data, final issuer-pinned backend source `56536ad2bf400c30c7d1bc62a1f3a0bb72331956`, matched integrated runtime):

- PASS: 50/50 real MariaDB backend tests, nine migrations and schema drift check. Independent populated 7→9 upgrade retained old account hashes, session cookies, roles, grants, visits, timestamps and audit, with seeded VSPH brand/availability only; deliberate removed availability not recreated on repeated migration.
- PASS: actual independent Chromium profile/password/verified email and invite/reset browser against private injected mail transport. Current password change, verified reset and email change revoke old sessions, outstanding SSO authorization codes and issued tokens; new login reauthorizes the same bound tuple. SSO chooser has no default, Cancel records nothing, stale selection denies, authorized selection opens only the exact product start and records one visit. No raw tokens/credentials in browser URL/storage/logs, no external requests.
- PASS: System/Light/Dark first application, persistence, live OS change, cross-tab and denied-storage handling, 244 actual rendered contrast checks across dashboard/profile/admin/audit/menus/dialogs/mobile. Follow-up actual dark placeholder regression uses the same existing muted token. Theme overrides are screen-only; existing real print flow passed, but separate dark-to-PDF screenshot acceptance was not run. Disabled photo upload/no storage, no fake provider action.
- PASS: permanent full management Chromium suite, including actual profile edit, default VSPH mark and native fallback, dark placeholder contrast, previous CRUD/metadata/wizards/filters/explicit grants/role enforcement/password change, selected/all exports, atomic bulk, actor isolation, audit and mobile/responsive interactions.

- PASS: permanent legacy launcher Chromium acceptance (real portal auth, role/grant and actor isolation, native routes and visit history, search/sidebar/shortcuts/avatar/keyboard, five viewports, 200% reflow, reduced motion). Default provider-off light sign-in/checked-checkbox PNGs exactly match the approved baseline SHA256 `14e524c3f218d9648b7b1827e456cf790d726e051a3040513399b78018b955c7` and `8e3b82aec3c3b6b209260f681697301a319eb62fd644cdeec43d9ed539e5fdef`; signed-out system-dark actual wordmark/placeholder/persistence also passed.

Independent real CRM and LMS HTTP authorization/tenant/native resource gates passed against isolated databases. The separate actual LMS joint browser passed functional tenant/role/decoy/foreign/revocation/native-login/logout assertions; its final zero-nonlocal-request-attempt assertion did not pass (all attempted nonlocal requests were blocked by the fixture guard). Product review statuses and hosted Compose gate are tracked separately until verified; this is not a claim of completed common release or deployment. Production keys/mappings/ingress/opt-in require separately authorized validation. No external email, live service or data changes in local review.

See [workflow](README.md), [parallel rules](PARALLEL.md), [local Compose](../16_LOCAL_COMPOSE.md).
