export const LOGIN_PATH = '/login'
const namespace=import.meta.env?.BASE_URL==='/portal/'?'/portal':''
export const portalHref=(path:string)=>path===LOGIN_PATH?path:namespace+path
export const portalAsset=(path:string)=>namespace+path
export const DASHBOARD_PATH = '/dashboard'
export const PASSWORD_CHANGE_PATH = '/change-password'
export const AUDIT_LOG_PATH = '/audit-log'
export const FORGOT_PASSWORD_PATH='/auth/forgot-password'
export const EMAIL_LINK_ROUTES=['/auth/invite','/auth/reset-password','/auth/confirm-email'] as const
export type EmailLinkRoute=typeof EMAIL_LINK_ROUTES[number]
export type EmailAuthRoute=EmailLinkRoute|typeof FORGOT_PASSWORD_PATH
export function isEmailLinkRoute(path:string):path is EmailLinkRoute{return EMAIL_LINK_ROUTES.includes(path as EmailLinkRoute)}
export function isEmailAuthRoute(path:string):path is EmailAuthRoute{return path===FORGOT_PASSWORD_PATH||isEmailLinkRoute(path)}
export function emailLinkToken(path:string,fragment:string):string|null{if(!isEmailLinkRoute(path))return null;return /^#token=([0-9a-f]{64})$/.exec(fragment)?.[1]??null}
export const ADMIN_ROUTES = ['/admin', '/admin/applications', '/admin/users'] as const
export type AdminSectionRoute = typeof ADMIN_ROUTES[number]
export type AdminUserRoute = `/admin/users/${number}`
export type AdminOrganizationRoute = `/admin/organizations/${number}`
export type AdminAppRoute = `/admin/applications/${string}`
export type AdminRoute = AdminSectionRoute | AdminUserRoute | AdminOrganizationRoute | AdminAppRoute
export const DASHBOARD_ROUTES = ['/dashboard', '/apps', '/recent', '/profile', '/settings', AUDIT_LOG_PATH, ...ADMIN_ROUTES] as const
export type DashboardRoute = typeof DASHBOARD_ROUTES[number] | AdminRoute
export type PortalRoute = typeof LOGIN_PATH | typeof PASSWORD_CHANGE_PATH | DashboardRoute | EmailAuthRoute

export function adminUserId(path: string): number | null {
  const match = /^\/admin\/users\/([1-9]\d*)$/.exec(path)
  if (!match) return null
  const id = Number(match[1])
  return Number.isSafeInteger(id) && id > 0 ? id : null
}
export function isAdminUserRoute(path: string): path is AdminUserRoute { return adminUserId(path) !== null }
export function adminOrganizationId(path: string): number | null {
  const match = /^\/admin\/organizations\/([1-9]\d*)$/.exec(path)
  if (!match) return null
  const id = Number(match[1])
  return Number.isSafeInteger(id) && id > 0 ? id : null
}
export function isAdminOrganizationRoute(path:string): path is AdminOrganizationRoute {return adminOrganizationId(path)!==null}
export function adminAppKey(path:string): string|null {
  return /^\/admin\/applications\/([a-z][a-z0-9-]{1,63})$/.exec(path)?.[1]??null
}
export function isAdminAppRoute(path:string): path is AdminAppRoute {return adminAppKey(path)!==null}

export function isAdminRoute(path: string): path is AdminRoute {
  return ADMIN_ROUTES.includes(path as AdminSectionRoute) || isAdminUserRoute(path) || isAdminOrganizationRoute(path) || isAdminAppRoute(path)
}
export function isSuperadminRoute(path:string): boolean {return path===AUDIT_LOG_PATH||isAdminRoute(path)}
export function adminUserRoute(id: number): AdminUserRoute {
  if (!Number.isSafeInteger(id) || id < 1) throw new Error('Invalid portal user identifier')
  return `/admin/users/${id}`
}
export function adminOrganizationRoute(id:number): AdminOrganizationRoute {
  if(!Number.isSafeInteger(id)||id<1)throw new Error('Invalid portal organization identifier')
  return `/admin/organizations/${id}`
}
export function adminApplicationRoute(key:string): AdminAppRoute {
  if(!/^[a-z][a-z0-9-]{1,63}$/.test(key))throw new Error('Invalid portal app key')
  return `/admin/applications/${key}`
}
export function adminSectionRoute(path: AdminRoute): AdminSectionRoute {
  return isAdminUserRoute(path)?'/admin/users':isAdminOrganizationRoute(path)?'/admin':isAdminAppRoute(path)?'/admin/applications':path
}

export function portalRoute(path: string): PortalRoute | null {
  const localPath=namespace&&path.startsWith(namespace+'/')?path.slice(namespace.length):path
  if(namespace&&path!=='/'&&path!==LOGIN_PATH&&path!==LOGIN_PATH+'/'&&localPath===path)return null
  const canonical = localPath === '/' ? LOGIN_PATH : localPath.replace(/\/$/, '')
  // Old bookmarked access page is replaced by user-specific access details.
  if (canonical === '/admin/access') return '/admin/users'
  if (isAdminUserRoute(canonical)||isAdminOrganizationRoute(canonical)||isAdminAppRoute(canonical)) return canonical
  return canonical === LOGIN_PATH || canonical === PASSWORD_CHANGE_PATH || isEmailAuthRoute(canonical) || DASHBOARD_ROUTES.includes(canonical as typeof DASHBOARD_ROUTES[number]) ? canonical as PortalRoute : null
}

export function routeTitle(path: PortalRoute) {
  if (isAdminUserRoute(path)) return 'Edit user'
  if (isAdminOrganizationRoute(path)) return 'Edit organization'
  if (isAdminAppRoute(path)) return 'Edit app'
  return ({ '/login': 'Sign in', '/dashboard': 'For you', '/apps': 'All apps', '/recent': 'Recent', '/profile': 'Profile', '/settings': 'Settings', '/audit-log': 'Audit log', '/auth/forgot-password':'Reset password', '/auth/invite':'Set your password', '/auth/reset-password':'Reset your password', '/auth/confirm-email':'Confirm email', '/change-password': 'Change password', '/admin': 'Organizations', '/admin/applications': 'Applications', '/admin/users': 'Users' } as const)[path]
}

export function setPortalRoute(path: PortalRoute, replace = true) {
  const href=portalHref(path)
  if (window.location.pathname !== href || window.location.search || window.location.hash) {
    if (replace) window.history.replaceState(null, '', href)
    else window.history.pushState(null, '', href)
  }
  document.title = `${routeTitle(path)} | VSPH App Portal`
}
