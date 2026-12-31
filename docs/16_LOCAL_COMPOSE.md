# Local portal with Docker Compose

Run the **standalone VSPH App Portal** from the repository root with Docker Desktop in Linux-container mode. It does not run, deploy or modify CRM or LMS, and it does not provision downstream product accounts. Portal application tiles still use their configured independent product login paths.

## First start (Windows PowerShell)

1. Start Docker Desktop and ensure its Docker Compose v2 plugin is available (`docker compose version`). Open a fresh PowerShell window at the repository root. Stop any old Vite process using port 5173; the previous standalone DB/backend do not need to be removed.
2. Initialize a new, private environment **once**. The script prompts twice for your chosen strong superadmin password without printing it. It generates random independent database and portal session secrets, writes only the ignored root `.env`, and refuses to overwrite an existing file.

   ~~~powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\init-local.ps1 -Email owner@example.test
   ~~~

   Use your own email instead of the example if desired. Keep the generated file private. Do not paste it into chat, commit it or print Compose's interpolated configuration. Existing shell variables can override `.env`; use a fresh shell rather than carrying old portal secrets into this setup. On macOS/Linux with PowerShell 7, run `pwsh -File ./scripts/init-local.ps1 -Email owner@example.test`.

3. From the repository root:

   ~~~powershell
   docker compose up --build -d
   ~~~

   Open [http://localhost:5173/login](http://localhost:5173/login) and sign in using the email and password chosen in step 2. Initial build and MariaDB initialization can take several minutes. Check progress with `docker compose ps -a`: `db`, `backend` and `frontend` should be healthy, and `provision` should have exited successfully (0). An exited provision job is expected, not an error.

For every subsequent start, use **only** `docker compose up --build -d` from the root. There is no need to install/run local Node, npm or Prisma or open separate frontend/backend terminals. If the database already contains any accounts, bootstrap leaves all roles and passwords unchanged. Editing bootstrap email/password in `.env` will not reset an existing account.

## How it works

- `db`: MariaDB on a private Docker network and project-scoped named volume `vsph-app-portal-local_portal-data`, with an independent dedicated database and account.
- `provision`: one-shot backend image waits for MariaDB health, applies all committed Prisma migrations, then creates a superadmin **only if the entire user table is empty**. Nonempty databases are not re-seeded.
- `backend`: same compiled server/image waits for successful provisioning and DB health. Its explicit local-Compose mode accepts only the private `db:3306/vsph_portal_local` service/account; local manual and production TLS guards are separate. It does not publish an API port or receive the plaintext bootstrap password.
- `frontend`: production-built React assets served by Nginx, with deep-link fallback. Nginx forwards `/portal-api/*` to the private backend, preserving the browser's exact Host/Origin, cookie and CSRF boundaries. Only `127.0.0.1:5173` is published. The database and API are not exposed on the host.
- The root `.env` is not copied into either image. It contains local bootstrap secrets, so anyone with local Docker-administrator or file access must be trusted. No mail is sent. Do not use this loopback-only configuration as a public production deployment.

Stop the stack without removing data:

~~~powershell
docker compose stop
~~~

Or remove containers and project networks while retaining the named database volume:

~~~powershell
docker compose down
~~~

Do **not** add `--volumes` or run a volume prune against this project if you want to keep accounts, organizations, grants and history. Preserve the root `.env` and database together. Do not change the database password or portal session secret blindly after initialization.

If a browser shows **400 Bad Request — Request Header Or Cookie Too Large**, it can be carrying cookies set by unrelated local applications on other ports of the same hostname. Try a private/incognito window or [http://127.0.0.1:5173/login](http://127.0.0.1:5173/login) for an independent hostname; do not delete every localhost cookie or reset the database. The local Compose proxy accepts a single request-header field up to 32 KiB and the private Compose API has a bounded 64 KiB aggregate header allowance. Larger inputs still fail safely. Neither limit changes production, the actual Cookie values, or session/CSRF checks. After pulling this updated review branch, rebuild with the usual `docker compose up --build -d`; existing accounts and named DB volume remain intact.

If the port is busy, stop only the old local frontend process using 5173. If provisioning fails, inspect `docker compose ps -a` and `docker compose logs provision backend`. Fix the specific configuration or migration error and run the same `up` command. Avoid publishing or sharing logs/configuration that could reveal local secrets. To change existing users, use the portal's Administration page or the trusted operator from the running backend:

~~~powershell
docker compose exec backend npm run operator -- change-password owner@example.test
~~~

The account password is prompted privately; root bootstrap values do not replace the account automatically.

## Manual root environment and optional integrations

The root `.env.example` is a template, not working credentials. For a fresh installation only, copy it to ignored `.env` and fill the five required local values. If `.env` already exists, keep it and its database volume; do not overwrite it or reinitialize credentials. The optional integration fields default safely when absent, so older root files and `scripts/init-local.ps1` continue working.

~~~powershell
if (!(Test-Path .env)) { Copy-Item .env.example .env }
# Edit the private .env; fill required values before starting.
docker compose config --quiet
docker compose up --build -d
~~~

Use independently generated random hexadecimal strings for both database passwords (32 bytes each) and the portal secret (48 bytes). Choose a strong local superadmin password meeting the existing bootstrap policy, and quote it as needed for dotenv parsing. The bootstrap script remains the easier option for safely generating these values and prompting without echo. Never commit or share the private `.env`; do not print expanded Compose configuration. The database URL uses the dedicated portal password, so avoid URL-reserved characters in that password (random hex is safe).

- **Email:** leave `PORTAL_EMAIL_MODE=disabled` for local Compose. Account administrators can create a temporary password manually; Forgot password, invitation and email-change requests are enabled only when actual email delivery is configured. Do not reuse the LMS API key. Actual provider sends require a dedicated portal Resend key, verified sender/domain and explicit HTTPS `PORTAL_PUBLIC_ORIGIN` in a separately authorized production-like staging deployment; configure provider tracking off and verify the branded template/link delivery there. Local Compose deliberately refuses real Resend mode. Previously issued valid email links remain redeemable even when delivery is turned off.
- **Product SSO:** leave the optional origin and independent CRM/LMS client secrets empty for normal standalone Compose. Native product login paths remain valid. SSO requires the separately deployed actual CRM/LMS products, an explicit verified client configuration and organization/user binding through the trusted setup CLI; it never grants app access automatically. No local mock product, fake application session or deployment follows from this template.
- Optional integration secrets belong only in the private backend runtime; do not put them in browser/frontend files or copied Docker image layers.

## Existing manually started database

The old manual container (`vsph-portal-local`, previously mapped to 3307) **is not stopped, deleted, mounted or automatically imported**. The new Compose project uses its own independent volume, so a regular first Compose start creates a new isolated local DB and owner; the old accounts remain in the old DB.

If you need the old account/password and all its data in the new Compose setup, import a backup **only into a verified empty new volume, before provisioning**. Do not import over an already populated Compose database; use the old manual setup until you plan a safe migration. Do not delete your original container or private backup.

For the previous documented manual container only (confirm the ID/name with `docker ps`), the following optional sequence uses the initialized old container's own dedicated DB credentials privately rather than exposing them in your PowerShell command history:

~~~powershell
docker exec vsph-portal-local sh -ec 'umask 077; MYSQL_PWD="$MARIADB_PASSWORD" mariadb-dump -u "$MARIADB_USER" --single-transaction --skip-add-drop-table "$MARIADB_DATABASE" > /tmp/vsph-portal-backup.sql'
$backup = Join-Path $HOME 'vsph-portal-private-backup.sql'
if (Test-Path -LiteralPath $backup) { throw 'Backup already exists; choose a new private path.' }
docker cp vsph-portal-local:/tmp/vsph-portal-backup.sql "$backup"
~~~

The export is a sensitive local file containing portal data and password hashes; keep it outside the repository and do not upload or share it. Verify it exists and is nonempty. It does not delete or modify old database records.

After first-time root `.env` initialization, bring up only the new DB and wait for it to report healthy:

~~~powershell
docker compose up -d db
docker compose ps db
~~~

Run a read-only check on the target:

~~~powershell
docker compose exec db sh -ec 'MYSQL_PWD="$MARIADB_PASSWORD" mariadb -u "$MARIADB_USER" -N -e "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = DATABASE()" "$MARIADB_DATABASE"'
~~~

**Stop unless this prints exactly `0`.** With a verified empty target and a verified old standalone portal backup, copy/import; no old database is altered:

~~~powershell
docker compose cp "$backup" db:/tmp/vsph-portal-backup.sql
docker compose exec db sh -ec 'MYSQL_PWD="$MARIADB_PASSWORD" mariadb -u "$MARIADB_USER" "$MARIADB_DATABASE" < /tmp/vsph-portal-backup.sql'
~~~

Check exit status. If it fails, stop here; do not delete volumes or rerun blindly. Once the import succeeds, remove only the temporary imported copy inside the new container (keep the private backup), then run the normal command:

~~~powershell
docker compose exec db rm /tmp/vsph-portal-backup.sql
docker compose up --build -d
~~~

The migration gate advances the copied schema if needed. Bootstrap detects existing accounts and skips creation. Sign in with your original password, not the new bootstrap password. A fresh sign-in may be required with the new portal session secret. If you already have a nonempty Compose volume, do not overwrite it; coordinate a separate migration with an empty target and a verified backup.

## Verification

The repository includes an isolated hosted Docker workflow that runs the exact `docker compose up --build -d` entry point, checks private port bindings and proxy boundaries, performs a real browser login and organization create, then removes only test containers (retaining the test volume) and rebuilds with different bootstrap values. It verifies the original account/password, session and organization remain valid. The workflow uses only fresh synthetic credentials, never real local/production data. See the review ticket for actual recorded results, not just planned checks.

### Audit log update

Keep the existing private root `.env`, Compose project and named MariaDB volume; after switching to the reviewed branch, run `docker compose up --build -d`. The provision service applies the additive audit ledger migration. Do not run `down -v`, recreate the database or reinitialize secrets. The audit log starts recording actual eligible events after this upgrade; it cannot recover earlier history. Sign in with the existing superadmin account, expand the sidebar if needed and open General → Audit log (`/audit-log`). A first-use empty state is legitimate. Create or update synthetic portal records only if intentionally testing; no CRM/LMS changes or real-account/email activity. Copy/download/print are deliberate local export operations; treat exported actor/target metadata as private. [Audit contract](17_AUDIT_LOG_CONTRACT.md).

### Administration list exports and bulk status update

Keep the same local `.env`, Compose project and named volume. Switch to the reviewed branch and run `docker compose up --build -d`; no fresh setup, account recreation, `down -v` or production connection. Sign in with the existing fully activated superadmin. Open Administration → Organizations, Applications or Users. Choose filters/rows deliberately, then Export (local copy/download/print), or select records and confirm the desired bulk status action. Test only synthetic local records. A disabled portal record retains configuration/history; disabling users revokes portal sessions only. Review the returned changed/unchanged counts and actual Audit log. Keep exported files private outside the repository. [Contract](18_ADMIN_EXPORT_BULK_CONTRACT.md).
