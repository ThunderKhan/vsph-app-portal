import {useEffect,useId,useRef,useState,type FormEvent} from 'react'
import type {LaunchContext} from './portal-api'
export default function LaunchContextDialog({appName,contexts,returnFocus,onClose,onChoose}:{appName:string;contexts:LaunchContext[];returnFocus:HTMLElement|null;onClose:()=>void;onChoose:(organizationId:number)=>void}){
  const ref=useRef<HTMLDialogElement>(null),heading=useId(),[selected,setSelected]=useState<number|null>(null)
  useEffect(()=>{
    const dialog=ref.current,opener=returnFocus
    dialog?.showModal()
    return()=>{if(dialog?.open)dialog.close();if(opener?.isConnected&&opener.getClientRects().length&&!opener.closest('[inert]')&&!opener.matches(':disabled'))opener.focus();else document.getElementById('dashboard-main')?.focus()}
  },[])
  function submit(event:FormEvent<HTMLFormElement>){event.preventDefault();if(selected!==null&&contexts.some(context=>context.organization_id===selected))onChoose(selected)}
  return <dialog ref={ref} className="admin-dialog" aria-labelledby={heading} onCancel={event=>{event.preventDefault();onClose()}}>
    <div className="admin-dialog-header"><h2 id={heading}>Open {appName}</h2></div>
    <form onSubmit={submit} className="admin-dialog-form">
      <p className="admin-confirm-copy">Choose the organization you want to open.</p>
      <fieldset className="account-launch-options"><legend className="admin-sr-only">Organization</legend>{contexts.map(context=><label className="theme-option" data-current={selected===context.organization_id} key={context.organization_id}><input type="radio" name="launch-organization" value={context.organization_id} checked={selected===context.organization_id} onChange={()=>setSelected(context.organization_id)}/>{context.name}</label>)}</fieldset>
      <div className="admin-dialog-actions"><button className="admin-secondary" type="button" onClick={onClose}>Cancel</button><button className="admin-primary" type="submit" disabled={selected===null}>Open app</button></div>
    </form>
  </dialog>
}
