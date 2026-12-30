export const LOGIN_PATH = '/login'
export const DASHBOARD_PATH = '/dashboard'
export const PASSWORD_CHANGE_PATH = '/change-password'
export const ADMIN_ROUTES = ['/admin', '/admin/applications', '/admin/users', '/admin/access'] as const
export type AdminRoute = typeof ADMIN_ROUTES[number]
export const DASHBOARD_ROUTES = ['/dashboard', '/apps', '/recent', '/profile', '/settings', ...ADMIN_ROUTES] as const
export function isAdminRoute(path: string): path is AdminRoute { return ADMIN_ROUTES.includes(path as AdminRoute) }
export type DashboardRoute = typeof DASHBOARD_ROUTES[number]
export type PortalRoute = typeof LOGIN_PATH | typeof PASSWORD_CHANGE_PATH | DashboardRoute

export function portalRoute(path: string): PortalRoute | null {
  const canonical = path === '/' ? LOGIN_PATH : path.replace(/\/$/, '')
  return canonical === LOGIN_PATH || canonical === PASSWORD_CHANGE_PATH || DASHBOARD_ROUTES.includes(canonical as DashboardRoute) ? canonical as PortalRoute : null
}

export function routeTitle(path: PortalRoute) {
  return ({ '/login': 'Sign in', '/dashboard': 'For you', '/apps': 'All apps', '/recent': 'Recent', '/profile': 'Profile', '/settings': 'Settings', '/change-password': 'Change password', '/admin': 'Organizations', '/admin/applications': 'Applications', '/admin/users': 'Users', '/admin/access': 'Access' } as const)[path]
}

export function setPortalRoute(path: PortalRoute, replace = true) {
  if (window.location.pathname !== path || window.location.search || window.location.hash) {
    if (replace) window.history.replaceState(null, '', path)
    else window.history.pushState(null, '', path)
  }
  document.title = `${routeTitle(path)} | VSPH App Portal`
}
