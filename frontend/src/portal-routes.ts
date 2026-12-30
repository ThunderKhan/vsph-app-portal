export const LOGIN_PATH = '/login'
export const DASHBOARD_PATH = '/dashboard'
export const DASHBOARD_ROUTES = ['/dashboard', '/apps', '/recent', '/profile', '/settings'] as const
export type DashboardRoute = typeof DASHBOARD_ROUTES[number]
export type PortalRoute = typeof LOGIN_PATH | DashboardRoute

export function portalRoute(path: string): PortalRoute | null {
  const canonical = path === '/' ? LOGIN_PATH : path.replace(/\/$/, '')
  return canonical === LOGIN_PATH || DASHBOARD_ROUTES.includes(canonical as DashboardRoute) ? canonical as PortalRoute : null
}

export function routeTitle(path: PortalRoute) {
  return ({ '/login': 'Sign in', '/dashboard': 'For you', '/apps': 'All apps', '/recent': 'Recent', '/profile': 'Profile', '/settings': 'Settings' } as const)[path]
}

export function setPortalRoute(path: PortalRoute, replace = true) {
  if (window.location.pathname !== path || window.location.search || window.location.hash) {
    if (replace) window.history.replaceState(null, '', path)
    else window.history.pushState(null, '', path)
  }
  document.title = `${routeTitle(path)} | VSPH App Portal`
}
