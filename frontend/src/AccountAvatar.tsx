import { useMemo } from 'react'
import { Avatar, Style } from '@dicebear/core'
import notionists from '@dicebear/styles/notionists.json'

// Exact official Notionists style (Zoish, CC0 1.0), local DiceBear 11.2.1
// renderer (MIT). Sources/notices: public/licenses/dicebear-notionists.txt.
// Immutable definition, only the authenticated numeric account ID is a seed.
const style = new Style(notionists)

export default function AccountAvatar({ userId }: { userId: number }) {
  const src = useMemo(() => new Avatar(style, {
    seed: `vsph-portal-user:${userId}`,
    size: 144,
    borderRadius: 50,
    backgroundColor: ['#E5F0FA'],
  }).toDataUri(), [userId])
  return <img className="account-avatar" src={src} width="36" height="36" alt="" aria-hidden="true" decoding="async" />
}
