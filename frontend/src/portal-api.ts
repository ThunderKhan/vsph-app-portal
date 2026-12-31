export type PortalRole = 'superadmin' | 'admin' | 'user'

export type PortalUser = { id: number; email: string; role: PortalRole; display_name: string | null; must_change_password: boolean }
export type AnonymousSession = { authenticated: false; user: null; csrf_token: string; email_enabled:boolean }
export type AuthenticatedSession = { authenticated: true; user: PortalUser; csrf_token: string; email_enabled:boolean }
export type PortalSession = AnonymousSession | AuthenticatedSession
export type PortalApp = { key: string; name: string; description: string }
export type FrequentApp = PortalApp & { visit_count: number; last_visited_at: string }
export type SignInCredentials = { email: string; password: string; remember_me: boolean }
export type SignInResult = { ok: true } | { ok: false; message: string }
export type LaunchDestination = `/${string}/login`
export type SsoLaunchDestination = `/crm/v2/portal-sso?organization_id=${number}`|`/lms/api/auth/portal/start/?organization_id=${number}`
export type LaunchContext={organization_id:number;name:string}
export type LaunchContexts={mode:'native'|'sso';contexts:LaunchContext[]}
export const KEY_PATTERN = '[a-z][a-z0-9-]{1,63}'
const reserved = new Set(['admin','api','portal','portal-api','dashboard','login','logout','apps','profile','change-password','auth','assets','static','vite','src','public','health','preview','management','manage','settings','audit-log','favicon','robots','sitemap','recent','branding','licenses'])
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

function parseUser(value:unknown):PortalUser{
  if(!record(value)||typeof value.id!=='number'||!Number.isSafeInteger(value.id)||value.id<1||
    typeof value.email!=='string'||!value.email.length||value.email.length>254||!role(value.role)||typeof value.must_change_password!=='boolean'||
    !(value.display_name===null||(typeof value.display_name==='string'&&value.display_name.trim()&&Array.from(value.display_name).length<=100)))throw new Error('Invalid session user')
  return {id:value.id,email:value.email,role:value.role,display_name:value.display_name as string|null,must_change_password:value.must_change_password}
}
function parseSession(value: unknown): PortalSession {
  if (!record(value) || !csrfToken(value.csrf_token) || (value.email_enabled!==undefined&&typeof value.email_enabled!=='boolean')) throw new Error('Invalid session response')
  const email_enabled=value.email_enabled===true
  if (value.authenticated === false && value.user === null) {
    return { authenticated: false, user: null, csrf_token: value.csrf_token,email_enabled }
  }
  if(value.authenticated===true)return {authenticated:true,user:parseUser(value.user),csrf_token:value.csrf_token,email_enabled}
  throw new Error('Invalid session response')
}

export function sameIdentityLease(first:AuthenticatedSession,second:PortalSession):second is AuthenticatedSession{
  return second.authenticated&&first.user.id===second.user.id&&first.user.email===second.user.email&&first.user.role===second.user.role&&
    first.user.must_change_password===second.user.must_change_password&&first.csrf_token===second.csrf_token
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

export async function updateOwnProfile(display_name:string,session:AuthenticatedSession):Promise<PortalUser>{
  const response=await request('/portal-api/profile',{method:'PATCH',headers:{'Content-Type':'application/json','X-CSRFToken':session.csrf_token},body:JSON.stringify({display_name})})
  if(response.status!==200)throw new Error('Unconfirmed profile change')
  const data:unknown=await response.json()
  if(!record(data)||data.user_id!==session.user.id)throw new PortalActorMismatchError()
  const user=parseUser(data.user)
  if(user.id!==session.user.id||user.email!==session.user.email||user.role!==session.user.role||user.must_change_password!==session.user.must_change_password)throw new PortalActorMismatchError()
  return user
}
export async function requestEmailChange(new_email:string,current_password:string,token:string):Promise<void>{
  const response=await request('/portal-api/profile/email-change-request',{method:'POST',headers:{'Content-Type':'application/json','X-CSRFToken':token},body:JSON.stringify({new_email,current_password})})
  if(response.status!==202)throw new Error('Unconfirmed email request')
}
export async function requestPasswordReset(email:string,token:string):Promise<void>{
  const response=await request('/portal-api/auth/password-reset-request',{method:'POST',headers:{'Content-Type':'application/json','X-CSRFToken':token},body:JSON.stringify({email})})
  if(response.status!==202)throw new Error('Unconfirmed reset request')
}
export type EmailLinkPurpose='invite'|'reset'|'email'
export async function redeemEmailLink(purpose:EmailLinkPurpose,linkToken:string,password:string,csrf:string):Promise<void>{
  if(!/^[0-9a-f]{64}$/.test(linkToken))throw new Error('Invalid email token')
  const path=purpose==='invite'?'invitation-accept':purpose==='reset'?'password-reset':'email-change-confirm'
  const data=purpose==='email'?{token:linkToken,current_password:password}:{token:linkToken,new_password:password}
  const response=await request('/portal-api/auth/'+path,{method:'POST',headers:{'Content-Type':'application/json','X-CSRFToken':csrf},body:JSON.stringify(data)})
  if(response.status!==204)throw new Error('Unconfirmed link redemption')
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

export async function getLaunchContexts(key:string,expectedUserId:number,signal?:AbortSignal):Promise<LaunchContexts>{
  if(key!=='crm'&&key!=='lms'&&!isDynamicAppKey(key))throw new Error('Invalid application key')
  const response=await request('/portal-api/apps/'+encodeURIComponent(key)+'/launch-contexts',{signal})
  const data:unknown=await response.json()
  if(!record(data)||data.user_id!==expectedUserId)throw new PortalActorMismatchError()
  if(data.app_key!==key||(data.mode!=='native'&&data.mode!=='sso')||!Array.isArray(data.contexts)||(data.mode==='native'&&data.contexts.length!==0)||(data.mode==='sso'&&key!=='crm'&&key!=='lms'))throw new Error('Invalid launch contexts')
  const seen=new Set<number>(),contexts:LaunchContext[]=[]
  for(const context of data.contexts){
    if(!record(context)||typeof context.organization_id!=='number'||!Number.isSafeInteger(context.organization_id)||context.organization_id<1||context.organization_id>2147483647||seen.has(context.organization_id)||typeof context.name!=='string'||!context.name.trim()||Array.from(context.name).length>80)throw new Error('Invalid launch context')
    seen.add(context.organization_id);contexts.push({organization_id:context.organization_id,name:context.name})
  }
  return {mode:data.mode,contexts}
}
export async function launchApp(key: string, token: string,organizationId?:number): Promise<LaunchDestination|SsoLaunchDestination> {
  if(organizationId!==undefined&&(!Number.isSafeInteger(organizationId)||organizationId<1||organizationId>2147483647||(key!=='crm'&&key!=='lms')))throw new Error('Invalid launch organization')
  const response = await request(`/portal-api/apps/${encodeURIComponent(key)}/launch`, {
    method: 'POST', headers: { 'X-CSRFToken': token,...(organizationId!==undefined?{'Content-Type':'application/json'}:{}) },...(organizationId!==undefined?{body:JSON.stringify({organization_id:organizationId})}:{})
  })
  const value: unknown = await response.json()
  if(!record(value))throw new Error('Unapproved launch destination')
  if(organizationId!==undefined){
    const expected=key==='crm'?'/crm/v2/portal-sso?organization_id='+organizationId:'/lms/api/auth/portal/start/?organization_id='+organizationId
    if(value.url!==expected)throw new Error('Unapproved SSO launch destination')
    return value.url as SsoLaunchDestination
  }
  if (!isLaunchDestination(key, value.url)) throw new Error('Unapproved launch destination')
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
