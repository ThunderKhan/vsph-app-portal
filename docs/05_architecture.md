# Architecture — Portal boundaries

The portal is a separately hosted application: Vite React frontend and portal-owned authentication/authorization backend (Node.js/Express/Prisma/MySQL-compatible MariaDB; auth baseline implemented; dashboard follow-up in progress).

~~~text
Browser -> shared /login -> Portal identity verification
                           -> scoped server-side session
           authenticated -> trusted active role/app-grant evaluator
                           -> authorized display-safe app metadata
                           -> portal visit summary read (same policy; current account)
                           -> POST launch (same policy, atomic aggregate)
                           -> validated registered same-origin product login path
                           -> product independently enforces auth and resource access
~~~

The portal central authority owns its accounts, roles, registered apps, assignments and session state. Product users, tokens, databases, and direct route access remain separate. No role decision on client; superadmin access to portal links is not product superadmin access. Admin reserved; no implicit elevation. Default deny with zero grants supported. Unknown/disabled products are not launchable; known active products use registered destinations only. Dashboard, /apps and /recent read actual current session/apps/frequent data from the portal backend; search only authorized catalog. TCT-006 adds portal-owned organization memberships, app availability and explicit scoped user grants, separate from products and ordinary launcher navigation. Membership and availability alone grant nothing. No downstream-product usage tracking. No production changes without approval.

See [contract](08_AUTH_ACCESS_CONTRACT.md), [Security](12_SECURITY.md), [Decisions](14_DECISIONS.md).

The Administration boundary uses the current fully activated superadmin identity for reads and writes; preserve the independent CRM/LMS service/authentication model. See [management contract](15_MANAGEMENT_CONTRACT.md).
