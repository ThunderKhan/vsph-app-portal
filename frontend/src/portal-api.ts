export type PortalRole = 'superadmin' | 'admin' | 'user'

export type PortalUser = { id: number; email: string; role: PortalRole; display_name: string | null; must_change_password: boolean }
export type AnonymousSession = { authenticated: false; user: null; csrf_token: string }
export type AuthenticatedSession = { authenticated: true; user: PortalUser; csrf_token: string }
export type PortalSession = AnonymousSession | AuthenticatedSession
export type PortalApp = { key: string; name: string; description: string }
export type FrequentApp = PortalApp & { visit_count: number; last_visited_at: string }
export type SignInCredentials = { email: string; password: string; remember_me: boolean }
export type SignInResult = { ok: true } | { ok: false; message: string }
export type LaunchDestination = `/${string}/login`
export const KEY_PATTERN = '[a-z][a-z0-9-]{1,63}'
const reserved = new Set(['admin','api','portal-api','dashboard','login','logout','apps','profile','change-password','auth','assets','static','vite','src','public','health','preview','management','manage','settings','audit-log','favicon','robots','sitemap','recent','branding','licenses'])
const keyPattern = new RegExp(`^${KEY_PATTERN}$`)
export function isRegistryKey(key: string): boolean { return keyPattern.test(key) }
export function isDynamicAppKey(key: string): boolean { return isRegistryKey(key) && !reserved.has(key) && key !== 'crm' && key !== 'lms' }
export function isLaunchDestination(key: string, value: unknown): value is LaunchDestination {
  if (key === 'crm') return value === '/crm/v2/login'
  if (key === 'lms') return value === '/lms/login'
  if (!isDynamicAppKey(key) || typeof value !== 'string' || value.length > 200) return false
  const parts = value.split('/')
  return parts.length >= 3 && parts[0] === '' && parts[1] === key && parts.at(-1) === 'login' &&
    parts.slice(2,-1).every(part => /^[a-z0-9][a-z0-9-]{0,63}$/.test(part) && !reserved.has(part) && part !== 'crm' && part !== 'lms')
}

export class PortalApiError extends Error {
  constructor(readonly status: number, readonly code: string) {
    super('Portal API request failed')
  }
}

export class PortalActorMismatchError extends Error {
  constructor() { super('Application actor does not match the verified session') }
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function csrfToken(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Za-z0-9]{1,256}$/.test(value)
}

function role(value: unknown): value is PortalRole {
  return value === 'superadmin' || value === 'admin' || value === 'user'
}

function parseSession(value: unknown): PortalSession {
  if (!record(value) || !csrfToken(value.csrf_token)) throw new Error('Invalid session response')
  if (value.authenticated === false && value.user === null) {
    return { authenticated: false, user: null, csrf_token: value.csrf_token }
  }
  if (value.authenticated === true && record(value.user) &&
      typeof value.user.id === 'number' && Number.isSafeInteger(value.user.id) && value.user.id > 0 &&
      typeof value.user.email === 'string' && value.user.email.length > 0 && role(value.user.role) && typeof value.user.must_change_password === 'boolean' &&
      (value.user.display_name === null || (typeof value.user.display_name === 'string' && value.user.display_name.trim().length > 0))) {
    return { authenticated: true, user: { id: value.user.id, email: value.user.email, role: value.user.role, display_name: value.user.display_name, must_change_password: value.user.must_change_password }, csrf_token: value.csrf_token }
  }
  throw new Error('Invalid session response')
}

export async function request(path: string, init: RequestInit = {}): Promise<Response> {
  const response = await fetch(path, {
    ...init,
    credentials: 'same-origin',
    mode: 'same-origin',
    cache: 'no-store',
    redirect: 'error',
    headers: { Accept: 'application/json', ...init.headers },
  })
  if (!response.ok) {
    let code = 'unavailable'
    try {
      const value: unknown = await response.json()
      if (record(value) && typeof value.code === 'string') code = value.code
    } catch { /* Never display an untrusted response body or raw server error. */ }
    throw new PortalApiError(response.status, code)
  }
  return response
}

export async function getSession(signal?: AbortSignal): Promise<PortalSession> {
  const response = await request('/portal-api/session', { signal })
  return parseSession(await response.json())
}

export async function signIn(credentials: SignInCredentials, token: string): Promise<AuthenticatedSession> {
  const response = await request('/portal-api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-CSRFToken': token },
    body: JSON.stringify(credentials),
  })
  const session = parseSession(await response.json())
  if (!session.authenticated) throw new Error('Sign-in did not create an authenticated session')
  return session
}

export async function signOut(token: string): Promise<void> {
  const response = await request('/portal-api/auth/logout', {
    method: 'POST', headers: { 'X-CSRFToken': token },
  })
  if (response.status !== 204) throw new Error('Unconfirmed sign-out')
}

export async function changePassword(current_password: string, new_password: string, token: string): Promise<void> {
  const response = await request('/portal-api/auth/change-password', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRFToken': token },
    body: JSON.stringify({ current_password, new_password }),
  })
  if (response.status !== 204) throw new Error('Unconfirmed password change')
}

export async function getApps(expectedUserId: number, signal?: AbortSignal): Promise<PortalApp[]> {
  const response = await request('/portal-api/apps', { signal })
  const value: unknown = await response.json()
  if (!record(value) || typeof value.user_id !== 'number' || !Number.isSafeInteger(value.user_id) || value.user_id < 1 || value.user_id !== expectedUserId) throw new PortalActorMismatchError()
  if (!Array.isArray(value.apps)) throw new Error('Invalid application response')
  const result: PortalApp[] = []
  const keys = new Set<string>()
  for (const app of value.apps) {
    if (!record(app) || typeof app.key !== 'string' || !(app.key === 'crm' || app.key === 'lms' || isDynamicAppKey(app.key)) ||
        typeof app.name !== 'string' || !app.name.trim() || typeof app.description !== 'string' || Array.from(app.description).length > 240 || keys.has(app.key)) throw new Error('Invalid application response')
    keys.add(app.key)
    result.push({ key: app.key, name: app.name, description: app.description })
  }
  return result
}

export async function getFrequentApps(expectedUserId: number, signal?: AbortSignal): Promise<FrequentApp[]> {
  const response = await request('/portal-api/apps/frequent', { signal })
  const value: unknown = await response.json()
  if (!record(value) || typeof value.user_id !== 'number' || !Number.isSafeInteger(value.user_id) || value.user_id < 1 || value.user_id !== expectedUserId) throw new PortalActorMismatchError()
  if (!Array.isArray(value.apps)) throw new Error('Invalid application history response')
  const keys = new Set<string>()
  const result: FrequentApp[] = []
  for (const app of value.apps) {
    if (!record(app) || typeof app.key !== 'string' || !(app.key === 'crm' || app.key === 'lms' || isDynamicAppKey(app.key)) ||
        typeof app.name !== 'string' || !app.name.trim() || typeof app.description !== 'string' || Array.from(app.description).length > 240 || keys.has(app.key) ||
        typeof app.visit_count !== 'number' || !Number.isSafeInteger(app.visit_count) || app.visit_count < 1 ||
        typeof app.last_visited_at !== 'string' || !Number.isFinite(Date.parse(app.last_visited_at))) throw new Error('Invalid application history response')
    keys.add(app.key)
    result.push({ key: app.key, name: app.name, description: app.description, visit_count: app.visit_count, last_visited_at: app.last_visited_at })
  }
  return result
}

export async function launchApp(key: string, token: string): Promise<LaunchDestination> {
  const response = await request(`/portal-api/apps/${encodeURIComponent(key)}/launch`, {
    method: 'POST', headers: { 'X-CSRFToken': token },
  })
  const value: unknown = await response.json()
  if (!record(value) || !isLaunchDestination(key, value.url)) throw new Error('Unapproved launch destination')
  return value.url
}

export function isExpired(error: unknown): boolean {
  return error instanceof PortalApiError && (error.status === 401 || (error.status === 403 && error.code === 'password_change_required'))
}

export function signInError(error: unknown): string {
  if (error instanceof PortalApiError) {
    if (error.code === 'invalid_credentials') return 'Email or password is incorrect. Try again.'
    if (error.status === 429 || error.code === 'rate_limited') return 'Too many sign-in attempts. Try again later.'
    if (error.status === 403) return 'Sign-in couldn’t be verified. Try again.'
    if (error.code === 'invalid_request') return 'Check your email and password and try again.'
  }
  return 'Sign-in is unavailable. Try again.'
}
