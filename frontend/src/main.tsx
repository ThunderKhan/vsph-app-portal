import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import AuthPortal from './AuthPortal'
import { LOGIN_PATH, portalRoute, setPortalRoute } from './portal-routes'
import './styles.css'
import './dashboard.css'

const root = document.getElementById('root')
if (!root) throw new Error('Portal root missing')
const route = portalRoute(window.location.pathname)

function NotFound() {
  return <main className="route-not-found" aria-labelledby="not-found-title">
    <h1 id="not-found-title">Page not found</h1>
    <p>This address is not part of the portal.</p>
    <a href={LOGIN_PATH}>Go to sign-in</a>
  </main>
}

if (route) {
  // Normalize supported entry aliases and discard untrusted return-to inputs.
  setPortalRoute(route)
} else {
  document.title = 'Page not found | VSPH App Portal'
}

createRoot(root).render(<StrictMode>{route ? <AuthPortal /> : <NotFound />}</StrictMode>)
