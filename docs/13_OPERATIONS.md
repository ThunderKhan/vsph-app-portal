# Local operations and deployment gates

The combined review branch contains the frontend manifests and lockfile. From repository root:

~~~powershell
cd frontend
npm ci
npm run dev
npm run build
~~~

Use printed localhost address (normally Vite port 5173); stop with Ctrl+C. Use npm run typecheck for strict TypeScript validation. Follow the README browser acceptance commands from frontend/. Preview needs no production identity keys.

No live deployment is authorized by this foundation. Check exact version, identity/access acceptance, owner review, rollback and CRM/LMS behavior before future release. Existing app.vsph.in root, CRM/LMS routing unchanged by this work.
