import { Component, lazy, Suspense, type ReactNode } from 'react'
import { UserIcon } from '@phosphor-icons/react/User'

// Keep the substantial avatar definition off the public login bundle.
const GeneratedAccountAvatar = lazy(() => import('./AccountAvatar'))
function AvatarFallback() {
  return <span className="account-avatar account-avatar-loading" aria-hidden="true"><UserIcon size={24} weight="regular" color="currentColor" aria-hidden="true" focusable="false" data-icon-weight="regular" /></span>
}
class AvatarBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? <AvatarFallback /> : this.props.children }
}
export default function AccountAvatar({ userId }: { userId: number }) {
  return <AvatarBoundary key={userId}><Suspense fallback={<AvatarFallback />}><GeneratedAccountAvatar userId={userId} /></Suspense></AvatarBoundary>
}
