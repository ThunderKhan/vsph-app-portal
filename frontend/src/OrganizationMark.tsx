import { portalAsset } from "./portal-routes"
import type { Organization } from './admin-api'

// Four original, purely decorative geometric marks, not company logos.
// Stable organization IDs select a variant; renaming never changes the mark.
export default function OrganizationMark({ organization }: { organization: Pick<Organization, 'id' | 'brand_mark'> }) {
  if(organization.brand_mark==='vsph')return <img className="admin-organization-mark" src={portalAsset("/branding/vsph-mark.svg")} width="32" height="32" alt="" aria-hidden="true" data-brand-mark="vsph"/>
  const variant = (organization.id - 1) % 4
  return (
    <svg className="admin-organization-mark" viewBox="0 0 32 32" width="32" height="32"
      aria-hidden="true" focusable="false" data-mark-variant={variant}>
      <rect width="32" height="32" rx="7" fill={variant === 1 ? 'var(--vsph-navy)' : 'var(--dashboard-banner)'} />
      {variant === 0 && <>
        <path d="M16 5 27 16 16 27 5 16Z" fill="var(--vsph-core-blue)" />
        <path d="M16 12 20 16 16 20 12 16Z" fill="var(--vsph-white)" />
      </>}
      {variant === 1 && <>
        <circle cx="16" cy="16" r="9.5" fill="none" stroke="var(--vsph-white)" strokeWidth="3" />
        <path d="M16 6.5a9.5 9.5 0 0 1 9.5 9.5H16Z" fill="var(--vsph-light-blue)" />
      </>}
      {variant === 2 && <>
        <path d="M7 7h8v8H7zM17 17h8v8h-8z" fill="var(--vsph-core-blue)" />
        <path d="M17 7h8v8h-8zM7 17h8v8H7z" fill="var(--vsph-navy)" />
      </>}
      {variant === 3 && <>
        <path d="m16 5 11 6.5v9L16 27 5 20.5v-9Z" fill="var(--vsph-navy)" />
        <path d="M5 11.5 16 18l11-6.5L16 5Z" fill="var(--vsph-core-blue)" />
        <path d="M16 18v9l11-6.5v-9Z" fill="var(--vsph-light-blue)" />
      </>}
    </svg>
  )
}
