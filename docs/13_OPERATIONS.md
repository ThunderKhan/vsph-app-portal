# Local operations and deployment gates

The UI branch is implemented separately. Confirm actual files before using intended package commands. Once its manifests/lockfile land:

~~~powershell
cd frontend
npm ci
npm run dev
npm run build
~~~

Use printed localhost address (normally Vite port 5173); stop with Ctrl+C. Actual package scripts define type/lint/check tests. Preview needs no production identity keys.

No live deployment is authorized by this foundation. Check exact version, identity/access acceptance, owner review, rollback and CRM/LMS behavior before future release. Existing app.vsph.in root, CRM/LMS routing unchanged by this work.
