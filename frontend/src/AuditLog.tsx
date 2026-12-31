import { useEffect,useId,useLayoutEffect,useRef,useState,type KeyboardEvent } from 'react'
import { FunnelSimpleIcon } from '@phosphor-icons/react/FunnelSimple'
import { MagnifyingGlassIcon } from '@phosphor-icons/react/MagnifyingGlass'
import { CaretLeftIcon } from '@phosphor-icons/react/CaretLeft'
import { CaretRightIcon } from '@phosphor-icons/react/CaretRight'
import { CaretDownIcon } from '@phosphor-icons/react/CaretDown'
import { XIcon } from '@phosphor-icons/react/X'
import { CheckIcon } from '@phosphor-icons/react/Check'
import { DownloadSimpleIcon } from '@phosphor-icons/react/DownloadSimple'
import { ClipboardTextIcon } from '@phosphor-icons/react/ClipboardText'
import { FileTextIcon } from '@phosphor-icons/react/FileText'
import { FileCodeIcon } from '@phosphor-icons/react/FileCode'
import { FileCsvIcon } from '@phosphor-icons/react/FileCsv'
import { PrinterIcon } from '@phosphor-icons/react/Printer'
import { getSession,PortalActorMismatchError,PortalApiError,type AuthenticatedSession,type PortalSession } from './portal-api'
import { auditActions,auditTargets,auditReasonLabel,getAudit,type AuditActor,type AuditEvent,type AuditFilters,type AuditPage } from './audit-api'
import { auditActorName,auditChangeText,auditDetails,auditResponse,auditText,downloadAudit,type AuditExport,type AuditExportFormat } from './audit-export'

const PAGE_SIZE=25,EXPORT_PAGE_SIZE=100,MAX_EXPORT_RECORDS=50000
const timeFormat=new Intl.DateTimeFormat(undefined,{dateStyle:'medium',timeStyle:'medium'})
const filterFieldLabels:Record<keyof AuditFilters,string>={action:'Action',target_type:'Target type',actor_id:'Actor',status_kind:'Response type',status_code:'Response code',outcome:'Outcome'}
type FilterKey=keyof AuditFilters
type FilterOption={value:string;label:string}
type Nav={asOf:number|undefined;stack:(number|undefined)[]}
const firstPage=():Nav=>({asOf:undefined,stack:[undefined]})
const hasFilters=(filters:AuditFilters)=>Object.keys(filters).length>0
function sameLease(first:AuthenticatedSession,second:PortalSession):second is AuthenticatedSession {
  return second.authenticated&&second.user.id===first.user.id&&second.user.role==='superadmin'&&!second.user.must_change_password&&second.csrf_token===first.csrf_token
}
class AuditLeaseChanged extends Error{}
class AuditExportLimit extends Error{}
class AuditClipboardError extends Error{}
async function verifyLease(session:AuthenticatedSession,signal:AbortSignal){
  if(!sameLease(session,await getSession(signal)))throw new AuditLeaseChanged()
}
function normal(s:string){return s.normalize('NFC').toLocaleLowerCase().trim()}
function FilterIcon(){return <FunnelSimpleIcon size={16} aria-hidden="true"/>}
function auditFilterOptions(key:FilterKey,actors:AuditActor[],filters:AuditFilters):FilterOption[]{
  switch(key){
    case 'action':return Object.entries(auditActions).map(([value,label])=>({value,label}))
    case 'target_type':return Object.entries(auditTargets).map(([value,label])=>({value,label}))
    case 'actor_id':return actors.filter(a=>a.kind==='user'&&a.id!==null).map(a=>({value:String(a.id),label:`${auditActorName(a)}${a.email&&a.email!==auditActorName(a)?' ('+a.email+')':''} · #${a.id}`}))
    case 'status_kind':return [{value:'http',label:'HTTP response'},{value:'exit',label:'Exit code'}]
    case 'status_code':return [0,200,201,204,400,404,409,503].filter(code=>filters.status_kind==='http'?code>=200:filters.status_kind==='exit'?code===0:true).map(code=>({value:String(code),label:filters.status_kind?String(code):code===0?'Exit 0':`HTTP ${code}`}))
    case 'outcome':return [{value:'success',label:'Success'},{value:'failure',label:'Failure'}]
  }
}
function valueLabel(key:FilterKey,value:string|number,actors:AuditActor[],filters:AuditFilters){
  return auditFilterOptions(key,actors,filters).find(option=>option.value===String(value))?.label??(key==='actor_id'?`Account #${value}`:String(value))
}
function setFilter(filters:AuditFilters,key:FilterKey,value:string):AuditFilters{
  let next:AuditFilters
  if(key==='actor_id'||key==='status_code')next={...filters,[key]:Number(value)}
  else next={...filters,[key]:value}
  if(key==='status_kind'&&next.status_code!==undefined&&((next.status_kind==='http'&&next.status_code<200)||(next.status_kind==='exit'&&next.status_code!==0))){
    const {status_code:_,...rest}=next;next=rest
  }
  return next
}
type FilterDialog={kind:'fields'}|{kind:'value';key:FilterKey;selected:string;editing:boolean}
function AuditFiltersBar({filters,actors,onChange,count,errored}: {filters:AuditFilters;actors:AuditActor[];onChange:(next:AuditFilters)=>void;count:number|null;errored:boolean}) {
  const [dialog,setDialog]=useState<FilterDialog|null>(null),[find,setFind]=useState('')
  const root=useRef<HTMLDivElement>(null),panel=useRef<HTMLDivElement>(null),mainButton=useRef<HTMLButtonElement>(null),trigger=useRef<HTMLElement|null>(null)
  const id=useId()
  function close(restore=true){setDialog(null);setFind('');if(restore)requestAnimationFrame(()=>{(trigger.current?.isConnected?trigger.current:mainButton.current)?.focus({preventScroll:true})})}
  useEffect(()=>{
    if(!dialog)return
    function outside(event:PointerEvent){if(event.target instanceof Node&&!root.current?.contains(event.target)){setDialog(null);setFind('')}}
    document.addEventListener('pointerdown',outside);return ()=>document.removeEventListener('pointerdown',outside)
  },[Boolean(dialog)])
  useEffect(()=>{if(dialog)panel.current?.querySelector<HTMLInputElement>('input[data-filter-search]')?.focus({preventScroll:true})},[dialog?.kind,dialog?.kind==='value'?dialog.key:null])
  function begin(button:HTMLElement){
    if(dialog?.kind==='fields'){close();return}
    trigger.current=button;setFind('');setDialog({kind:'fields'})
  }
  function edit(key:FilterKey,button:HTMLElement){
    trigger.current=button;setFind('');setDialog({kind:'value',key,selected:String(filters[key]??''),editing:true})
  }
  function remove(key:FilterKey){
    const next={...filters};delete next[key];onChange(next);close(false);requestAnimationFrame(()=>mainButton.current?.focus())
  }
  function keyboard(event:KeyboardEvent<HTMLDivElement>){
    if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close();return}
    if(!['ArrowDown','ArrowUp','Home','End'].includes(event.key))return
    const target=event.target
    if(!(target instanceof HTMLElement)||(!target.matches('[data-filter-search]')&&!target.matches('[data-filter-option]')))return
    if(target.matches('input')&&(event.key==='Home'||event.key==='End'))return
    const buttons=Array.from(panel.current?.querySelectorAll<HTMLButtonElement>('[data-filter-option]:not([disabled])')??[])
    if(!buttons.length)return
    const active=buttons.indexOf(target as HTMLButtonElement)
    const index=event.key==='Home'?0:event.key==='End'?buttons.length-1:event.key==='ArrowDown'?(active+1+buttons.length)%buttons.length:active<0?buttons.length-1:(active-1+buttons.length)%buttons.length
    event.preventDefault();buttons[index]?.focus()
  }
  const fieldOptions=(Object.keys(filterFieldLabels) as FilterKey[]).filter(key=>normal(filterFieldLabels[key]).includes(normal(find)))
  const options=dialog?.kind==='value'?auditFilterOptions(dialog.key,actors,filters):[]
  const shownOptions=options.filter(option=>normal(option.label).includes(normal(find))||normal(option.value).includes(normal(find)))
  const typedActor=dialog?.kind==='value'&&dialog.key==='actor_id'&&/^[1-9][0-9]{0,9}$/.test(find.trim())&&Number(find.trim())<=2147483647&&!options.some(option=>option.value===find.trim())?find.trim():null
  return <div className="admin-filter-toolbar audit-filter-toolbar" ref={root} onBlurCapture={event=>{if(dialog&&event.relatedTarget instanceof Node&&!root.current?.contains(event.relatedTarget))close(false)}}>
    <div className="admin-toolbar-top"><button ref={mainButton} className="admin-filter-button" type="button" aria-haspopup="dialog" aria-expanded={Boolean(dialog)} aria-controls={dialog?id:undefined} onClick={event=>begin(event.currentTarget)}><FilterIcon/>Filter</button><span className="admin-filter-count" role="status">{errored?'Events unavailable':count===null?'Loading events…':`${count} ${count===1?'event':'events'} on this page`}</span></div>
    {hasFilters(filters)&&<div className="admin-filter-tokens" role="group" aria-label="Active audit filters">{(Object.keys(filterFieldLabels) as FilterKey[]).filter(key=>filters[key]!==undefined).map(key=><div className="admin-filter-token" key={key}>
      <button type="button" className="admin-token-field" aria-label={`Edit ${filterFieldLabels[key]} filter`} onClick={event=>edit(key,event.currentTarget)}><FilterIcon/>{filterFieldLabels[key]}</button>
      <span className="audit-token-operator">is</span>
      <button type="button" className="admin-token-value" title={valueLabel(key,filters[key]!,actors,filters)} aria-label={`Change ${filterFieldLabels[key]} value`} onClick={event=>edit(key,event.currentTarget)}>{valueLabel(key,filters[key]!,actors,filters)}</button>
      <button type="button" className="admin-token-remove" aria-label={`Remove ${filterFieldLabels[key]} filter`} onClick={()=>remove(key)}><XIcon size={14} aria-hidden="true"/></button>
    </div>)}<button type="button" className="admin-filter-clear" onClick={()=>{onChange({});close(false);requestAnimationFrame(()=>mainButton.current?.focus())}}>Clear all</button></div>}
    {dialog&&<div className="admin-filter-popover audit-filter-popover" role="dialog" aria-label={dialog.kind==='fields'?'Filter audit log':`Edit ${filterFieldLabels[dialog.key]}`} id={id} ref={panel} onKeyDown={keyboard}>
      {dialog.kind==='fields'?<>
        <div className="admin-filter-panel-head"><strong>Filter by</strong><button className="admin-filter-icon" type="button" aria-label="Close filter" onClick={()=>close()}><XIcon size={16} aria-hidden="true"/></button></div>
        <div className="admin-filter-find"><MagnifyingGlassIcon size={15} aria-hidden="true"/><input data-filter-search autoComplete="off" spellCheck={false} aria-label="Search audit filter fields" placeholder="Find a field…" value={find} onChange={event=>setFind(event.target.value)}/></div>
        <div className="admin-filter-options">{fieldOptions.length?fieldOptions.map(key=><button className="admin-filter-option" data-filter-option key={key} type="button" onClick={()=>{setFind('');setDialog({kind:'value',key,selected:String(filters[key]??''),editing:filters[key]!==undefined})}}><FilterIcon/><span>{filterFieldLabels[key]}</span>{filters[key]!==undefined&&<CheckIcon size={15} aria-hidden="true"/>}</button>):<p>No matching fields.</p>}</div>
      </>:<>
        <div className="admin-filter-panel-head"><button type="button" className="admin-filter-icon" aria-label="Back to filter fields" onClick={()=>{setFind('');setDialog({kind:'fields'})}}><CaretLeftIcon size={16} aria-hidden="true"/></button><strong>{filterFieldLabels[dialog.key]}</strong><button type="button" className="admin-filter-icon" aria-label="Close filter" onClick={()=>close()}><XIcon size={16} aria-hidden="true"/></button></div>
        <div className="admin-filter-find"><MagnifyingGlassIcon size={15} aria-hidden="true"/><input data-filter-search autoComplete="off" spellCheck={false} aria-label={`Search ${filterFieldLabels[dialog.key].toLowerCase()} values`} placeholder={dialog.key==='actor_id'?'Name, email or actor ID…':'Find a value…'} value={find} onChange={event=>setFind(event.target.value)}/></div>
        <div className="admin-filter-options">{shownOptions.map(option=><button className="admin-filter-option" data-filter-option key={option.value} type="button" aria-pressed={dialog.selected===option.value} onClick={()=>setDialog({...dialog,selected:option.value})}><span>{option.label}</span><span className="admin-filter-check" data-checked={dialog.selected===option.value}><CheckIcon size={14} aria-hidden="true"/></span></button>)}
          {typedActor&&<button type="button" data-filter-option className="admin-filter-option" aria-pressed={dialog.selected===typedActor} onClick={()=>setDialog({...dialog,selected:typedActor})}><span>Account #{typedActor}</span><span className="admin-filter-check" data-checked={dialog.selected===typedActor}><CheckIcon size={14} aria-hidden="true"/></span></button>}
          {!shownOptions.length&&!typedActor&&<p>No matching values.</p>}
        </div>{dialog.key==='actor_id'&&<p className="admin-help admin-filter-date-note">Search loaded actors by name or email, or enter any account ID.</p>}
        <div className="admin-filter-panel-foot"><span>Exact match</span><button type="button" className="admin-primary" disabled={!dialog.selected} onClick={()=>{if(dialog.selected){onChange(setFilter(filters,dialog.key,dialog.selected));close()}}}>Apply</button></div>
      </>}
    </div>}
  </div>
}

const formats:{format:AuditExportFormat;label:string;icon:typeof ClipboardTextIcon}[]=[
  {format:'copy',label:'Copy all',icon:ClipboardTextIcon},
  {format:'txt',label:'Download TXT',icon:FileTextIcon},
  {format:'json',label:'Download JSON',icon:FileCodeIcon},
  {format:'csv',label:'Download CSV',icon:FileCsvIcon},
  {format:'print',label:'Print / Save as PDF',icon:PrinterIcon}
]
// Native keyboard/focus pattern inspired by Headless UI/WAI-ARIA menus; no dependency.
function ExportMenu({disabled,busy,choose}:{disabled:boolean;busy:boolean;choose:(format:AuditExportFormat)=>void}){
  const [open,setOpen]=useState(false),root=useRef<HTMLDivElement>(null),trigger=useRef<HTMLButtonElement>(null),menu=useRef<HTMLDivElement>(null),menuId=useId()
  function close(restore=true){setOpen(false);if(restore)trigger.current?.focus({preventScroll:true})}
  useEffect(()=>{if(open)menu.current?.querySelector<HTMLButtonElement>('[role=menuitem]')?.focus({preventScroll:true})},[open])
  useEffect(()=>{
    if(!open)return
    function outside(event:PointerEvent){if(event.target instanceof Node&&!root.current?.contains(event.target))setOpen(false)}
    document.addEventListener('pointerdown',outside);return ()=>document.removeEventListener('pointerdown',outside)
  },[open])
  useEffect(()=>{if(disabled||busy)setOpen(false)},[disabled,busy])
  function keyboard(event:KeyboardEvent<HTMLDivElement>){
    if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close();return}
    if(event.key==='Tab'){close();return}
    if(!['ArrowDown','ArrowUp','Home','End'].includes(event.key))return
    const items=Array.from(menu.current?.querySelectorAll<HTMLButtonElement>('[role=menuitem]')??[])
    if(!items.length)return
    const index=items.indexOf(document.activeElement as HTMLButtonElement)
    const next=event.key==='Home'?0:event.key==='End'?items.length-1:event.key==='ArrowDown'?(index+1)%items.length:(index+items.length-1)%items.length
    event.preventDefault();items[next]?.focus()
  }
  return <div className="audit-export-menu" ref={root} onBlurCapture={event=>{if(open&&event.relatedTarget instanceof Node&&!root.current?.contains(event.relatedTarget))close(false)}}>
    <button type="button" className="admin-secondary" ref={trigger} aria-haspopup="menu" aria-expanded={open} aria-controls={open?menuId:undefined} disabled={disabled} aria-disabled={busy||undefined} onClick={()=>{if(!busy)open?close():setOpen(true)}} onKeyDown={event=>{if(!disabled&&!busy&&!open&&(event.key==='ArrowDown'||event.key==='ArrowUp')){event.preventDefault();setOpen(true)}}}><DownloadSimpleIcon size={18} aria-hidden="true"/>{busy?'Exporting…':'Export'}<CaretDownIcon size={15} aria-hidden="true"/></button>
    {open&&!disabled&&!busy&&<div className="audit-export-popover" role="menu" aria-label="Export audit log" id={menuId} ref={menu} onKeyDown={keyboard}><p>All events matching current filters</p>{formats.map(({format,label,icon:Icon})=><button key={format} type="button" role="menuitem" tabIndex={-1} onClick={()=>{close();choose(format)}}><Icon size={18} aria-hidden="true"/>{label}</button>)}</div>}
  </div>
}
function EmptyAudit(){
  return <section className="admin-list-empty audit-empty" aria-label="No audit events">
    <svg className="audit-empty-art" viewBox="0 0 420 204" width="420" height="204" aria-hidden="true" focusable="false">
      <defs><pattern id="audit-dots" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#50C0E8" opacity=".45"/></pattern><filter id="audit-shadow" y="-15%" height="145%"><feDropShadow dx="0" dy="4" stdDeviation="5" floodColor="#00255A" floodOpacity=".10"/></filter></defs>
      <rect x="30" y="18" width="360" height="168" rx="56" fill="url(#audit-dots)"/>
      <path d="M83 103h49m158 0h49" stroke="#0069C8" strokeWidth="1.8" strokeDasharray="5 4"/>
      <rect x="16" y="66" width="74" height="74" rx="15" fill="white" stroke="#D9E4F0" filter="url(#audit-shadow)"/>
      <circle cx="53" cy="103" r="21" fill="#E5F0FA" stroke="#0069C8" strokeWidth="1.8"/><path d="M53 91v13l10 6" fill="none" stroke="#00255A" strokeWidth="2.6" strokeLinecap="round"/>
      <rect x="132" y="15" width="158" height="174" rx="18" fill="white" stroke="#D9E4F0" filter="url(#audit-shadow)"/>
      <rect x="154" y="40" width="114" height="125" rx="9" fill="#E5F0FA" stroke="#00255A" strokeWidth="2"/>
      <rect x="164" y="48" width="94" height="108" rx="7" fill="white" stroke="#0069C8" strokeWidth="1.5"/>
      {[69,95,121].map(y=><g key={y}><rect x="177" y={y} width="15" height="15" rx="3" fill="#E5F0FA" stroke="#0069C8" strokeWidth="1.5"/><path d={`M180 ${y+8}l3 3 6-7`} stroke="#0069C8" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"/><path d={`M202 ${y+5}h42m-42 8h28`} stroke="#50C0E8" strokeWidth="2.8" strokeLinecap="round"/></g>)}
      <rect x="330" y="66" width="74" height="74" rx="15" fill="white" stroke="#D9E4F0" filter="url(#audit-shadow)"/>
      <path d="M367 80l20 7v15c0 13-11 21-20 26-9-5-20-13-20-26V87Z" fill="#E5F0FA" stroke="#0069C8" strokeWidth="1.8"/><path d="M356 101l8 8 15-16" stroke="#0069C8" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
    <h2>No audit events yet</h2><p>New administration changes will appear here.</p>
  </section>
}
const tableHeadings=['Timestamp','Actor','Action','Target','Changes','Response','Outcome']
function AuditRows({events,print=false}:{events:AuditEvent[];print?:boolean}){
  return <>{events.map(event=><tr key={event.id} data-audit-id={event.id}>
    <td><time dateTime={event.occurred_at} title={event.occurred_at}>{print?event.occurred_at:timeFormat.format(new Date(event.occurred_at))}</time>{print&&<small>Event #{event.id}</small>}</td>
    <td><strong>{auditActorName(event.actor)}</strong>{event.actor.email&&event.actor.email!==auditActorName(event.actor)&&<small>{event.actor.email}</small>}{print&&event.actor.id!==null&&<small>Account #{event.actor.id}</small>}</td>
    <td><strong>{auditActions[event.action]}</strong><code className="audit-operation">{event.operation}</code></td>
    <td><strong>{event.target.label}</strong><small>{auditTargets[event.target.type]}</small>{print&&event.target.id!==null&&<small>ID: {event.target.id}</small>}</td>
    <td>{event.changes.length?<ul className="audit-change-list">{event.changes.map(change=><li key={change.field}>{auditChangeText(change)}</li>)}</ul>:auditDetails(event)}</td>
    <td><code className="audit-response">{auditResponse(event)}</code></td>
    <td><span className={event.outcome==='success'?'admin-status admin-status-active':'audit-failed'}>{event.outcome==='success'?'Success':'Failure'}</span>{event.reason_code&&<small>{auditReasonLabel(event.reason_code)}</small>}</td>
  </tr>)}</>
}
function AuditTable({events,print=false}:{events:AuditEvent[];print?:boolean}){
  const hint=useId()
  const table=<table data-record-table="audit"><caption className="admin-sr-only">Recorded administrative changes</caption><colgroup>{tableHeadings.map(h=><col key={h}/>)}</colgroup><thead><tr>{tableHeadings.map(h=><th scope="col" key={h}>{h}</th>)}</tr></thead><tbody><AuditRows events={events} print={print}/></tbody></table>
  return print?table:<><p className="admin-table-hint admin-help" id={hint}>Scroll sideways to see all columns.</p><div className="admin-table-wrap audit-table-wrap" role="region" aria-label="Audit events" aria-describedby={hint} tabIndex={0}>{table}</div></>
}

type PageState={kind:'loading'}|{kind:'error';key:string}|{kind:'ready';key:string;session:AuthenticatedSession;page:AuditPage}
type PrintState={data:AuditExport;controller:AbortController;session:AuthenticatedSession}
export default function AuditLog({session,refreshSession}:{session:AuthenticatedSession;refreshSession:()=>void}){
  const [filters,setFilters]=useState<AuditFilters>({}),[nav,setNav]=useState<Nav>(firstPage),[revision,setRevision]=useState(0)
  const [state,setState]=useState<PageState>({kind:'loading'}),[seen,setSeen]=useState(false),[actors,setActors]=useState<AuditActor[]>([])
  const [exporting,setExporting]=useState<number|null>(null),[exportNotice,setExportNotice]=useState<{message:string;error:boolean;copied?:boolean}|null>(null)
  const [printState,setPrintState]=useState<PrintState|null>(null),controllerRef=useRef<AbortController|null>(null)
  const queryKey=JSON.stringify([filters,nav,revision]),beforeId=nav.stack[nav.stack.length-1]
  const ready=state.kind==='ready'&&state.key===queryKey&&state.session===session&&state.page.user_id===session.user.id?state.page:null
  const showList=seen||hasFilters(filters)||Boolean(ready?.events.length)
  const errored=state.kind==='error'&&state.key===queryKey
  const auditRoot=useRef<HTMLElement>(null),focusPage=useRef(false)
  useEffect(()=>{if(focusPage.current&&(ready||errored)){focusPage.current=false;document.getElementById('audit-heading')?.focus()}},[ready,errored])
  function retry(){focusPage.current=true;setRevision(r=>r+1)}
  function clearFilters(){changeFilters({});requestAnimationFrame(()=>auditRoot.current?.querySelector<HTMLButtonElement>('.audit-filter-toolbar .admin-filter-button')?.focus())}

  function cancelExport(message?:string){
    controllerRef.current?.abort();controllerRef.current=null;setExporting(null);setPrintState(null)
    if(message)setExportNotice({message,error:false});else setExportNotice(null)
  }
  function changeFilters(next:AuditFilters){cancelExport();setFilters(next);setNav(firstPage())}
  useLayoutEffect(()=>{
    setSeen(false);setActors([]);setFilters({});setNav(firstPage());setState({kind:'loading'})
    controllerRef.current?.abort();controllerRef.current=null;setExporting(null);setPrintState(null);setExportNotice(null)
    return ()=>{controllerRef.current?.abort();controllerRef.current=null}
  },[session])
  useEffect(()=>{
    const controller=new AbortController()
    if(session.user.role!=='superadmin'||session.user.must_change_password){refreshSession();return()=>controller.abort()}
    setState({kind:'loading'})
    void (async()=>{
      const page=await getAudit(session.user.id,filters,{limit:PAGE_SIZE,beforeId,asOfId:nav.asOf,signal:controller.signal})
      await verifyLease(session,controller.signal)
      if(controller.signal.aborted)return
      setState({kind:'ready',key:queryKey,session,page})
      if(page.events.length)setSeen(true)
      setActors(previous=>{const observed=new Map(previous.filter(a=>a.id!==null).map(a=>[a.id!,a]));for(const event of page.events){if(event.actor.kind==='user'&&event.actor.id!==null){observed.delete(event.actor.id);observed.set(event.actor.id,event.actor)}}return [...observed.values()].slice(-250)})
    })().catch(async error=>{
      if(controller.signal.aborted)return
      setState({kind:'error',key:queryKey})
      if(error instanceof AuditLeaseChanged||(error instanceof PortalApiError&&(error.status===401||error.status===403))){refreshSession();return}
      if(error instanceof PortalActorMismatchError){try{await verifyLease(session,controller.signal)}catch(changed){if(!controller.signal.aborted&&changed instanceof AuditLeaseChanged)refreshSession()}}
    })
    return()=>controller.abort()
  },[queryKey,session,refreshSession])
  useEffect(()=>{
    function hidden(){if(document.visibilityState==='hidden'&&controllerRef.current&&!printState)cancelExport('Export canceled when the page was hidden.')}
    function pageHide(){if(controllerRef.current||printState)cancelExport()}
    document.addEventListener('visibilitychange',hidden);window.addEventListener('pagehide',pageHide)
    return()=>{document.removeEventListener('visibilitychange',hidden);window.removeEventListener('pagehide',pageHide)}
  },[printState])
  useEffect(()=>{if(exportNotice?.copied){const timer=window.setTimeout(()=>setExportNotice(previous=>previous?.copied?null:previous),3000);return()=>window.clearTimeout(timer)}},[exportNotice])
  function older(){if(ready?.next_before_id!==null&&ready?.next_before_id!==undefined){focusPage.current=true;setNav(previous=>({asOf:ready.as_of_id,stack:[...previous.stack,ready.next_before_id!]}))}}
  function newer(){if(ready&&nav.stack.length>1){focusPage.current=true;setNav(previous=>({asOf:ready.as_of_id,stack:previous.stack.slice(0,-1)}))}}
  function failExport(error:unknown,controller:AbortController){
    if(controllerRef.current!==controller||controller.signal.aborted)return
    if(error instanceof AuditLeaseChanged||(error instanceof PortalApiError&&(error.status===401||error.status===403))){cancelExport();refreshSession();return}
    setExportNotice({error:true,message:error instanceof AuditExportLimit?'This export exceeds 50,000 events. Narrow your filters and try again.':error instanceof PortalActorMismatchError?'Could not verify the export. No file or copy was produced.':error instanceof AuditClipboardError?'Could not copy the audit log. Try downloading TXT instead.':'Could not complete the export. Try again.'})
  }
  async function exportAll(format:AuditExportFormat){
    if(!ready?.events.length||controllerRef.current)return
    const controller=new AbortController();controllerRef.current=controller
    const snapshot=ready.as_of_id,query={...filters},events:AuditEvent[]=[]
    setExporting(0);setExportNotice(null)
    let cursor:number|undefined,scheduledPrint=false
    try{
      if(!hasFilters(query)&&snapshot>MAX_EXPORT_RECORDS)throw new AuditExportLimit()
      do{
        await verifyLease(session,controller.signal)
        const page=await getAudit(session.user.id,query,{limit:EXPORT_PAGE_SIZE,asOfId:snapshot,beforeId:cursor,signal:controller.signal})
        await verifyLease(session,controller.signal)
        if(controller.signal.aborted||controllerRef.current!==controller)return
        if(events.length+page.events.length>MAX_EXPORT_RECORDS)throw new AuditExportLimit()
        events.push(...page.events);setExporting(events.length)
        cursor=page.next_before_id??undefined
        if(cursor!==undefined&&events.length>=MAX_EXPORT_RECORDS)throw new AuditExportLimit()
      }while(cursor!==undefined)
      await verifyLease(session,controller.signal)
      if(controller.signal.aborted||controllerRef.current!==controller||document.visibilityState!=='visible')return
      if(!hasFilters(query)&&(events.length!==snapshot||events[0]?.id!==snapshot||events[events.length-1]?.id!==1))throw new Error('Incomplete unfiltered snapshot')
      const data:AuditExport={as_of_id:snapshot,filters:query,events}
      if(format==='print'){scheduledPrint=true;setPrintState({data,controller,session});return}
      if(format==='copy'){
        try{await navigator.clipboard.writeText(auditText(data))}catch{throw new AuditClipboardError()}
        try{await verifyLease(session,controller.signal)}
        catch(error){
          if(error instanceof AuditLeaseChanged||(error instanceof PortalApiError&&(error.status===401||error.status===403)))throw error
          if(controllerRef.current===controller&&!controller.signal.aborted)setExportNotice({error:true,message:'Clipboard write finished, but the session could not be reverified.'})
          return
        }
        if(controllerRef.current===controller&&!controller.signal.aborted)setExportNotice({error:false,copied:true,message:'Audit log copied'})
      }
      else{downloadAudit(data,format);setExportNotice({error:false,message:`Download started for ${events.length} audit events.`})}
    }catch(error){
      if(error instanceof PortalActorMismatchError&&!controller.signal.aborted){try{await verifyLease(session,controller.signal)}catch(changed){if(changed instanceof AuditLeaseChanged){failExport(changed,controller);return}}}
      failExport(error,controller)
    }
    finally{if(!scheduledPrint&&controllerRef.current===controller){controllerRef.current=null;setExporting(null)}}
  }
  useEffect(()=>{
    if(!printState)return
    const {data,controller,session:lease}=printState
    let disposed=false
    function finish(success:boolean){
      if(disposed||controllerRef.current!==controller||controller.signal.aborted)return
      if(success)setExportNotice({error:false,message:`Print dialog opened for ${data.events.length} audit events.`})
      controllerRef.current=null;setExporting(null);setPrintState(null)
    }
    const after=()=>finish(true),printMedia=window.matchMedia('print')
    let enteredPrint=false
    const mediaChanged=(event:MediaQueryListEvent)=>{if(event.matches)enteredPrint=true;else if(enteredPrint)finish(true)}
    async function print(){
      try{
        await verifyLease(lease,controller.signal)
        if(disposed||controller.signal.aborted||controllerRef.current!==controller||lease!==session||document.visibilityState!=='visible'){finish(false);return}
        window.addEventListener('afterprint',after,{once:true})
        printMedia.addEventListener('change',mediaChanged)
        window.print()
      }catch(error){failExport(error,controller);finish(false)}
    }
    const frame=requestAnimationFrame(()=>void print())
    return()=>{disposed=true;cancelAnimationFrame(frame);window.removeEventListener('afterprint',after);printMedia.removeEventListener('change',mediaChanged)}
  },[printState,session])
  return <section className="portal-admin audit-log" aria-labelledby="audit-heading" ref={auditRoot}>
    <div className="admin-page-header"><div><h1 id="audit-heading" tabIndex={-1}>Audit log</h1></div><ExportMenu disabled={!ready?.events.length} busy={exporting!==null} choose={format=>void exportAll(format)}/></div>
    {exporting!==null&&<div className="admin-notice audit-export-progress"><span role="status">Preparing export… {exporting} events read.</span><button type="button" className="admin-secondary" onClick={()=>{cancelExport("Export canceled.");requestAnimationFrame(()=>auditRoot.current?.querySelector<HTMLButtonElement>(".audit-export-menu>button")?.focus())}}>Cancel export</button></div>}
    <div role="status" aria-atomic="true">{exportNotice?.copied&&<div className="audit-copy-toast"><CheckIcon size={18} weight="bold" aria-hidden="true"/>{exportNotice.message}</div>}</div>
    {exportNotice&&!exportNotice.copied&&<p className={exportNotice.error?'admin-error admin-notice':'admin-notice'} role={exportNotice.error?'alert':'status'}>{exportNotice.message}</p>}
    {showList?<div className="admin-list-card audit-list-card">
      <AuditFiltersBar filters={filters} actors={actors} onChange={changeFilters} count={ready?.events.length??null} errored={errored}/>
      {errored?<div className="admin-empty" role="alert"><p>Couldn’t load the audit log.</p><button type="button" className="admin-secondary" onClick={retry}>Try again</button></div>:!ready?<p className="admin-loading" role="status">Loading audit events…</p>:ready.events.length?<AuditTable events={ready.events}/>:<div className="admin-no-results"><h2>No matching events</h2><button type="button" className="admin-secondary" onClick={clearFilters}>Clear filters</button></div>}
      {ready&&ready.events.length>0&&<div className="audit-pagination"><p className="admin-help">Times shown in your local time zone.</p><div><button type="button" className="admin-secondary" disabled={nav.stack.length<=1||exporting!==null} onClick={newer}><CaretLeftIcon size={16} aria-hidden="true"/>Newer events</button><button type="button" className="admin-secondary" disabled={ready.next_before_id===null||exporting!==null} onClick={older}>Older events<CaretRightIcon size={16} aria-hidden="true"/></button></div></div>}
    </div>:errored?<div className="admin-empty" role="alert"><p>Couldn’t load the audit log.</p><button type="button" className="admin-secondary" onClick={retry}>Try again</button></div>:ready?<EmptyAudit/>:<p className="admin-loading" role="status">Loading audit events…</p>}
    {printState&&<section className="audit-print-sheet"><h1>VSPH Audit log</h1><p>{printState.data.events.length} events · snapshot {printState.data.as_of_id} · UTC</p><AuditTable events={printState.data.events} print/></section>}
  </section>
}
