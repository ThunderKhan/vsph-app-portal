import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles.css'

const root = document.getElementById('root')
if (!root) throw new Error('Portal root missing')
const LOGIN_PATH = '/login'
const isLoginEntry = ['/', LOGIN_PATH, '/login/'].includes(window.location.pathname)

function NotFound() {
  return <main className="route-not-found" aria-labelledby="not-found-title">
    <h1 id="not-found-title">Page not found</h1>
    <p>This address is not part of the portal.</p>
    <a href={LOGIN_PATH}>Go to sign-in</a>
  </main>
}

if (isLoginEntry) {
  // Sign-in is the only supported route and has no query/return-to contract.
  // Normalize entry aliases without creating a back-button redirect loop or
  // retaining an untrusted destination, token, or other unsupported context.
  if (window.location.pathname !== LOGIN_PATH || window.location.search || window.location.hash) {
    window.history.replaceState(null, '', LOGIN_PATH)
  }
} else {
  document.title = 'Page not found | VSPH App Portal'
}

createRoot(root).render(<StrictMode>{isLoginEntry ? <App /> : <NotFound />}</StrictMode>)
