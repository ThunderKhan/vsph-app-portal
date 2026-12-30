import { useCallback, useEffect, useState } from 'react'
import App from './App'
import Dashboard from './Dashboard'
import PasswordChange from './PasswordChange'
import { changePassword, getSession, PortalApiError, signIn, signInError, signOut } from './portal-api'
import { DASHBOARD_PATH, LOGIN_PATH, PASSWORD_CHANGE_PATH, isSuperadminRoute, portalRoute, setPortalRoute, type DashboardRoute, type PortalRoute } from './portal-routes'
import type { AuthenticatedSession, PortalRole, PortalSession, SignInCredentials, SignInResult } from './portal-api'

function samePrincipal(first: AuthenticatedSession, second: PortalSession): second is AuthenticatedSession {
  return second.authenticated && first.user.id === second.user.id && first.user.email === second.user.email && first.user.role === second.user.role && first.user.display_name === second.user.display_name && first.user.must_change_password === second.user.must_change_password && first.csrf_token === second.csrf_token
}

// Browser-memory preference only, attached to a verified session lease.
// No identity/catalog data is retained across a session change or page reload.
type SidebarPreference = { userId: number; role: PortalRole; csrfToken: string; collapsed: boolean }
function sameSidebarSession(preference: SidebarPreference | null, session: AuthenticatedSession) {
  return preference !== null && preference.userId === session.user.id && preference.role === session.user.role && preference.csrfToken === session.csrf_token
}

function authorizedRoute(session: PortalSession|null, route: PortalRoute): PortalRoute {
  if (!session?.authenticated) return LOGIN_PATH
  if (session.user.must_change_password) return PASSWORD_CHANGE_PATH
  if (route === LOGIN_PATH || route === PASSWORD_CHANGE_PATH || (isSuperadminRoute(route) && session.user.role !== 'superadmin')) return DASHBOARD_PATH
  return route
}

export default function AuthPortal() {
  const [session, setSession] = useState<PortalSession | null>(null)
  const [sidebarPreference, setSidebarPreference] = useState<SidebarPreference | null>(null)
  const [checking, setChecking] = useState(true)
  const [connectionError, setConnectionError] = useState<string | null>(null)
  const [sessionNotice, setSessionNotice] = useState<string | null>(null)
  const [signInNotice, setSignInNotice] = useState<string | null>(null)
  const [revision, setRevision] = useState(0)
  const [route, setRoute] = useState<PortalRoute>(() => portalRoute(window.location.pathname) ?? LOGIN_PATH)

  const acceptSession = useCallback((data: PortalSession) => {
    setSidebarPreference(prior => {
      if (!data.authenticated) return null
      return !data.user.must_change_password && sameSidebarSession(prior, data) ? prior : { userId: data.user.id, role: data.user.role, csrfToken: data.csrf_token, collapsed: true }
    })
    setSession(data)
  }, [])

  const changeDesktopCollapsed = useCallback((collapsed: boolean) => {
    if (!session?.authenticated) return
    // A stale action from a remounted or replaced dashboard cannot overwrite
    // a different account/session's preference.
    setSidebarPreference(prior => sameSidebarSession(prior, session) && prior ? { ...prior, collapsed } : prior)
  }, [session])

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
        acceptSession(data)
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
  }, [revision, acceptSession])

  useEffect(() => {
    if (checking) return
    const target = authorizedRoute(session, route)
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
      acceptSession(confirmed)
      setSessionNotice(null)
      setSignInNotice(null)
      setConnectionError(null)
      return { ok: true }
    } catch (error) {
      if (error instanceof PortalApiError && error.status === 403) refreshSession()
      return { ok: false, message: signInError(error) }
    }
  }

  async function completeChange(currentPassword: string, newPassword: string): Promise<SignInResult> {
    if (!session?.authenticated || !session.user.must_change_password) return {ok:false,message:'This password change is no longer available. Sign in again.'}
    try {
      await changePassword(currentPassword,newPassword,session.csrf_token)
    } catch (error) {
      if (error instanceof PortalApiError && error.code!=='invalid_credentials' && (error.status===401 || error.status===403)) refreshSession()
      return {ok:false,message:error instanceof PortalApiError && error.code==='invalid_credentials' ? 'That current password is incorrect. Try again.' : error instanceof PortalApiError && error.status===400 ? 'Check your current and new password and try again.' : 'Couldn’t confirm the password change. Sign in again if needed.'}
    }
    // A successful change revokes every old session. Do not accept a dashboard
    // session without a fresh verification; require a new sign-in.
    setSignInNotice('Password changed. Sign in with your new password.')
    try { const current=await getSession(); if (!current.authenticated) acceptSession(current); else refreshSession() }
    catch { refreshSession() }
    setRoute(LOGIN_PATH)
    setPortalRoute(LOGIN_PATH)
    return {ok:true}
  }
  async function forcedLogout(): Promise<SignInResult> {
    if (!session?.authenticated) return {ok:false,message:'Sign in again.'}
    try { await signOut(session.csrf_token); setSignInNotice(null); refreshSession(); return {ok:true} }
    catch (error) { if (error instanceof PortalApiError && (error.status===401 || error.status===403)) refreshSession(); return {ok:false,message:'Couldn’t log out. Try again.'} }
  }
  if (session?.authenticated && session.user.must_change_password) return <PasswordChange session={session} onChange={completeChange} onLogout={forcedLogout} refreshSession={refreshSession} />
  if (session?.authenticated) {
    const destination=authorizedRoute(session,route)
    return <Dashboard session={session} route={destination === LOGIN_PATH || destination === PASSWORD_CHANGE_PATH ? DASHBOARD_PATH : destination} onNavigate={navigate} refreshSession={refreshSession} sessionNotice={sessionNotice}
      desktopCollapsed={sameSidebarSession(sidebarPreference, session) && sidebarPreference !== null ? sidebarPreference.collapsed : true} onDesktopCollapsed={changeDesktopCollapsed} />
  }
  if (checking && route !== LOGIN_PATH) return <main className="route-not-found" role="status"><p>Checking your session…</p></main>
  return <App checking={checking} connectionError={connectionError} notice={signInNotice} onRetry={() => refreshSession()} onSignIn={login} />
}
