import { portalHref } from "./portal-routes"
import { useEffect,useId,useLayoutEffect,useMemo,useRef,useState,type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { CaretDownIcon } from '@phosphor-icons/react/CaretDown'
import { CheckIcon } from '@phosphor-icons/react/Check'
import { ClipboardTextIcon } from '@phosphor-icons/react/ClipboardText'
import { DownloadSimpleIcon } from '@phosphor-icons/react/DownloadSimple'
import { FileCodeIcon } from '@phosphor-icons/react/FileCode'
import { FileCsvIcon } from '@phosphor-icons/react/FileCsv'
import { FileTextIcon } from '@phosphor-icons/react/FileText'
import { PrinterIcon } from '@phosphor-icons/react/Printer'
import { getManagement,type ManagementSnapshot } from './admin-api'
import type { AdminFilterView } from './AdminFilters'
import { getSession,PortalActorMismatchError,PortalApiError,type AuthenticatedSession } from './portal-api'
import type { AdminSectionRoute } from './portal-routes'
import { buildRecordExport,downloadRecordExport,recordExportFields,recordExportScopeLabel,recordExportText,recordExportTitle,recordExportValue,recordNoun,type RecordExport,type RecordExportFormat } from './admin-record-export'

class LeaseChanged extends Error {}
class ListChanged extends Error {}
class ClipboardFailed extends Error {}
async function verifyLease(session:AuthenticatedSession,signal:AbortSignal):Promise<void>{
  const actual=await getSession(signal)
  if(!actual.authenticated||actual.user.id!==session.user.id||actual.user.role!=='superadmin'||actual.user.must_change_password||
     session.user.role!=='superadmin'||session.user.must_change_password||actual.csrf_token!==session.csrf_token)throw new LeaseChanged()
}
const formats:{format:RecordExportFormat;label:string;icon:typeof ClipboardTextIcon}[]=[
  {format:'copy',label:'Copy all',icon:ClipboardTextIcon},{format:'txt',label:'Download TXT',icon:FileTextIcon},
  {format:'json',label:'Download JSON',icon:FileCodeIcon},{format:'csv',label:'Download CSV',icon:FileCsvIcon},{format:'print',label:'Print / Save as PDF',icon:PrinterIcon}
]
type Notice={message:string;error?:boolean;copied?:boolean;refresh?:boolean}
type Printing={data:RecordExport;controller:AbortController;session:AuthenticatedSession}
function PrintSheet({data}:{data:RecordExport}){
  const fields=recordExportFields(data.resource)
  return createPortal(<section className="admin-record-print-sheet" aria-hidden="true"><h1>VSPH {recordExportTitle(data.resource)}</h1><p>{recordExportScopeLabel(data)}</p><table>
    <thead><tr>{fields.map(field=><th key={field.key} scope="col">{field.label}</th>)}</tr></thead>
    <tbody>{data.records.map((record,index)=><tr key={index}>{fields.map(field=><td key={field.key}>{recordExportValue(data.resource,field,record[field.key])}</td>)}</tr>)}</tbody>
  </table></section>,document.body)
}

// Export is a local read, not a management mutation. The actor-bound fresh
// snapshot must still match the exact displayed scope and fields. Scope changes
// cancel the operation rather than widening it or emitting a partial result.
export default function AdminRecordExport({snapshot,route,view,selectedKeys,session,disabled,refreshSession,reload}:{snapshot:ManagementSnapshot|null;route:AdminSectionRoute;view:AdminFilterView;selectedKeys:ReadonlySet<string>;session:AuthenticatedSession;disabled:boolean;refreshSession:()=>void;reload:()=>void}){
  const offered=useMemo(()=>snapshot?buildRecordExport(snapshot,route,view,selectedKeys):null,[snapshot,route,view,selectedKeys])
  const signature=JSON.stringify([route,view,Array.from(selectedKeys).sort(),offered?.matching])
  const data=offered?.data
  const [open,setOpen]=useState(false),[busy,setBusy]=useState(false),[notice,setNotice]=useState<Notice|null>(null),[printing,setPrinting]=useState<Printing|null>(null)
  const root=useRef<HTMLDivElement>(null),trigger=useRef<HTMLButtonElement>(null),menu=useRef<HTMLDivElement>(null),menuId=useId(),scopeId=useId()
  const operation=useRef<AbortController|null>(null),latest=useRef({session,signature})
  const unavailable=disabled||!data?.count
  function close(restore=true){setOpen(false);if(restore)trigger.current?.focus({preventScroll:true})}
  function cancel(){operation.current?.abort();operation.current=null;setBusy(false);setPrinting(null);setNotice(null)}
  useLayoutEffect(()=>{
    latest.current={session,signature}
    cancel();setOpen(false)
    return()=>{operation.current?.abort();operation.current=null}
  },[session,signature,snapshot,disabled])
  useEffect(()=>{
    function hidden(){if(document.visibilityState==='hidden'&&!printing){cancel();setOpen(false)}}
    function pagehide(){cancel();setOpen(false)}
    document.addEventListener('visibilitychange',hidden);window.addEventListener('pagehide',pagehide)
    return()=>{document.removeEventListener('visibilitychange',hidden);window.removeEventListener('pagehide',pagehide)}
  },[printing])
  useEffect(()=>{if(notice?.copied){const timer=window.setTimeout(()=>setNotice(previous=>previous?.copied?null:previous),3000);return()=>window.clearTimeout(timer)}},[notice])
  useEffect(()=>{if(open)menu.current?.querySelector<HTMLButtonElement>('[role=menuitem]')?.focus({preventScroll:true})},[open])
  useEffect(()=>{
    if(!open)return
    function outside(event:PointerEvent){if(event.target instanceof Node&&!root.current?.contains(event.target))setOpen(false)}
    document.addEventListener('pointerdown',outside);return()=>document.removeEventListener('pointerdown',outside)
  },[open])
  function isCurrent(controller:AbortController,lease:AuthenticatedSession= session):boolean{
    return operation.current===controller&&!controller.signal.aborted&&latest.current.session===lease&&latest.current.signature===signature&&window.location.pathname===portalHref(route)
  }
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
  function fail(error:unknown,controller:AbortController){
    if(!isCurrent(controller))return
    if(error instanceof LeaseChanged||error instanceof PortalActorMismatchError||(error instanceof PortalApiError&&(error.status===401||error.status===403))){cancel();refreshSession();return}
    setNotice(error instanceof ListChanged?{error:true,refresh:true,message:'The list changed. Refresh it before exporting.'}:error instanceof ClipboardFailed?{error:true,message:'Couldn’t copy. Try downloading TXT instead.'}:{error:true,message:'Couldn’t complete the export. Try again.'})
  }
  async function choose(format:RecordExportFormat){
    if(!offered?.data.count||unavailable||operation.current)return
    const controller=new AbortController(),selected=new Set(selectedKeys)
    operation.current=controller;setBusy(true);setNotice(null)
    let scheduledPrint=false
    try{
      await verifyLease(session,controller.signal)
      const fresh=await getManagement(session.user.id,controller.signal)
      await verifyLease(session,controller.signal)
      if(!isCurrent(controller)||document.visibilityState!=='visible')return
      const verified=buildRecordExport(fresh,route,view,selected)
      if(JSON.stringify(verified)!==JSON.stringify(offered))throw new ListChanged()
      if(format==='print'){scheduledPrint=true;setPrinting({data:verified.data,controller,session});return}
      if(format==='copy'){
        try{await navigator.clipboard.writeText(recordExportText(verified.data))}catch{throw new ClipboardFailed()}
        try{await verifyLease(session,controller.signal)}catch(error){
          if(error instanceof LeaseChanged||(error instanceof PortalApiError&&(error.status===401||error.status===403)))throw error
          if(isCurrent(controller))setNotice({error:true,message:'Clipboard write finished, but the session could not be reverified.'})
          return
        }
        if(isCurrent(controller))setNotice({copied:true,message:`${verified.data.count} ${recordNoun(verified.data)} copied`})
      }else{
        downloadRecordExport(verified.data,format)
        setNotice({message:`Download started for ${verified.data.count} ${recordNoun(verified.data)}.`})
      }
    }catch(error){fail(error,controller)}
    finally{if(!scheduledPrint&&operation.current===controller){operation.current=null;setBusy(false)}}
  }
  useEffect(()=>{
    if(!printing)return
    const {data,controller,session:lease}=printing
    let disposed=false,enteredPrint=false
    function finish(success:boolean){
      if(disposed||!isCurrent(controller,lease))return
      if(success)setNotice({message:`Print dialog opened for ${data.count} ${recordNoun(data)}.`})
      operation.current=null;setBusy(false);setPrinting(null)
    }
    const after=()=>finish(true),printMedia=window.matchMedia('print')
    const mediaChanged=(event:MediaQueryListEvent)=>{if(event.matches)enteredPrint=true;else if(enteredPrint)finish(true)}
    const frame=requestAnimationFrame(()=>void(async()=>{
      try{
        await verifyLease(lease,controller.signal)
        if(disposed||!isCurrent(controller,lease)||document.visibilityState!=='visible'){finish(false);return}
        window.addEventListener('afterprint',after,{once:true});printMedia.addEventListener('change',mediaChanged)
        window.print()
      }catch(error){fail(error,controller);finish(false)}
    })())
    return()=>{disposed=true;cancelAnimationFrame(frame);window.removeEventListener('afterprint',after);printMedia.removeEventListener('change',mediaChanged)}
  },[printing])
  const noticeCard=notice?(<div className={notice.copied?'audit-copy-toast admin-record-notice':'admin-record-notice audit-copy-toast'+(notice.error?' admin-record-error':'')} role={notice.copied?undefined:notice.error?'alert':'status'}>{notice.copied&&<CheckIcon size={18} weight="bold" aria-hidden="true"/>}<span>{notice.message}</span>{notice.refresh&&<button className="admin-secondary" type="button" onClick={()=>{setNotice(null);reload()}}>Refresh list</button>}{!notice.copied&&<button className="admin-record-dismiss" type="button" aria-label="Dismiss export message" onClick={()=>setNotice(null)}>×</button>}</div>):null
  const toast=createPortal(<>
    <div role="status" aria-atomic="true">{notice?.copied?noticeCard:null}</div>
    {!notice?.copied&&noticeCard}
  </>,document.body)
  return <div className="audit-export-menu admin-record-export" ref={root} onBlurCapture={event=>{if(open&&event.relatedTarget instanceof Node&&!root.current?.contains(event.relatedTarget))close(false)}}>
    <button type="button" className="admin-secondary" ref={trigger} aria-haspopup="menu" aria-expanded={open} aria-controls={open?menuId:undefined} disabled={unavailable} aria-disabled={busy||undefined} onClick={()=>{if(!busy)open?close():setOpen(true)}} onKeyDown={event=>{if(!unavailable&&!busy&&!open&&(event.key==='ArrowDown'||event.key==='ArrowUp')){event.preventDefault();setOpen(true)}}}><DownloadSimpleIcon size={18} aria-hidden="true"/>{busy?'Exporting…':'Export'}<CaretDownIcon size={15} aria-hidden="true"/></button>
    {open&&!unavailable&&!busy&&data&&<div className="audit-export-popover" role="menu" aria-label={`Export ${data.resource}`} id={menuId} aria-describedby={scopeId} ref={menu} onKeyDown={keyboard}><p id={scopeId}>{recordExportScopeLabel(data)}</p>{formats.map(({format,label,icon:Icon})=><button key={format} type="button" role="menuitem" tabIndex={-1} onClick={()=>{close();void choose(format)}}><Icon size={18} aria-hidden="true"/>{format==='copy'&&data.scope==='selected'?'Copy selected':label}</button>)}</div>}
    {toast}{printing&&<PrintSheet data={printing.data}/>}
  </div>
}
