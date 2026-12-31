import { useLayoutEffect, useRef } from 'react'

// User-supplied BounceCheckbox's fill, check path and spring-like box motion.
// The native input owns the checked state; the mixed mark is for select-all only.
export default function BounceCheckbox({ id, label, checked, onChange, disabled, iconOnly=false, indeterminate=false }: {
  id: string; label: string; checked: boolean; onChange: (checked: boolean) => void; disabled: boolean;
  iconOnly?:boolean; indeterminate?:boolean
}) {
  const input=useRef<HTMLInputElement>(null)
  useLayoutEffect(()=>{if(input.current)input.current.indeterminate=indeterminate},[indeterminate])
  return <label className={iconOnly?"remember-option admin-select-checkbox":"remember-option"} htmlFor={id}>
    <input ref={input} id={id} type="checkbox" checked={checked} disabled={disabled} onChange={event=>onChange(event.currentTarget.checked)} />
    <span className="bounce-checkbox__frame" aria-hidden="true">
      <span className="bounce-checkbox__box">
        <span className="bounce-checkbox__fill" />
        <svg viewBox="0 0 24 24" className="bounce-checkbox__tick" focusable="false">
          <path d={indeterminate?"M5 12H19":"M5 14L8.5 17.5L19 6.5"} pathLength={1} strokeDasharray={1} />
        </svg>
      </span>
    </span>
    <span className={iconOnly?"admin-sr-only":undefined}>{label}</span>
  </label>
}
