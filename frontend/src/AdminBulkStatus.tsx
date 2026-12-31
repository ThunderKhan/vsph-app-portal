import { useEffect,useId,useRef,useState,type KeyboardEvent } from 'react'
import { CheckCircleIcon } from '@phosphor-icons/react/CheckCircle'
import { ProhibitIcon } from '@phosphor-icons/react/Prohibit'
import { CaretDownIcon } from '@phosphor-icons/react/CaretDown'
import { isRegistryKey } from './portal-api'
import type { BulkStatusAction,ManagementSnapshot } from './admin-api'
import type { AdminRoute } from './portal-routes'

export const MAX_BULK_STATUS=100
type BulkRecord={key:string;label:string;active:boolean;valid:boolean;configured:boolean}
export type BulkSelection={target:BulkStatusAction['target'];records:BulkRecord[];currentId:number}
export function buildBulkSelection(route:AdminRoute,data:ManagementSnapshot|null,visible:string[],selected:Set<string>,currentId:number):BulkSelection|null{
  if(!data||!selected.size)return null
  const keys=new Set(visible.filter(key=>selected.has(key)))
  if(route==='/admin')return {target:'organizations',currentId,records:data.organizations.filter(o=>keys.has(String(o.id))).map(o=>({key:String(o.id),label:o.name+' · '+o.key,active:o.enabled,valid:true,configured:true}))}
  if(route==='/admin/applications')return {target:'apps',currentId,records:data.apps.filter(a=>keys.has(a.key)).map(a=>({key:a.key,label:a.name+' · '+a.key,active:a.enabled,valid:isRegistryKey(a.key),configured:a.launch_path!==null}))}
  if(route==='/admin/users')return {target:'users',currentId,records:data.users.filter(u=>keys.has(String(u.id))).map(u=>({key:String(u.id),label:u.display_name?u.display_name+' · '+u.email:u.email,active:u.active,valid:true,configured:true}))}
  return null
}
function noun(selection:BulkSelection,count=selection.records.length){const one=selection.target==='apps'?'application':selection.target==='organizations'?'organization':'user';return count===1?one:one+'s'}
export function bulkDisabledReason(selection:BulkSelection,enabled:boolean):string|null{
  if(!selection.records.length)return 'Select records first.'
  if(selection.records.length>MAX_BULK_STATUS)return 'Select up to 100 records for a bulk status change.'
  if(selection.records.some(r=>!r.valid))return 'Some selected records have an unconfigured legacy key.'
  if(enabled&&selection.target==='apps'&&selection.records.some(r=>!r.configured))return 'Configure the entry path for every selected application before enabling.'
  if(!enabled&&selection.target==='users'&&selection.records.some(r=>r.key===String(selection.currentId)))return 'Your current account cannot be disabled. Deselect it to continue.'
  return null
}
export type BulkConfirmation = {title:string;description:string;button:string;action:BulkStatusAction;records:string[];danger:boolean}
export function bulkConfirmation(selection:BulkSelection,enabled:boolean):BulkConfirmation|null{
  if(bulkDisabledReason(selection,enabled))return null
  const {target,records}=selection,verb=enabled?'Enable':'Disable'
  const action:BulkStatusAction=target==='apps'?{kind:'bulkStatus',target,keys:records.map(r=>r.key),enabled}:target==='organizations'?{kind:'bulkStatus',target,ids:records.map(r=>Number(r.key)),enabled}:{kind:'bulkStatus',target,ids:records.map(r=>Number(r.key)),active:enabled}
  const kind=noun(selection)
  const impact=target==='users'?(enabled?'Enabled accounts can sign in with their existing credentials. Accounts with a pending password change must still complete it.':'Changed accounts are signed out and cannot access the portal. Their existing grants are retained.'):target==='organizations'?(enabled?'Retained organization-scoped grants become eligible when the user, app and organization are active.':'Organization-scoped access becomes inactive until reenabled. Memberships, grants and direct or other organization access remain.'):(enabled?'Configured entry paths become launchable for eligible accounts. This does not deploy a product.':'Selected apps disappear from portal launcher lists. Existing grants remain and downstream products are not disabled.')
  return {title:`${verb} ${records.length} ${kind}?`,description:impact+' Records already at the requested status stay unchanged.',button:verb+' selected',action,records:records.map(r=>r.label),danger:!enabled}
}
export function bulkResultMessage(action:BulkStatusAction,changed:number,unchanged:number):string{
  const name=action.target==='apps'?'application':action.target==='organizations'?'organization':'user'
  const word=action.target==='users'?(action.active?'enabled':'disabled'):(action.enabled?'enabled':'disabled')
  const label=(count:number)=>count===1?name:name+'s'
  return changed===0?(unchanged===1?`The selected ${name} is already ${word}.`:`All ${unchanged} selected ${label(unchanged)} are already ${word}.`):`${changed} ${label(changed)} ${word}.${unchanged?` ${unchanged} already ${word}.`:''}`
}

export default function AdminBulkStatus({selection,busy,onChoose}:{selection:BulkSelection;busy:boolean;onChoose:(enabled:boolean)=>void}){
  const [open,setOpen]=useState(false),root=useRef<HTMLDivElement>(null),trigger=useRef<HTMLButtonElement>(null),menu=useRef<HTMLDivElement>(null),id=useId(),scopeId=useId(),reasonId=useId()
  const enableReason=bulkDisabledReason(selection,true),disableReason=bulkDisabledReason(selection,false)
  const disabled=busy||Boolean(enableReason&&disableReason)
  const scope=JSON.stringify(selection.records.map(r=>r.key))
  function close(restore=true){setOpen(false);if(restore)trigger.current?.focus({preventScroll:true})}
  useEffect(()=>{setOpen(false)},[scope,disabled])
  useEffect(()=>{
    if(!open)return
    const first=menu.current?.querySelector<HTMLButtonElement>('[role=menuitem]:not(:disabled)');first?.focus({preventScroll:true})
    function outside(event:PointerEvent){if(event.target instanceof Node&&!root.current?.contains(event.target))setOpen(false)}
    document.addEventListener('pointerdown',outside);return()=>document.removeEventListener('pointerdown',outside)
  },[open])
  function keyboard(event:KeyboardEvent<HTMLDivElement>){
    if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close();return}
    if(event.key==='Tab'){close();return}
    if(!['ArrowDown','ArrowUp','Home','End'].includes(event.key))return
    const items=Array.from(menu.current?.querySelectorAll<HTMLButtonElement>('[role=menuitem]:not(:disabled)')??[])
    if(!items.length)return
    const index=items.indexOf(document.activeElement as HTMLButtonElement)
    event.preventDefault()
    items[event.key==='Home'?0:event.key==='End'?items.length-1:event.key==='ArrowDown'?(index+1)%items.length:(index+items.length-1)%items.length]?.focus()
  }
  return <div className="admin-bulk-toolbar" aria-label="Selected records">
    <div><strong id={scopeId}>{selection.records.length} selected</strong>{disabled&&!busy&&<p id={reasonId} className="admin-help">{enableReason===disableReason?enableReason:'No status changes are available for this selection.'}</p>}</div>
    <div className="admin-bulk-menu" ref={root} onBlurCapture={event=>{if(open&&event.relatedTarget instanceof Node&&!root.current?.contains(event.relatedTarget))close(false)}}>
      <button type="button" ref={trigger} className="admin-secondary" aria-haspopup="menu" aria-describedby={disabled&&!busy?scopeId+" "+reasonId:scopeId} aria-expanded={open} aria-controls={open?id:undefined} disabled={disabled} onClick={()=>open?close():setOpen(true)} onKeyDown={event=>{if(!disabled&&!open&&(event.key==='ArrowDown'||event.key==='ArrowUp')){event.preventDefault();setOpen(true)}}}>Bulk actions<CaretDownIcon size={16} aria-hidden="true"/></button>
      {open&&!disabled&&<div className="audit-export-popover admin-bulk-popover" role="menu" aria-label="Bulk status actions" id={id} ref={menu} onKeyDown={keyboard}>
        <p>{selection.records.length} selected {noun(selection)}</p>
        <button type="button" role="menuitem" tabIndex={-1} disabled={Boolean(enableReason)} aria-describedby={enableReason?id+"-enable-reason":undefined} onClick={()=>{close();onChoose(true)}}><CheckCircleIcon size={18} aria-hidden="true"/>Enable selected</button>
        {enableReason&&<p id={id+"-enable-reason"} className="admin-bulk-reason">{enableReason}</p>}
        <button type="button" role="menuitem" tabIndex={-1} disabled={Boolean(disableReason)} aria-describedby={disableReason?id+"-disable-reason":undefined} onClick={()=>{close();onChoose(false)}}><ProhibitIcon size={18} aria-hidden="true"/>Disable selected</button>
        {disableReason&&<p id={id+"-disable-reason"} className="admin-bulk-reason">{disableReason}</p>}
      </div>}
    </div>
  </div>
}
