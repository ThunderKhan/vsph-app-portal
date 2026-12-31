# Decisions and open questions

| ID | State | Decision / question |
| --- | --- | --- |
| D-001 | Confirmed | Portal presents CRM/LMS links; independent product authorization unchanged. |
| D-002 | Confirmed | Shared /login, supplied composition and official brand/design system remain. |
| D-003 | Alignment | React/Vite/TS frontend; exact package manifests authoritative. |
| D-004 | Authorized | Real centralized portal-owned identity/session. Node.js/Express/Prisma/MariaDB sessions and CSRF with owner-agreed /portal-api contract, no assumed Google/SSO. |
| D-005 | Confirmed | Superadmin all active registered apps; admin reserved, no implicit elevation; ordinary user explicitly assigned apps only, zero valid. Deny by default. |
| D-006 | Deferred | Live deployment/routing, real account provisioning, operational SSO activation, costs; separate approval and release gate needed. TCT-012 authorizes isolated additive product integration code only. |
| D-007 | Confirmed implementation direction | Dedicated MySQL-compatible portal database, Prisma migrations, Prisma/adapter 7.10.1 and MariaDB connector 3.5.4 (security-patched vs CRM's baseline); operator CLI, server-side 8h non-remember / 14d remember caps; exact configuration/manifests and DTOs in contract/implementation. |
| D-008 | Deferred | Reserved admin role semantics beyond no implicit rights, public registration. TCT-012 separately authorizes configured password reset and explicit native integration, not automatic product provisioning. |
| D-009 | Confirmed | Owner supplied Atlassian Home layout reference; VSPH-branded /dashboard, Your apps and Show all /apps, no ribbon/Home; default collapsed sidebar, expanded VSPH/V-mark rail, General For you/Recent/All apps/Settings, Applications authorized; sidebar Ctrl+K search and Ctrl+Shift+S toggle, /recent genuine history, footer Profile/Logout, exact local DiceBear Notionists 11.2.1. /settings originally shortcut reference only; TCT-012 adds appearance/explicit launch context, broader help/global organization switching deferred (portal superadmin organization management authorized in D-011). Superseding 16-point visual revision approved by owner. |
| D-010 | Confirmed | Per-account authorized POST launch summary only, GET read-only compatibility, frequent list intersects current grants and active registry; not downstream product usage. |
| D-011 | Authorized | TCT-006 real fully activated superadmin management of portal users, organizations, membership, available apps, registry and explicit user grants (direct or scoped). Membership/availability alone confer none. Last usable superadmin guard; no entity deletion, no product tenancy/account/SSO. |
| D-012 | Authorized | New managed users receive generated temporary password shown once, must change before protected operations, revoke sessions on change and sign in again. No automatic email. Existing local identities/grants/sessions retained by additive migration. |
| D-013 | Authorized | TCT-010 read-only fully activated superadmin portal audit log, real eligible mutation/outcome events, no legacy backfill, safe fixed operation/changes metadata, keyset snapshot filters and explicit local export. No CRM/LMS product audit or raw logs/secrets. |

| D-014 | Authorized | TCT-011 three administration list exports of selected matching or all matching records, explicit local safe formats; confirmed atomic enable/disable only, 1–100 explicit records, actor/CSRF/self/last-superadmin/app safety, same-transaction actual audit; no mass delete/roles/grants or downstream product change. |

| D-015 | Authorized | TCT-012 real default VSPH org/brand/CRM-LMS availability without members/grants/mapping; opt-in explicit native identity and tenant bindings, confidential PKCE code exchange/current introspection; products independently enforce native roles and permissions; existing native password login preserved. No live routing or configuration change. |
| D-016 | Authorized | TCT-012 current-user Profile name/password and verified email change, explicit configured branded invitation/reset via dedicated Resend, one-use expiring links, no password emailed, local manual temporary credential fallback. System/Light/Dark browser-local non-sensitive preference and shortcut reference, photo/custom logo uploads deferred. |

Framework decision: the owner chose the same backend stack as CRM, rather than the initially proposed alternate backend. No previous framework implementation is a deliverable or deployable artifact.

Record open decision resolution with owner, context, tradeoff and verification. No future privilege or production permission inferred.
