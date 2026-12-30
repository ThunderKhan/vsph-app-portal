import { useCallback, useEffect, useState } from 'react'
import App from './App'
import Dashboard from './Dashboard'
import { getSession, PortalApiError, signIn, signInError } from './portal-api'
import { DASHBOARD_PATH, LOGIN_PATH, portalRoute, setPortalRoute, type DashboardRoute, type PortalRoute } from './portal-routes'
import type { AuthenticatedSession, PortalSession, SignInCredentials, SignInResult } from './portal-api'

function samePrincipal(first: AuthenticatedSession, second: PortalSession): second is AuthenticatedSession {
  return second.authenticated && first.user.id === second.user.id && first.user.email === second.user.email && first.user.role === second.user.role && first.user.display_name === second.user.display_name && first.csrf_token === second.csrf_token
}

export default function AuthPortal() {
  const [session, setSession] = useState<PortalSession | null>(null)
  const [checking, setChecking] = useState(true)
  const [connectionError, setConnectionError] = useState<string | null>(null)
  const [sessionNotice, setSessionNotice] = useState<string | null>(null)
  const [revision, setRevision] = useState(0)
  const [route, setRoute] = useState<PortalRoute>(() => portalRoute(window.location.pathname) ?? LOGIN_PATH)

  const refreshSession = useCallback((message?: string) => {
    setSession(null)
    setSessionNotice(message ?? null)
    setConnectionError(null)
    setChecking(true)
    setRevision(value => value + 1)
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void getSession(controller.signal).then(data => {
      if (!controller.signal.aborted) {
        setSession(data)
        setConnectionError(null)
        setChecking(false)
      }
    }).catch(() => {
      if (!controller.signal.aborted) {
        setSession(null)
        setConnectionError('Couldn’t connect to the sign-in service.')
        setChecking(false)
      }
    })
    return () => controller.abort()
  }, [revision])

  useEffect(() => {
    if (checking) return
    const target = session?.authenticated ? (route === LOGIN_PATH ? DASHBOARD_PATH : route) : LOGIN_PATH
    setPortalRoute(target)
    if (route !== target) setRoute(target)
  }, [checking, session, route])

  useEffect(() => {
    function onPopState() {
      const next = portalRoute(window.location.pathname)
      if (next) { setPortalRoute(next); setRoute(next) }
      else window.location.reload()
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const navigate = useCallback((next: DashboardRoute) => {
    setPortalRoute(next, false)
    setRoute(next)
  }, [])

  async function login(credentials: SignInCredentials): Promise<SignInResult> {
    if (checking || !session || session.authenticated) return { ok: false, message: 'Sign-in isn’t available yet. Try again.' }
    try {
      const verified = await signIn(credentials, session.csrf_token)
      const confirmed = await getSession()
      if (!samePrincipal(verified, confirmed)) {
        refreshSession()
        return { ok: false, message: 'Sign-in couldn’t be verified. Try again.' }
      }
      setSession(confirmed)
      setSessionNotice(null)
      setConnectionError(null)
      return { ok: true }
    } catch (error) {
      if (error instanceof PortalApiError && error.status === 403) refreshSession()
      return { ok: false, message: signInError(error) }
    }
  }

  if (session?.authenticated) return <Dashboard session={session} route={route === LOGIN_PATH ? DASHBOARD_PATH : route} onNavigate={navigate} refreshSession={refreshSession} sessionNotice={sessionNotice} />
  if (checking && route !== LOGIN_PATH) return <main className="route-not-found" role="status"><p>Checking your session…</p></main>
  return <App checking={checking} connectionError={connectionError} onRetry={() => refreshSession()} onSignIn={login} />
}
