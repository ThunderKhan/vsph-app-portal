import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import AuthPortal from './AuthPortal'
import {PortalThemeProvider} from './PortalTheme'
import { LOGIN_PATH, emailLinkToken, portalRoute, setPortalRoute } from './portal-routes'
import './styles.css'
import './dashboard.css'
import './account.css'
import './theme.css'

const root = document.getElementById('root')
if (!root) throw new Error('Portal root missing')
const route = portalRoute(window.location.pathname)
// A mailed link's token exists only in memory; normalize the address before
// rendering, never retain it in history, storage, query or referrer.
const initialEmailLink={token:route?emailLinkToken(route,window.location.hash):null}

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

createRoot(root).render(<StrictMode><PortalThemeProvider>{route ? <AuthPortal initialEmailLink={initialEmailLink}/> : <NotFound />}</PortalThemeProvider></StrictMode>)
