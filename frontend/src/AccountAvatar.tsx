import { useId } from 'react'

// Boring Avatars beam (MIT), adapted for VSPH. Source: boringdesigners/boring-avatars
// d0ff2582a8921b643a89de4a4912be28938a828b, src/lib/components/avatar-beam.tsx
// and src/lib/utilities.ts. License: public/licenses/boring-avatars.txt.
// Local deterministic seed is only the authenticated portal user ID.
const SIZE = 36
const colors = ['#00255A', '#0069C8', '#50C0E8', '#EDF4FB', '#F1F2F2']
function hashCode(name: string) {
  let hash = 0
  for (let i = 0; i < name.length; i++) hash = ((hash << 5) - hash + name.charCodeAt(i)) | 0
  return Math.abs(hash)
}
const digit = (number: number, n: number) => Math.floor((number / 10 ** n) % 10)
const even = (number: number, n: number) => digit(number, n) % 2 === 0
const unit = (number: number, range: number, index?: number) => (index && even(number, index) ? -1 : 1) * (number % range)
const color = (number: number) => colors[number % colors.length]
function contrast(hex: string) {
  const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16)
  return (r * 299 + g * 587 + b * 114) / 1000 >= 128 ? '#000000' : '#FFFFFF'
}

export default function AccountAvatar({ userId }: { userId: number }) {
  const number = hashCode(`vsph-portal-user:${userId}`)
  const mask = useId()
  const wrapper = color(number)
  const x = unit(number, 10, 1), y = unit(number, 10, 2)
  const tx = x < 5 ? x + SIZE / 9 : x, ty = y < 5 ? y + SIZE / 9 : y
  const fx = tx > SIZE / 6 ? tx / 2 : unit(number, 8, 1)
  const fy = ty > SIZE / 6 ? ty / 2 : unit(number, 7, 2)
  const face = contrast(wrapper), mouth = 19 + unit(number, 3), spread = unit(number, 5)
  return <svg className="account-avatar" viewBox="0 0 36 36" aria-hidden="true" focusable="false" fill="none">
    <mask id={mask} maskUnits="userSpaceOnUse" width={SIZE} height={SIZE} x="0" y="0"><rect width={SIZE} height={SIZE} rx={SIZE * 2} fill="#fff" /></mask>
    <g mask={`url(#${mask})`}>
      <rect width={SIZE} height={SIZE} fill={color(number + 13)} />
      <rect width={SIZE} height={SIZE} fill={wrapper} rx={even(number, 1) ? SIZE : SIZE / 6}
        transform={`translate(${tx} ${ty}) rotate(${unit(number, 360)} 18 18) scale(${1 + unit(number, SIZE / 12) / 10})`} />
      <g transform={`translate(${fx} ${fy}) rotate(${unit(number, 10, 3)} 18 18)`}>
        {even(number, 2) ? <path d={`M15 ${mouth}c2 1 4 1 6 0`} stroke={face} strokeLinecap="round" /> : <path d={`M13,${mouth} a1,0.75 0 0,0 10,0`} fill={face} />}
        <rect x={14 - spread} y="14" width="1.5" height="2" rx="1" fill={face} />
        <rect x={20 + spread} y="14" width="1.5" height="2" rx="1" fill={face} />
      </g>
    </g>
  </svg>
}
