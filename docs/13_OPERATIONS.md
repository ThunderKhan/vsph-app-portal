# Local operations and deployment gates

Development uses Node.js ESM/Express/Prisma backend with React/Vite frontend. Exact runtime, lockfile and commands in backend README/manifests are authoritative. Use Node 24 LTS (verified local 24.24.0) and a separate MySQL-compatible server/database; never use CRM/LMS records, accounts or credentials.

## Local setup (Windows PowerShell)

Create an isolated local database named vsph_portal_local and dedicate a database account with permissions limited to it. From backend/ run npm ci; copy .env.example to ignored .env. Edit local PORTAL_MODE=local, PORTAL_DATABASE_URL=mysql://YOUR_LOCAL_USER:YOUR_LOCAL_PASSWORD@127.0.0.1:3306/vsph_portal_local (URL-encode credential characters), PORTAL_SECRET_KEY (generate random at least 50 characters privately), and optional PORTAL_PORT (8000 default). No real values committed.

Then:
~~~powershell
npm run build
npm run migrate
npm run operator -- create owner@example.test superadmin
npm start
~~~

The operator prompts twice for password privately (minimum 15 characters), no default accounts. In separate frontend terminal: npm ci, npm run dev; open http://localhost:5173/login. Vite proxies /portal-api to loopback backend.

Explicit assignment example, from backend/:
~~~powershell
npm run operator -- create learner@example.test user
npm run operator -- grant learner@example.test lms
~~~

Operator commands also include revoke, disable, enable, revoke-sessions, change-password, enable-app, disable-app, cleanup. Use npm run operator -- --help. Reserved admin has no implicit grants; explicit assignments if appropriate. Superadmin sees all active registered apps. Trusted operator commands remain available for bootstrap/recovery; fully activated superadmins may use authenticated Administration. No public role/grant-management or automated email.

### Update an existing local installation

Stop the backend/frontend; switch to the reviewed branch. Keep the original MariaDB container/database, PORTAL_DATABASE_URL and PORTAL_SECRET_KEY; no new container/account or password reset. In the same configured backend terminal:

~~~powershell
npm ci
npm run build
npm run migrate
npm start
~~~

In the frontend terminal: `npm ci`, `npm run dev`. Sign in with your existing superadmin credentials and open Administration. Existing accounts are not forced into the first-password-change state by migration. Test new accounts with synthetic details. A newly created portal user receives a generated temporary password in the successful UI result; share intentionally and securely, no automatic email. Do not record the secret in screenshots, logs or reports. See [management contract](15_MANAGEMENT_CONTRACT.md).

## Local Docker Compose

See the [one-command local Compose guide](16_LOCAL_COMPOSE.md) for first-time ignored root `.env` initialization, actual root `docker compose up --build -d`, private networking and volume-preserving restart/import. It is an alternative to the manual steps above; do not delete or replace an existing manual DB to adopt it.

## Actual verification prerequisites

Create dedicated disposable loopback DB named vsph_portal_test_* and scoped credential. Set PORTAL_DATABASE_URL and PORTAL_TEST_DATABASE_URL to same disposable URL, PORTAL_MODE=local, secret as above. From backend/ run npm run build, npm run migrate, npm test. Never point tests at normal/production databases. Browser acceptance uses same disposable DB, privately generated PORTAL_TEST_PASSWORD at least 15 characters, node tests/browser-fixtures.js, then backend and frontend browser runner; follow implementation README. Verify grant scenarios, denial/revocation/logout, sessions, CSRF, UI states, no cross-product credentials.

Portal adopts CRM stack but uses security-patched Prisma/adapter 7.10.1 and MariaDB connector 3.5.4 vs CRM 7.8.0/3.4.5. Final audit and updated integration checks are required before review completion. Earlier test results on different locks do not establish updated-build acceptance.

## Manually verify a review branch

Once the workflows are on the repository's default branch, use **Actions → Portal auth checks** or **Portal Docker Compose → Run workflow** and choose the exact review branch. Both workflows only verify; neither deploys. Pull requests keep their existing path-based checks.

## Production release requirements (not authorized now)

Production default PORTAL_MODE=production. Explicit environment settings: PORTAL_SECRET_KEY, PORTAL_DATABASE_URL (dedicated vsph_portal_* remote database using strict TLS, sslaccept=strict and encoded sslcert CA path for migrations), PORTAL_DB_CA matching PEM CA file for runtime verification, exact HTTPS PORTAL_PUBLIC_ORIGIN, and PORTAL_TRUST_PROXY_IP identifying sole trusted TLS ingress peer. PORTAL_PORT optional. No unchecked certs, wildcard origins, insecure cookies, debug defaults, or forwarded-header trust by arbitrary peers. Restrict backend direct access, preserve host/scheme and scrub forwarded headers at trusted gateway. Mount /portal-api only; establish rate-limit peer attribution, HTTPS/HSTS, sensitive log filtering and periodic npm run operator -- cleanup. Production migrations are separate explicitly authorized operation.

Release requires exact integrated revision, final dependency/security audit, real local checks and human acceptance, product route isolation, deployment/rollback plan and separately approved deployment. Existing app.vsph.in root and CRM/LMS routes untouched.

TCT-012 normal local updates keep the existing ignored root `.env` and named DB volume, `docker compose up --build -d`; additive default VSPH availability, client registration and account-link migration. Leave provider/SSO optional fields empty or disabled for standalone local mode; use [manual template guide](16_LOCAL_COMPOSE.md) and backend README. Configuring actual native mappings requires reviewed matching product deployments and explicit verified existing tuples on both sides; production email needs separate verified portal-only provider key/domain/HTTPS and tracking-off approval. Never copy existing LMS/CRM credentials or touch live customer data in local QA. [Integration contract](20_IDENTITY_INTEGRATION_PROFILE_CONTRACT.md); [account email](19_ACCOUNT_EMAIL_CONTRACT.md).
