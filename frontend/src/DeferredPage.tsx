import { Component, Suspense, type ReactNode } from 'react'

/** Keep the sidebar usable if a route chunk is slow or a cached build has expired. */
export default class DeferredPage extends Component<{label: string; children: ReactNode}, {failed: boolean}> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }

  render() {
    const {label, children} = this.props
    if (this.state.failed) return <div className="dashboard-page" role="alert">
      <p>Couldn’t load {label}.</p>
      <button type="button" className="text-action" onClick={() => window.location.reload()}>Reload page</button>
    </div>
    return <Suspense fallback={<p role="status">Loading {label}…</p>}>{children}</Suspense>
  }
}
