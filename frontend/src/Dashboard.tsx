import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react'
import { getApps, getFrequentApps, getSession, isExpired, launchApp, PortalApiError, signOut } from './portal-api'
import type { AuthenticatedSession, FrequentApp, PortalApp, PortalSession } from './portal-api'
import AccountAvatar from './AccountAvatar'
import { routeTitle, type DashboardRoute } from './portal-routes'

// Local outline icons share the existing VSPH 24-unit icon grid.
const icons = {
  panel: ['M3 5h18v14H3z', 'M9 5v14', 'M15 9l-3 3l3 3'],
  home: ['M3 11l9-8l9 8v9h-6v-6H9v6H3z'],
  recent: ['M12 22a10 10 0 1 0 0-20a10 10 0 0 0 0 20z', 'M12 6v6l4 2'],
  grid: ['M3 3h7v7H3z', 'M14 3h7v7h-7z', 'M3 14h7v7H3z', 'M14 14h7v7h-7z'],
  search: ['M10.5 17a6.5 6.5 0 1 0 0-13a6.5 6.5 0 0 0 0 13z', 'M15.5 15.5L21 21'],
  chevron: ['M9 6l6 6l-6 6'],
  down: ['M6 9l6 6l6-6'],
  user: ['M12 12a4 4 0 1 0 0-8a4 4 0 0 0 0 8z', 'M4 21v-2a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v2'],
  logout: ['M10 4H4v16h6', 'M8 12h13', 'M17 8l4 4l-4 4'],
  arrow: ['M5 12h14', 'M14 7l5 5l-5 5'],
  close: ['M6 6l12 12', 'M18 6L6 18'],
} as const

type IconName = keyof typeof icons
function Icon({ name, className }: { name: IconName; className?: string }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className={className} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{icons[name].map(path => <path key={path} d={path} />)}</svg>
}

const marks: Record<string, string> = { crm: '/branding/vsph-crm-app.svg', lms: '/branding/vsph-lms-app.svg' }
const descriptions: Record<string, string> = { crm: 'Customer management', lms: 'Learning management' }
function AppMark({ app, className = '' }: { app: PortalApp; className?: string }) {
  const mark = marks[app.key]
  return mark ? <img className={`dashboard-app-mark ${className}`} src={mark} alt="" width="64" height="64" /> : <span className={`dashboard-app-mark dashboard-app-mark-fallback ${className}`} aria-hidden="true"><Icon name="grid" /></span>
}

function samePrincipal(first: AuthenticatedSession, second: PortalSession): second is AuthenticatedSession {
  return second.authenticated && first.user.id === second.user.id && first.user.email === second.user.email && first.user.role === second.user.role
}

type HistoryState = { kind: 'error' } | { kind: 'ready'; apps: FrequentApp[] }
type Catalog = { kind: 'loading' } | { kind: 'error' } | { kind: 'ready'; apps: PortalApp[]; history: HistoryState }

const navigation = [
  { route: '/dashboard', name: 'For you', icon: 'home' },
  { route: '/recent', name: 'Recent', icon: 'recent' },
  { route: '/apps', name: 'All apps', icon: 'grid' },
] as const

function localNavigation(event: MouseEvent<HTMLAnchorElement>, navigate: () => void) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  navigate()
}

const narrowQuery = '(max-width: 760px)'
function useNarrow() {
  const [narrow, setNarrow] = useState(() => window.matchMedia(narrowQuery).matches)
  useEffect(() => {
    const media = window.matchMedia(narrowQuery)
    const change = () => setNarrow(media.matches)
    media.addEventListener('change', change)
    return () => media.removeEventListener('change', change)
  }, [])
  return narrow
}

function AccountMenu({ userId, disabled, profile, logout }: { userId: number; disabled: boolean; profile: () => void; logout: () => void }) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const items = useRef<Array<HTMLButtonElement | null>>([])
  const firstFocus = useRef(0)
  function close(restore = false) {
    setOpen(false)
    if (restore) trigger.current?.focus()
  }
  useEffect(() => { if (open) items.current[firstFocus.current]?.focus() }, [open])
  useEffect(() => {
    if (!open) return
    function outside(event: PointerEvent) { if (!box.current?.contains(event.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])
  function keyboard(event: KeyboardEvent<HTMLDivElement>) {
    const index = items.current.indexOf(document.activeElement as HTMLButtonElement)
    if (event.key === 'Escape') { event.preventDefault(); close(true) }
    else if (event.key === 'Tab') close()
    else if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      event.preventDefault()
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? 1 : (index + (event.key === 'ArrowDown' ? 1 : -1) + 2) % 2
      items.current[next]?.focus()
    }
  }
  return <div className="dashboard-account" ref={box} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget as Node)) close() }}>
    <button ref={trigger} type="button" className="dashboard-icon-button dashboard-avatar-button" aria-label="Account menu" aria-haspopup="menu" aria-expanded={open} aria-controls={open ? 'account-menu' : undefined} disabled={disabled}
      onClick={() => { firstFocus.current = 0; setOpen(value => !value) }} onKeyDown={event => {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); firstFocus.current = event.key === 'ArrowDown' ? 0 : 1; setOpen(true) }
        if (event.key === 'Escape') close(true)
      }}><AccountAvatar userId={userId} /></button>
    {open && <div id="account-menu" role="menu" aria-label="Account" className="dashboard-popover dashboard-account-menu" onKeyDown={keyboard}>
      <button type="button" role="menuitem" tabIndex={-1} ref={element => { items.current[0] = element }} onClick={() => { close(); profile() }}><Icon name="user" />Profile</button>
      <button type="button" role="menuitem" tabIndex={-1} ref={element => { items.current[1] = element }} onClick={() => { close(); logout() }}><Icon name="logout" />Logout</button>
    </div>}
  </div>
}

function AppSearch({ query, setQuery, matches, catalogReady, busy, showAll, launch }: {
  query: string; setQuery: (value: string) => void; matches: PortalApp[]; catalogReady: boolean; busy: boolean; showAll: () => void; launch: (key: string) => void
}) {
  const [open, setOpen] = useState(false)
  const field = useRef<HTMLInputElement>(null)
  const visible = open && query.trim().length > 0
  function submit(event: FormEvent) { event.preventDefault(); setOpen(false); showAll() }
  return <form className="dashboard-search" role="search" aria-label="Search applications" onSubmit={submit}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setOpen(false) }}
    onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); setOpen(false); field.current?.focus() } }}>
    <div className="dashboard-search-field"><Icon name="search" /><input ref={field} type="search" aria-label="Search apps" placeholder="Search" value={query} autoComplete="off"
      aria-controls={visible ? 'app-search-results' : undefined} disabled={busy} onFocus={() => setOpen(true)} onChange={event => { setQuery(event.currentTarget.value); setOpen(true) }} /></div>
    {visible && <div id="app-search-results" className="dashboard-popover dashboard-search-results" aria-label="Search results">
      {!catalogReady ? <p role="status">App catalog unavailable.</p> : matches.length === 0 ? <p>No matching apps.</p> : <ul>{matches.map(app => <li key={app.key}>
        <button type="button" disabled={busy} onClick={() => { setOpen(false); launch(app.key) }}><AppMark app={app} /><span>{app.name}</span><Icon name="arrow" /></button>
      </li>)}</ul>}
    </div>}
  </form>
}

function SectionHeader({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="dashboard-section-header"><h2>{title}</h2>{children}</div>
}

function AppCard({ app, busy, active, launch }: { app: PortalApp; busy: boolean; active: boolean; launch: (key: string) => void }) {
  return <button type="button" className="dashboard-app-card dashboard-interactive-card" disabled={busy} onClick={() => launch(app.key)} aria-label={`Open ${app.name}`}>
    <span className="dashboard-app-cover"><AppMark app={app} /></span>
    <span className="dashboard-app-copy"><span className="dashboard-app-name">{active ? `Opening ${app.name}…` : app.name}</span>{descriptions[app.key] && <span className="dashboard-app-description">{descriptions[app.key]}</span>}</span>
  </button>
}
function HistoryCard({ app, busy, launch }: { app: FrequentApp; busy: boolean; launch: (key: string) => void }) {
  const visited = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(app.last_visited_at))
  return <button type="button" className="dashboard-history-card dashboard-interactive-card" disabled={busy} onClick={() => launch(app.key)} aria-label={`Open ${app.name}`}>
    <AppMark app={app} /><span className="dashboard-app-name">{app.name}</span>
    <span className="dashboard-app-description">Opened {app.visit_count} {app.visit_count === 1 ? 'time' : 'times'} through this portal</span>
    <time dateTime={app.last_visited_at} className="dashboard-history-date">{visited}</time>
  </button>
}

function Welcome({ go }: { go: () => void }) {
  const now = new Date(), hour = now.getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  return <section className="dashboard-welcome" aria-labelledby="welcome-heading">
    <div className="dashboard-welcome-copy">
      <p>{new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(now)}</p>
      <h1 id="welcome-heading">{greeting}!</h1>
      <button type="button" className="dashboard-banner-action" onClick={go}><Icon name="grid" /> View all apps</button>
    </div>
    <img src="/branding/vsph-dashboard-banner.webp" className="dashboard-banner-art" alt="" width="800" height="286" />
  </section>
}

function Profile({ session }: { session: AuthenticatedSession }) {
  const role = { superadmin: 'Super admin', admin: 'Admin', user: 'User' }[session.user.role]
  return <section className="dashboard-page" aria-labelledby="profile-heading"><h1 id="profile-heading">Profile</h1><div className="dashboard-profile"><AccountAvatar userId={session.user.id} /><dl><dt>Email</dt><dd>{session.user.email}</dd><dt>Role</dt><dd>{role}</dd></dl></div></section>
}

export default function Dashboard({ session, route, onNavigate, refreshSession, sessionNotice }: {
  session: AuthenticatedSession; route: DashboardRoute; onNavigate: (route: DashboardRoute) => void;
  refreshSession: (message?: string) => void; sessionNotice: string | null
}) {
  const [catalog, setCatalog] = useState<Catalog>({ kind: 'loading' })
  const [revision, setRevision] = useState(0)
  const [notice, setNotice] = useState<string | null>(sessionNotice)
  const [busy, setBusy] = useState<string | null>(null)
  const action = useRef<string | null>(null)
  const [query, setQuery] = useState('')
  const narrow = useNarrow(), [collapsed, setCollapsed] = useState(false), [mobileOpen, setMobileOpen] = useState(false)
  const isCollapsed = narrow ? false : collapsed
  const sideVisible = !narrow || mobileOpen
  const toggle = useRef<HTMLButtonElement>(null)
  const content = useRef<HTMLElement>(null)
  const previousRoute = useRef(route)

  const reload = useCallback(() => { setCatalog({ kind: 'loading' }); setRevision(value => value + 1) }, [])
  useEffect(() => {
    const controller = new AbortController()
    void (async () => {
      const apps = await getApps(controller.signal)
      let history: HistoryState
      try {
        const data = await getFrequentApps(controller.signal)
        // History cannot add an application not in the current authorized catalog.
        const names = new Map(apps.map(app => [app.key, app.name]))
        history = { kind: 'ready', apps: data.filter(app => names.has(app.key)).map(app => ({ ...app, name: names.get(app.key)! })) }
      } catch (error) {
        if (isExpired(error) || controller.signal.aborted) throw error
        history = { kind: 'error' }
      }
      const current = await getSession(controller.signal)
      if (controller.signal.aborted) return
      if (!samePrincipal(session, current)) { refreshSession(); return }
      setCatalog({ kind: 'ready', apps, history })
    })().catch(error => {
      if (controller.signal.aborted) return
      setCatalog({ kind: 'error' })
      if (isExpired(error)) refreshSession()
    })
    return () => controller.abort()
  }, [revision, refreshSession, session])
  useEffect(() => {
    function onVisibility() { if (document.visibilityState === 'visible' && !action.current) refreshSession() }
    function onPageShow(event: PageTransitionEvent) { if (event.persisted && !action.current) refreshSession() }
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pageshow', onPageShow)
    return () => { document.removeEventListener('visibilitychange', onVisibility); window.removeEventListener('pageshow', onPageShow) }
  }, [refreshSession])
  useEffect(() => {
    if (previousRoute.current !== route) { content.current?.focus({ preventScroll: true }); window.scrollTo({ top: 0, behavior: 'instant' }); previousRoute.current = route }
  }, [route])
  useEffect(() => {
    if (!narrow) setMobileOpen(false)
  }, [narrow])
  useEffect(() => {
    if (!narrow || !mobileOpen) return
    function key(event: globalThis.KeyboardEvent) { if (event.key === 'Escape') { setMobileOpen(false); toggle.current?.focus() } }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }, [narrow, mobileOpen])

  function go(next: DashboardRoute, retainQuery = false) {
    if (!retainQuery) setQuery('')
    setMobileOpen(false)
    onNavigate(next)
  }
  async function launch(key: string) {
    if (action.current || catalog.kind !== 'ready' || !catalog.apps.some(app => app.key === key)) return
    action.current = key; setBusy(key); setNotice(null)
    try {
      const current = await getSession()
      if (!samePrincipal(session, current)) { refreshSession(); return }
      window.location.assign(await launchApp(key, current.csrf_token))
    } catch (error) {
      if (isExpired(error) || (error instanceof PortalApiError && error.status === 403)) refreshSession()
      else { setNotice(error instanceof PortalApiError && error.status === 404 ? 'This app is no longer available to your account.' : 'Couldn’t open the app. Try again.'); reload() }
    } finally { action.current = null; setBusy(null) }
  }
  async function logout() {
    if (action.current) return
    action.current = 'logout'; setBusy('logout'); setNotice(null); setCatalog({ kind: 'loading' }); setQuery('')
    try { await signOut(session.csrf_token); refreshSession() }
    catch (error) {
      if (isExpired(error)) refreshSession()
      else if (error instanceof PortalApiError && error.status === 403) refreshSession('Couldn’t verify logout. Try again.')
      else { setNotice('Couldn’t log out. Try again.'); reload() }
    } finally { action.current = null; setBusy(null) }
  }

  const authorized = catalog.kind === 'ready' && busy !== 'logout' ? catalog.apps : []
  const matches = authorized.filter(app => `${app.name} ${app.key} ${descriptions[app.key] ?? ''}`.toLowerCase().includes(query.trim().toLowerCase()))
  const history = catalog.kind === 'ready' && busy !== 'logout' ? catalog.history : null
  const recent = history?.kind === 'ready' ? [...history.apps].sort((a,b) => Date.parse(b.last_visited_at) - Date.parse(a.last_visited_at) || a.key.localeCompare(b.key)) : []
  const isBusy = busy !== null
  function historyBody(items: FrequentApp[]) {
    if (catalog.kind === 'error') return <div className="dashboard-empty" role="alert">Couldn’t load your activity. <button className="text-action" type="button" onClick={reload}>Try again</button></div>
    if (!history || catalog.kind !== 'ready') return <p className="dashboard-empty" role="status">Loading your activity…</p>
    if (history.kind === 'error') return <div className="dashboard-empty" role="alert">Couldn’t load your activity. <button className="text-action" type="button" onClick={reload}>Try again</button></div>
    if (!items.length) return <p className="dashboard-empty">Apps you open through this portal will appear here.</p>
    return <div className="dashboard-history-grid">{items.map(app => <HistoryCard key={app.key} app={app} busy={isBusy} launch={key => void launch(key)} />)}</div>
  }
  function appBody(items: PortalApp[], searched = false) {
    if (catalog.kind === 'loading') return <p className="dashboard-empty" role="status">Loading your apps…</p>
    if (catalog.kind === 'error') return <div className="dashboard-empty" role="alert">Couldn’t load your apps. <button className="text-action" type="button" onClick={reload}>Try again</button></div>
    if (!items.length) return <p className="dashboard-empty">{searched ? 'No matching apps.' : 'No applications assigned. Contact your organization’s administrator.'}</p>
    return <div className="dashboard-app-grid">{items.map(app => <AppCard key={app.key} app={app} busy={isBusy} active={busy === app.key} launch={key => void launch(key)} />)}</div>
  }

  return <div className="dashboard-shell" data-collapsed={isCollapsed}>
    <header className="dashboard-header">
      <div className="dashboard-brand-band">
        <button ref={toggle} className="dashboard-icon-button dashboard-sidebar-toggle" type="button" aria-label={sideVisible && !isCollapsed ? 'Collapse navigation' : 'Expand navigation'} aria-expanded={sideVisible && !isCollapsed} aria-controls="dashboard-sidebar"
          onClick={() => narrow ? setMobileOpen(value => !value) : setCollapsed(value => !value)}><Icon name="panel" /></button>
        <a className="dashboard-brand" href="/dashboard" tabIndex={isCollapsed ? -1 : undefined} aria-hidden={isCollapsed || undefined} onClick={event => localNavigation(event, () => go('/dashboard'))}><img src="/branding/vsph-logo.svg" alt="VSPH" width="124" height="48" /><span>{routeTitle(route)}</span></a>
      </div>
      <AppSearch query={query} setQuery={setQuery} matches={matches} catalogReady={catalog.kind === 'ready'} busy={isBusy} showAll={() => go('/apps', true)} launch={key => void launch(key)} />
      <AccountMenu userId={session.user.id} disabled={isBusy} profile={() => go('/profile')} logout={() => void logout()} />
    </header>
    <aside className="dashboard-sidebar" id="dashboard-sidebar" aria-label="Portal navigation" hidden={!sideVisible}>
      <nav className="dashboard-nav-scroll" aria-label="Main navigation">
        <ul className="dashboard-nav-group">{navigation.map(item => <li key={item.route}><a href={item.route} className="dashboard-nav-row" aria-current={route === item.route ? 'page' : undefined} aria-label={item.name} title={isCollapsed ? item.name : undefined} onClick={event => localNavigation(event, () => go(item.route))}><Icon name={item.icon} /><span className="dashboard-nav-label">{item.name}</span></a></li>)}</ul>
        {authorized.length > 0 && <div className="dashboard-nav-appgroup"><p className="dashboard-nav-heading">Applications</p><ul className="dashboard-nav-group">{authorized.map(app => <li key={app.key}>
          <button type="button" className="dashboard-nav-row dashboard-nav-app" disabled={isBusy} aria-label={`Open ${app.name}`} title={isCollapsed ? app.name : undefined} onClick={() => void launch(app.key)}><AppMark app={app} /><span className="dashboard-nav-label">{app.name}</span><Icon name="chevron" className="dashboard-nav-trailing" /></button>
        </li>)}</ul></div>}
      </nav>
    </aside>
    <main className="dashboard-content" ref={content} tabIndex={-1}>
      {notice && <p className="dashboard-notice" role="alert">{notice}</p>}
      {busy === 'logout' && <p role="status">Logging out…</p>}
      {busy !== 'logout' && (route === '/dashboard' ? <>
        <Welcome go={() => go('/apps')} />
        <section className="dashboard-section" aria-label="Your apps"><SectionHeader title="Your apps"><a className="dashboard-show-all" href="/apps" onClick={event => localNavigation(event, () => go('/apps'))}>Show all <span className="dashboard-show-all-icon"><Icon name="chevron" /></span></a></SectionHeader>{appBody(authorized)}</section>
        <section className="dashboard-section" aria-label="Frequently visited"><SectionHeader title="Frequently visited" />{historyBody(history?.kind === 'ready' ? history.apps : [])}</section>
      </> : route === '/apps' ? <section className="dashboard-page" aria-labelledby="all-apps-heading"><h1 id="all-apps-heading">All apps</h1><p className="dashboard-page-description">{query.trim() ? `Results for “${query.trim()}”` : 'Applications you can access.'}</p>{appBody(matches, Boolean(query.trim()))}</section> : route === '/recent' ? <section className="dashboard-page" aria-labelledby="recent-heading"><h1 id="recent-heading">Recent</h1><p className="dashboard-page-description">Apps you have opened through this portal, most recent first.</p>{historyBody(recent)}</section> : <Profile session={session} />)}
    </main>
  </div>
}
