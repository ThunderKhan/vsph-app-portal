# VSPH App Portal

A standalone VSPH-branded application portal: one sign-in, server-checked access to assigned applications, and a permission-aware launcher. Its frontend preserves the reviewed VSPH Leads design system and local brand assets. The backend follows the CRM stack (Node.js/Express, Prisma and MySQL-compatible persistence), with a separate portal database.

## Local Docker Compose (recommended)

For a new local installation, initialize the private root environment once in PowerShell:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\init-local.ps1 -Email owner@example.test
```

Choose the superadmin password at the hidden prompts. Then, from the repository root:

```powershell
docker compose up --build -d
```

Open [http://localhost:5173/login](http://localhost:5173/login). Future starts require only the Compose command; the named volume and original accounts persist. The previous manually started database remains untouched. See [local Compose setup, troubleshooting and optional safe import](docs/16_LOCAL_COMPOSE.md). No CRM or LMS services are deployed by this local portal.

## Run locally

Set up an isolated local MySQL-compatible portal database and start the backend using the [backend setup guide](backend/README.md). Create a portal account using the operator command; there is no default account or password.

In a second terminal:

```powershell
cd frontend
npm ci
npm run dev
```

Open **http://localhost:5173/login**. The root and /login/ redirect to the canonical sign-in; the authenticated /dashboard is the canonical home, /apps lists all applications the server authorizes, /recent shows current authorized launch history, and /profile shows and updates the current portal identity, and /settings includes browser-local System / Light / Dark appearance and keyboard shortcuts. Sidebar defaults collapsed with General navigation only; authorized Applications are visible when expanded and searchable in either state. Ctrl+K (Command+K on Mac) expands/focuses catalog search, Ctrl+Shift+S toggles where browser dispatches it. Expanded footer shows the verified optional display name or full email, with menu Profile/Logout only. Vite proxies /portal-api to the backend on loopback port 8000. No production ingress is configured by this branch.

```powershell
npm run typecheck
npm run build
```

## Access model

Every role uses the same sign-in. Super admins have access to all enabled registered applications. The admin role is reserved, with no automatic access. Normal users and admins see only explicitly assigned enabled apps; an account can have no assignments. Each launch is rechecked by the backend and accepted POST launches update the authenticated account’s frequent-app summary. This counts portal launch acceptance, not downstream CRM/LMS usage or sign-in. CRM and LMS independently enforce their own access rules. Standalone local mode uses native product login paths; configured and explicitly mapped CRM/LMS accounts may use the opt-in portal authorization-code bridge. Portal roles never confer product roles, tenant access or account creation. This is not a production deployment or replacement of native product login.

The frontend does not persist passwords or session tokens in browser storage. Remember me uses a server-enforced expiry. VSPH Terms and Privacy Policy remain unlinked footer text until their approved destinations are available.

## Verification

Follow the isolated backend migration/HTTP test instructions in [backend/README.md](backend/README.md). The browser acceptance test uses that backend and four disposable example.invalid fixture accounts with a generated password; never point it at real customer data. Install Python Playwright and Chromium, build the frontend, and run `python tests/portal_browser.py` from frontend after starting the synthetic backend. It verifies the real shared login, role filtering, launch policy, logout, keyboard and responsive signed-out UI. The GitHub workflow repeats the isolated MariaDB/backend/frontend/browser checks and dependency audit.

## Engineering

See [AGENTS.md](AGENTS.md), [ENGINEERING.md](ENGINEERING.md), [state](STATE.md), the [auth/access contract](docs/08_AUTH_ACCESS_CONTRACT.md) and [ticket tracker](docs/tickets/README.md).

To update an existing local portal, follow the [backend migration instructions](backend/README.md) using the same database and secret. An authorized local operator can set an existing account’s display name with `node scripts/operator.js set-name EMAIL "Display Name"`; no database or account recreation is needed.

## Superadmin management (TCT-006)

Fully activated superadmins open the Administration sidebar group → Organizations (`/admin`), Applications (`/admin/applications`) or Users (`/admin/users`). Open an organization or application row for its dedicated details; each user’s Edit action opens its dedicated account and access page (`/admin/users/:id`); old `/admin/access` bookmarks return to Users. Organizations and their available apps do not automatically grant a user access. Grant an individual app directly or explicitly within an applicable organization. Local manual creation returns a generated temporary password once; they must change it at `/change-password` and sign in again. With separately configured portal email delivery, a superadmin may explicitly create/send or resend a one-use invitation link instead; no reusable password is emailed. Existing local users and grants survive migration; follow [existing-install upgrade instructions](docs/13_OPERATIONS.md) with the same database and secret. See [management contract](docs/15_MANAGEMENT_CONTRACT.md). This does not create CRM/LMS accounts or tenants, grant a native identity binding, or deploy a product.

## Portal audit log (TCT-010)

Fully activated superadmins can open **Audit log** in the General sidebar after Administration, at `/audit-log`. It records actual portal management changes and eligible sanitized outcomes, not historical guesses or CRM/LMS product logs. The log is read-only, filterable and exportable locally (Copy all, TXT, JSON, CSV, Print / Save as PDF). It includes no credentials or raw request/exception data. Follow the normal [Docker Compose update](docs/16_LOCAL_COMPOSE.md): retain the same private `.env` and named data volume, then `docker compose up --build -d`. The additive migration starts an empty audit ledger for pre-existing databases; existing accounts, grants, visits and record dates remain unchanged. [Scope and export contract](docs/17_AUDIT_LOG_CONTRACT.md).

## Administration exports and bulk status (TCT-011)

Organizations, Applications and Users support explicit local export: select matching rows, or leave selection empty to export the current search/filter results (all records when unfiltered). Copy, TXT, JSON, CSV and Print / Save as PDF stay on your device. Select records and use Bulk actions to enable or disable them together. Confirm the selected scope and inspect the actual result counts; protected/invalid selections fail as a whole. Disabling retains configuration/history and revokes portal access where applicable, not CRM/LMS sessions. Existing credentials, grants and data volume are retained. [Scope and verification](docs/18_ADMIN_EXPORT_BULK_CONTRACT.md).

## Explicit native CRM/LMS integrations, profile and appearance (TCT-012)

Normal local startup stays `docker compose up --build -d` with the original private `.env` and named volume. The additive migrations add the default VSPH organization and CRM/LMS availability, without giving any user membership or app access, and register disabled-by-default native SSO clients and expiring account-link support. Profile supports current-user name/password changes and verified email change when delivery is configured; Appearance under Settings offers System/Light/Dark, saved only as a browser preference. Existing avatar Profile/Logout and shortcuts remain. Photo/custom-logo upload awaits approved storage.

SSO requires actual matching CRM and LMS product deployments, private distinct client settings, valid member/app grants and explicit native-account/organization bindings on both sides; unconfigured standalone mode uses independent native login. Ordinary direct product login is not centrally revoked by portal grants. Optional portal Resend email is off locally; use a dedicated verified provider configuration only after separate release approval. No reusable passwords sent. See [integration contract](docs/20_IDENTITY_INTEGRATION_PROFILE_CONTRACT.md), [account email contract](docs/19_ACCOUNT_EMAIL_CONTRACT.md) and [manual root environment](docs/16_LOCAL_COMPOSE.md).
