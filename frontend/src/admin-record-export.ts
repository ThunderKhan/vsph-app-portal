import { buildAdminFilterModel,matchingKeys,type AdminFilterView } from './AdminFilters'
import type { ManagementSnapshot } from './admin-api'
import { auditCsvCell,type AuditExportFormat } from './audit-export'
import type { AdminSectionRoute } from './portal-routes'

export type RecordExportFormat=AuditExportFormat
type ExportValue=string|number|null
type ExportRecord=Record<string,ExportValue>
type Resource='organizations'|'applications'|'users'
type Field={key:string;label:string}
export type RecordExportScope='selected'|'filtered'|'all'
export type RecordExport={resource:Resource;scope:RecordExportScope;count:number;records:ExportRecord[]}
export type RecordExportSnapshot={matching:string[];data:RecordExport}
const dates:Field[]=[{key:'created_at',label:'Created (UTC)'},{key:'updated_at',label:'Updated (UTC)'}]
const fields:Record<Resource,Field[]>={
  organizations:[{key:'name',label:'Organization'},{key:'key',label:'Organization key'},{key:'members',label:'Members'},{key:'available_apps',label:'Available apps'},{key:'status',label:'Status'},...dates],
  applications:[{key:'name',label:'Application'},{key:'description',label:'Description'},{key:'launch_path',label:'Portal entry path'},{key:'status',label:'Status'},...dates],
  users:[{key:'display_name',label:'Display name'},{key:'email',label:'Email'},{key:'role',label:'Role'},{key:'status',label:'Status'},...dates]
}
const roleNames={superadmin:'Super admin',admin:'Admin',user:'User'} as const
const singular:Record<Resource,string>={organizations:'organization',applications:'application',users:'user'}
const title:Record<Resource,string>={organizations:'Organizations',applications:'Applications',users:'Users'}
export function recordExportFields(resource:Resource):Field[]{return fields[resource]}
export function recordExportTitle(resource:Resource):string{return title[resource]}
export function recordNoun(data:RecordExport):string{return data.count===1?singular[data.resource]:data.resource}
export function recordExportScopeLabel(data:RecordExport):string{
  return data.scope==='all'?`All ${data.resource} (${data.count})`:`${data.count} ${data.scope==='selected'?'selected':'matching'} ${recordNoun(data)}`
}

function countsByOrganization(links:ReadonlyArray<{organization_id:number}>):Map<number,number>{
  const counts=new Map<number,number>()
  for(const {organization_id} of links)counts.set(organization_id,(counts.get(organization_id)??0)+1)
  return counts
}

// Match the table's exact query/filter model, and build only explicit
// visible fields and nullable record timestamps. Never serialize ManagementSnapshot.
export function buildRecordExport(snapshot:ManagementSnapshot,route:AdminSectionRoute,view:AdminFilterView,selectedKeys:ReadonlySet<string>):RecordExportSnapshot{
  const matching=matchingKeys(buildAdminFilterModel(route,snapshot),view),visible=new Set(matching)
  const keys=new Set(selectedKeys.size?matching.filter(key=>selectedKeys.has(key)):matching)
  const scope:RecordExportScope=selectedKeys.size?'selected':view.query.trim()||view.filters.length?'filtered':'all'
  let resource:Resource,records:ExportRecord[]
  switch(route){
    case '/admin': {
      resource='organizations'
      const members=countsByOrganization(snapshot.memberships),availableApps=countsByOrganization(snapshot.organization_apps)
      records=snapshot.organizations.filter(o=>visible.has(String(o.id))&&keys.has(String(o.id))).map(o=>({
        name:o.name,key:o.key,members:members.get(o.id)??0,
        available_apps:availableApps.get(o.id)??0,status:o.enabled?'Active':'Disabled',created_at:o.created_at,updated_at:o.updated_at
      }));break
    }
    case '/admin/applications':
      resource='applications'
      records=snapshot.apps.filter(a=>visible.has(a.key)&&keys.has(a.key)).map(a=>({
        name:a.name,description:a.description,launch_path:a.launch_path,status:a.launch_path===null?'Unconfigured':a.enabled?'Active':'Disabled',created_at:a.created_at,updated_at:a.updated_at
      }));break
    case '/admin/users':
      resource='users'
      records=snapshot.users.filter(u=>visible.has(String(u.id))&&keys.has(String(u.id))).map(u=>({
        display_name:u.display_name,email:u.email,role:roleNames[u.role],status:!u.active?'Disabled':u.must_change_password?'Password change required':'Active',created_at:u.created_at,updated_at:u.updated_at
      }));break
  }
  return {matching,data:{resource,scope,count:records.length,records}}
}
export function recordExportValue(resource:Resource,field:Field,value:ExportValue):string{
  if(value!==null)return String(value)
  if(resource==='applications'&&field.key==='launch_path')return 'Not configured'
  return 'Not recorded'
}
const safeText=(value:string)=>value.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu,char=>'\\u{'+char.codePointAt(0)!.toString(16)+'}')
export function recordExportText(data:RecordExport):string {
  return [`VSPH ${recordExportTitle(data.resource)} — ${recordExportScopeLabel(data)}`,'',...data.records.flatMap(record=>[...fields[data.resource].map(field=>`${field.label}: ${safeText(recordExportValue(data.resource,field,record[field.key]))}`),''])].join('\n')
}
export function recordExportCsv(data:RecordExport):string {
  const columns=fields[data.resource]
  return [columns.map(field=>field.label),...data.records.map(row=>columns.map(field=>recordExportValue(data.resource,field,row[field.key])))].map(row=>row.map(auditCsvCell).join(',')).join('\r\n')+'\r\n'
}
export function recordExportJson(data:RecordExport):string {
  // Rebuild explicitly allowlisted fields even at serialization boundary.
  return JSON.stringify({resource:data.resource,scope:data.scope,count:data.count,records:data.records.map(row=>Object.fromEntries(fields[data.resource].map(field=>[field.key,row[field.key]])))},null,2)+'\n'
}
export function downloadRecordExport(data:RecordExport,format:'txt'|'json'|'csv'):void{
  const body=format==='json'?recordExportJson(data):format==='csv'?'\ufeff'+recordExportCsv(data):recordExportText(data)
  const mime=format==='json'?'application/json;charset=utf-8':format==='csv'?'text/csv;charset=utf-8':'text/plain;charset=utf-8'
  const url=URL.createObjectURL(new Blob([body],{type:mime})),link=document.createElement('a')
  link.href=url;link.download=`vsph-${data.resource}-${new Date().toISOString().slice(0,10)}.${format}`;document.body.append(link)
  try{link.click()}finally{link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
}
