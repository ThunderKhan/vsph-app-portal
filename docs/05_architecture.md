# Architecture — Portal boundaries

Initial structure: lightweight Vite React frontend carrying design assets and login interface. No backend or common authentication is selected here.

Proposed flow:

~~~text
Browser -> Portal sign-in -> approved identity/session boundary
                          -> trusted app-grant policy
                          -> allowed app metadata / launch link
                          -> CRM or LMS (independent auth and permission checks)
~~~

Trusted boundary holds session and policy; not client state. Portal only presents permitted destinations; its own grants do not automatically grant product access. Preview is isolated presentation with no real identities, credentials, tokens, API calls or elevated privileges. Use explicit release approvals. See [TRD](04_TRD.md), [Security](12_SECURITY.md), [Decisions](14_DECISIONS.md).
