# Glossary

- **Portal:** VSPH-authenticated launcher, not CRM/LMS or product SSO.
- **Preview:** isolated non-authenticating demo without real accounts, grants, credential persistence or production data.
- **Application grant:** explicit trusted eligibility for an app; direct user/app or organization-scoped with current membership and availability.
- **Organization:** portal-only member/app availability grouping; neither implicit access nor a product tenant.
- **Temporary password:** generated credential disclosed once at account creation, accepted only for restricted password-change flow until replaced; not an email or single-use OTP.
- **Product authorization:** CRM/LMS independently validates access.
- **Launch destination:** validated registered same-origin login path, fixed CRM/LMS built-ins.
- **TCT:** local one-ticket/one-PR slice tracker.

- **Superadmin:** fully activated account with portal management privileges and access to enabled registered apps; not product superadmin access.
- **Admin:** reserved portal role, only explicit app grants, no implicit privileged powers.
- **User:** only explicit active app grants, including no grants.
- **Frequently visited:** per-account portal launch acceptance aggregate, not target product sign-in or product activity.
- **Dashboard:** canonical authenticated /dashboard home; /apps all allowed applications.

- **Portal audit event:** actual eligible portal-management outcome with recorded actor, time, affected record, action, result and sanitized change markers. Not product usage, raw server logs or invented historical events.
- **Audit watermark:** committed sequence ID restricting a filtered multi-page read/export to one stable view; later events are excluded until refresh.

- **Record export scope:** selected rows still matching current filter/search, if selected; otherwise all matching records (entire list when unfiltered), deliberately output locally after current actor and scope verification.
- **Bulk status update:** atomic enable/disable of explicitly identified portal records, with changed/unchanged counts; not deletion, role/grant edit or downstream product operation.

- **Native identity binding:** explicit portal user + registered client + portal organization mapped to independently existing product subject and tenant; not inferred from email, display name, portal role or membership.
- **Portal SSO bridge:** opt-in confidential authorization-code and S256 PKCE handoff with current portal and native product entitlement checks; not automatic product provisioning, independent native-login revocation or a general OIDC service.
- **Account action link:** purpose-specific, short-lived, one-use digest backed by current portal user security version; reset, invitation activation or verified new address. No reusable password emailed.
- **Appearance preference:** non-sensitive local browser System/Light/Dark enum, not server account data, role or session.
