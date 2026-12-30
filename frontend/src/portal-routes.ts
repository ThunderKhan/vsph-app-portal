export const LOGIN_PATH = '/login'
export const DASHBOARD_PATH = '/dashboard'
export const PASSWORD_CHANGE_PATH = '/change-password'
export const ADMIN_ROUTES = ['/admin', '/admin/applications', '/admin/users'] as const
export type AdminSectionRoute = typeof ADMIN_ROUTES[number]
export type AdminUserRoute = `/admin/users/${number}`
export type AdminRoute = AdminSectionRoute | AdminUserRoute
export const DASHBOARD_ROUTES = ['/dashboard', '/apps', '/recent', '/profile', '/settings', ...ADMIN_ROUTES] as const
export type DashboardRoute = typeof DASHBOARD_ROUTES[number] | AdminUserRoute
export type PortalRoute = typeof LOGIN_PATH | typeof PASSWORD_CHANGE_PATH | DashboardRoute

export function adminUserId(path: string): number | null {
  const match = /^\/admin\/users\/([1-9]\d*)$/.exec(path)
  if (!match) return null
  const id = Number(match[1])
  return Number.isSafeInteger(id) && id > 0 ? id : null
}
export function isAdminUserRoute(path: string): path is AdminUserRoute { return adminUserId(path) !== null }
export function isAdminRoute(path: string): path is AdminRoute {
  return ADMIN_ROUTES.includes(path as AdminSectionRoute) || isAdminUserRoute(path)
}
export function adminUserRoute(id: number): AdminUserRoute {
  if (!Number.isSafeInteger(id) || id < 1) throw new Error('Invalid portal user identifier')
  return `/admin/users/${id}`
}
export function adminSectionRoute(path: AdminRoute): AdminSectionRoute {
  return isAdminUserRoute(path) ? '/admin/users' : path
}

export function portalRoute(path: string): PortalRoute | null {
  const canonical = path === '/' ? LOGIN_PATH : path.replace(/\/$/, '')
  // Old bookmarked access page is replaced by user-specific access details.
  if (canonical === '/admin/access') return '/admin/users'
  if (isAdminUserRoute(canonical)) return canonical
  return canonical === LOGIN_PATH || canonical === PASSWORD_CHANGE_PATH || DASHBOARD_ROUTES.includes(canonical as typeof DASHBOARD_ROUTES[number]) ? canonical as PortalRoute : null
}

export function routeTitle(path: PortalRoute) {
  if (isAdminUserRoute(path)) return 'User access'
  return ({ '/login': 'Sign in', '/dashboard': 'For you', '/apps': 'All apps', '/recent': 'Recent', '/profile': 'Profile', '/settings': 'Settings', '/change-password': 'Change password', '/admin': 'Organizations', '/admin/applications': 'Applications', '/admin/users': 'Users' } as const)[path]
}

export function setPortalRoute(path: PortalRoute, replace = true) {
  if (window.location.pathname !== path || window.location.search || window.location.hash) {
    if (replace) window.history.replaceState(null, '', path)
    else window.history.pushState(null, '', path)
  }
  document.title = `${routeTitle(path)} | VSPH App Portal`
}
