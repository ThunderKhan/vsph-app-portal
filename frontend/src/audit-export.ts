import { auditActions,auditChanges,auditReasonLabel,auditTargets,type AuditChange,type AuditEvent,type AuditFilters } from './audit-api'

export function auditActorName(actor:AuditEvent['actor']):string {
  return actor.kind==='operator'?'Local operator':actor.kind==='system'?'System':actor.display_name??actor.email??`Account #${actor.id}`
}
function fullActor(actor:AuditEvent['actor']):string {
  const label=auditActorName(actor)
  return actor.email&&actor.email!==label?`${label} (${actor.email})`:label
}
export function auditChangeText(change:AuditChange):string {
  const {field}=change
  if(field==='sessions_revoked')return 'Sessions revoked'
  if(field==='cascade_membership')return 'Related membership removed'
  if(field==='cascade_availability')return 'Related app availability removed'
  if(change.to===undefined)return `${auditChanges[field]} changed`
  const value=(v:string|boolean)=>typeof v==='boolean'?(field==='active'?(v?'Active':'Disabled'):(v?'Enabled':'Disabled')):v==='superadmin'?'Super admin':v==='admin'?'Admin':'User'
  return `${auditChanges[field]}: ${change.from===undefined?'':value(change.from)+' → '}${value(change.to)}`
}
export function auditDetails(event:AuditEvent):string {
  if(event.outcome==='failure')return 'No change committed'
  return event.changes.length?event.changes.map(auditChangeText).join('; '):'—'
}
export function auditResponse(event:AuditEvent):string {
  return `${event.status.kind==='http'?'HTTP':'Exit'} ${event.status.code}`
}
export function auditOutcome(event:AuditEvent):string {
  return event.outcome==='success'?'Success':`Failure${auditReasonLabel(event.reason_code)?': '+auditReasonLabel(event.reason_code):''}`
}
export type AuditExport={as_of_id:number;filters:AuditFilters;events:AuditEvent[]}
export type AuditExportFormat='copy'|'txt'|'json'|'csv'|'print'
const headings=['Event ID','Timestamp (UTC)','Actor','Actor kind','Actor ID','Action','Operation','Target type','Target','Target ID','Changes','Response','Outcome']
export function auditExportRow(event:AuditEvent):string[]{
  return [String(event.id),event.occurred_at,fullActor(event.actor),event.actor.kind,event.actor.id===null?'':String(event.actor.id),auditActions[event.action],event.operation,auditTargets[event.target.type],event.target.label,event.target.id??'',auditDetails(event),auditResponse(event),auditOutcome(event)]
}
function safeLine(value:string):string{
  return value.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu,character=>'\\u{'+character.codePointAt(0)!.toString(16)+'}')
}
export function auditText(data:AuditExport):string {
  return [`VSPH Audit log — ${data.events.length} events`,`Snapshot event ID: ${data.as_of_id}`,'',...data.events.flatMap(event=>[...auditExportRow(event).map((value,index)=>`${headings[index]}: ${safeLine(value)}`),''])].join('\n')
}
export function auditCsvCell(value:string):string {
  // Spreadsheet formula neutralization is applied knowingly, even when a
  // user-entered name begins with whitespace/BOM before a formula operator.
  const safe=/^(?:[\t\r\n]|[\s\p{Cc}\p{Cf}]*[=+\-@])/u.test(value)?"'"+value:value
  return '"'+safe.replace(/"/g,'""')+'"'
}
export function auditCsv(data:AuditExport):string {
  return [headings,...data.events.map(auditExportRow)].map(row=>row.map(auditCsvCell).join(',')).join('\r\n')+'\r\n'
}
export function auditJson(data:AuditExport):string {
  const events=data.events.map(e=>({id:e.id,occurred_at:e.occurred_at,actor:{kind:e.actor.kind,id:e.actor.id,email:e.actor.email,display_name:e.actor.display_name},action:e.action,operation:e.operation,target:{type:e.target.type,id:e.target.id,label:e.target.label,user_id:e.target.user_id,organization_id:e.target.organization_id,app_key:e.target.app_key},changes:e.changes.map(c=>({field:c.field,...(c.from===undefined?{}:{from:c.from}),...(c.to===undefined?{}:{to:c.to})})),status:{kind:e.status.kind,code:e.status.code},outcome:e.outcome,reason_code:e.reason_code}))
  const filters=Object.fromEntries(Object.entries(data.filters).filter(([key])=>['action','target_type','actor_id','status_kind','status_code','outcome'].includes(key)))
  return JSON.stringify({as_of_id:data.as_of_id,filters,events},null,2)+'\n'
}
export function downloadAudit(data:AuditExport,format:'txt'|'json'|'csv'):void {
  const body=format==='json'?auditJson(data):format==='csv'?auditCsv(data):auditText(data)
  const mime=format==='json'?'application/json':format==='csv'?'text/csv;charset=utf-8':'text/plain;charset=utf-8'
  const url=URL.createObjectURL(new Blob([body],{type:mime}))
  const link=document.createElement('a');link.href=url;link.download=`vsph-audit-log-${new Date().toISOString().slice(0,10)}.${format}`
  document.body.append(link)
  try{link.click()}finally{link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
}
