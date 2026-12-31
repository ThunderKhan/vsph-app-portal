import { PortalActorMismatchError,request } from './portal-api'

export const auditActions = {
  'user.created':'Create user','user.updated':'Update user',
  'organization.created':'Create organization','organization.updated':'Update organization',
  'application.created':'Register application','application.updated':'Update application',
  'membership.added':'Add member','membership.removed':'Remove member',
  'organization_application.added':'Make app available','organization_application.removed':'Remove app availability',
  'direct_grant.added':'Grant direct access','direct_grant.removed':'Revoke direct access',
  'scoped_grant.added':'Grant organization access','scoped_grant.removed':'Revoke organization access',
  'sso_binding.created':'Bind product identity','sso_binding.updated':'Update product binding','sso_client.updated':'Update SSO client'
} as const
export const auditTargets = {
  user:'User',organization:'Organization',application:'Application',membership:'Membership',
  organization_application:'App availability',direct_grant:'Direct grant',scoped_grant:'Organization grant',sso_binding:'Product identity binding',sso_client:'SSO client'
} as const
export type AuditAction=keyof typeof auditActions
export type AuditTarget=keyof typeof auditTargets
export type AuditStatusKind='http'|'exit'
export type AuditOutcome='success'|'failure'
export type AuditFilters={action?:AuditAction;target_type?:AuditTarget;actor_id?:number;status_kind?:AuditStatusKind;status_code?:number;outcome?:AuditOutcome}
export const auditChanges = {
  name:'Name',description:'Description',launch_path:'Portal entry path',display_name:'Display name',
  password:'Password',sessions_revoked:'Sessions revoked',binding_identity:'Product identity binding',cascade_membership:'Membership removal',cascade_availability:'App availability removal',
  role:'Role',active:'Account status',enabled:'Availability'
} as const
type ChangeField=keyof typeof auditChanges
type ChangeValue=string|boolean
export type AuditChange={field:ChangeField;from?:ChangeValue;to?:ChangeValue}
export type AuditActor={kind:'user'|'operator'|'system';id:number|null;email:string|null;display_name:string|null}
export type AuditRecordTarget={type:AuditTarget;id:string|null;label:string;user_id:number|null;organization_id:number|null;app_key:string|null}
export type AuditEvent={
  id:number;occurred_at:string;actor:AuditActor;action:AuditAction;operation:string;target:AuditRecordTarget;
  changes:AuditChange[];status:{kind:AuditStatusKind;code:number};outcome:AuditOutcome;reason_code:string|null
}
export type AuditPage={user_id:number;as_of_id:number;events:AuditEvent[];next_before_id:number|null}

const MAX_ID=2147483647
const markers=new Set<ChangeField>(['name','description','launch_path','display_name','password','sessions_revoked','binding_identity','cascade_membership','cascade_availability'])
const roles=new Set(['user','admin','superadmin'])
const reasons={
  invalid_request:'Invalid request',not_found:'Record not found',conflict:'Conflicting change',last_superadmin:'Last super admin protected',self_disable:'Current account protected',
  unavailable:'Service unavailable',email_unavailable:'Email unavailable'
} as const
export const auditReasonLabel=(reason:string|null)=>reason&&Object.hasOwn(reasons,reason)?reasons[reason as keyof typeof reasons]:null
const httpOperations:Record<AuditAction,string[]> = {
  'user.created':['POST /portal-api/manage/users'],
  'user.updated':['PATCH /portal-api/manage/users/:id','PATCH /portal-api/manage/bulk-status/users','POST /portal-api/manage/undo-status/users'],
  'organization.created':['POST /portal-api/manage/organizations'],
  'organization.updated':['PATCH /portal-api/manage/organizations/:id','PATCH /portal-api/manage/bulk-status/organizations','POST /portal-api/manage/undo-status/organizations'],
  'application.created':['POST /portal-api/manage/apps'],
  'application.updated':['PATCH /portal-api/manage/apps/:appKey','PATCH /portal-api/manage/bulk-status/apps','POST /portal-api/manage/undo-status/apps'],
  'membership.added':['PUT /portal-api/manage/organizations/:orgId/members/:userId'],
  'membership.removed':['DELETE /portal-api/manage/organizations/:orgId/members/:userId'],
  'organization_application.added':['PUT /portal-api/manage/organizations/:orgId/apps/:appKey'],
  'organization_application.removed':['DELETE /portal-api/manage/organizations/:orgId/apps/:appKey'],
  'direct_grant.added':['PUT /portal-api/manage/users/:userId/grants/:appKey'],
  'direct_grant.removed':['DELETE /portal-api/manage/users/:userId/grants/:appKey'],
  'scoped_grant.added':['PUT /portal-api/manage/organizations/:orgId/members/:userId/apps/:appKey'],
  'scoped_grant.removed':['DELETE /portal-api/manage/organizations/:orgId/members/:userId/apps/:appKey','DELETE /portal-api/manage/organizations/:orgId/members/:userId','DELETE /portal-api/manage/organizations/:orgId/apps/:appKey'],
  'sso_binding.created':[],'sso_binding.updated':[],'sso_client.updated':[],
}
const exitOperations:Record<string,AuditAction|AuditAction[]> = {
  'operator create':'user.created','operator grant':'direct_grant.added','operator revoke':'direct_grant.removed',
  'operator set-name':'user.updated','operator enable':'user.updated','operator disable':'user.updated',
  'operator revoke-sessions':'user.updated','operator change-password':'user.updated',
  'operator enable-app':'application.updated','operator disable-app':'application.updated','bootstrap-local':'user.created',
  'sso-operator bind':['sso_binding.created','sso_binding.updated'],'sso-operator unbind':'sso_binding.updated','sso-operator enable-client':'sso_client.updated','sso-operator disable-client':'sso_client.updated'
}

function bad():never{throw new Error('Invalid audit response')}
function obj(value:unknown):Record<string,unknown>{if(!value||typeof value!=='object'||Array.isArray(value))return bad();return value as Record<string,unknown>}
function id(value:unknown,zero=false):number{if(typeof value!=='number'||!Number.isSafeInteger(value)||value<(zero?0:1)||value>MAX_ID)return bad();return value}
function nullableId(value:unknown):number|null{return value===null?null:id(value)}
function str(value:unknown,max:number):string{if(typeof value!=='string'||!value.trim()||Array.from(value).length>max||/[<>\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}]/u.test(value))return bad();return value}
function nullableString(value:unknown,max:number):string|null{return value===null?null:str(value,max)}
function enumOf<T extends string>(value:unknown,allowed:readonly T[]):T{if(typeof value!=='string'||!allowed.includes(value as T))return bad();return value as T}
function date(value:unknown):string{if(typeof value!=='string')return bad();const d=new Date(value);if(!Number.isFinite(d.getTime())||d.toISOString()!==value)return bad();return value}
function actor(value:unknown):AuditActor{
  const a=obj(value),kind=enumOf(a.kind,['user','operator','system'] as const),actorId=nullableId(a.id),email=nullableString(a.email,254),display_name=nullableString(a.display_name,100)
  if(kind==='user'?actorId===null:actorId!==null||email!==null||display_name!==null)return bad()
  return {kind,id:actorId,email,display_name}
}
function target(value:unknown,action:AuditAction):AuditRecordTarget{
  const t=obj(value),type=enumOf(t.type,Object.keys(auditTargets) as AuditTarget[])
  if(type!==action.split('.')[0])return bad()
  const targetId=nullableString(t.id,160),label=str(t.label,400),app_key=nullableString(t.app_key,64)
  if((targetId!==null&&!/^[a-z0-9:-]{1,160}$/.test(targetId))||label.length>400||(app_key!==null&&!/^[a-z][a-z0-9-]{1,63}$/.test(app_key)))return bad()
  return {type,id:targetId,label,user_id:nullableId(t.user_id),organization_id:nullableId(t.organization_id),app_key}
}
function changes(value:unknown):AuditChange[]{
  if(!Array.isArray(value)||value.length>Object.keys(auditChanges).length)return bad()
  const seen=new Set<ChangeField>()
  return value.map(input=>{
    const c=obj(input),field=enumOf(c.field,Object.keys(auditChanges) as ChangeField[])
    if(seen.has(field))return bad()
    seen.add(field)
    const hasFrom=Object.hasOwn(c,'from'),hasTo=Object.hasOwn(c,'to')
    if(markers.has(field)){
      if(hasFrom||hasTo||Object.keys(c).length!==1)return bad()
      return {field}
    }
    function parse(v:unknown):ChangeValue{
      if(field==='role'){if(typeof v!=='string'||!roles.has(v))return bad();return v}
      if(typeof v!=='boolean')return bad()
      return v
    }
    if(!hasTo||Object.keys(c).some(key=>key!=='field'&&key!=='from'&&key!=='to'))return bad()
    return {field,...(hasFrom?{from:parse(c.from)}:{}),...(hasTo?{to:parse(c.to)}:{})}
  })
}
function event(value:unknown):AuditEvent {
  const e=obj(value),action=enumOf(e.action,Object.keys(auditActions) as AuditAction[]),outcome=enumOf(e.outcome,['success','failure'] as const)
  const r=obj(e.status),kind=enumOf(r.kind,['http','exit'] as const)
  if(typeof r.code!=='number'||!Number.isSafeInteger(r.code)||(kind==='http'?(r.code<200||r.code>599):(r.code<0||r.code>255)))return bad()
  const a=actor(e.actor),reason=e.reason_code===null?null:enumOf(e.reason_code,Object.keys(reasons))
  if(typeof e.operation!=='string')return bad()
  const exitAllowed=Object.hasOwn(exitOperations,e.operation)?exitOperations[e.operation]:undefined
  if(kind==='http'?!httpOperations[action].includes(e.operation):!(Array.isArray(exitAllowed)?exitAllowed.includes(action):exitAllowed===action))return bad()
  const t=target(e.target,action),c=changes(e.changes)
  const expectedActor=e.operation==='bootstrap-local'?'system':(e.operation.startsWith('operator ')||e.operation.startsWith('sso-operator '))?'operator':'user'
  if(expectedActor!==a.kind)return bad()
  const u=t.user_id,o=t.organization_id,k=t.app_key
  const expectedId={user:u!==null&&o===null&&k===null?String(u):null,organization:o!==null&&u===null&&k===null?String(o):null,application:k!==null&&u===null&&o===null?k:null,membership:o!==null&&u!==null&&k===null?`${o}:${u}`:null,organization_application:o!==null&&u===null&&k!==null?`${o}:${k}`:null,direct_grant:o===null&&u!==null&&k!==null?`${u}:${k}`:null,scoped_grant:o!==null&&u!==null&&k!==null?`${o}:${u}:${k}`:null,sso_binding:o!==null&&u!==null&&(k==='crm'||k==='lms')?`${o}:${u}:${k}`:null,sso_client:u===null&&o===null&&(k==='crm'||k==='lms')?'vsph-'+k:null}[t.type]
  const expectedHttp=action.endsWith('.created')?201:action.endsWith('.updated')?200:204
  const failedLabel={user:'User',organization:'Organization',application:'Application',membership:'Membership',organization_application:'Organization application',direct_grant:'Direct grant',scoped_grant:'Scoped grant',sso_binding:'Product identity binding',sso_client:'SSO client'}[t.type]

  if(outcome==='success'){
    if(reason!==null||t.id===null||t.id!==expectedId||(kind==='http'?a.kind!=='user'||r.code!==expectedHttp:a.kind==='user'||r.code!==0))return bad()
  }else{
    const reasonCodes:Record<number,string[]>={400:['invalid_request'],404:['not_found'],409:['conflict','last_superadmin','self_disable'],503:['unavailable','email_unavailable']}
    if(a.kind!=='user'||kind!=='http'||reason===null||!reasonCodes[r.code]?.includes(reason)||c.length||t.id!==null||t.user_id!==null||t.organization_id!==null||t.app_key!==null||t.label!==failedLabel)return bad()
  }
  return {id:id(e.id),occurred_at:date(e.occurred_at),actor:a,action,operation:e.operation,target:t,changes:c,status:{kind,code:r.code},outcome,reason_code:reason}
}

export async function getAudit(expectedUserId:number,filters:AuditFilters,options:{limit:number;beforeId?:number;asOfId?:number;signal?:AbortSignal}):Promise<AuditPage>{
  if(!Number.isSafeInteger(options.limit)||options.limit<1||options.limit>100)throw new Error('Invalid audit page limit')
  const q=new URLSearchParams({limit:String(options.limit)})
  if(options.beforeId!==undefined){if(options.asOfId===undefined||options.beforeId>options.asOfId)throw new Error('Invalid audit cursor');q.set('before_id',String(id(options.beforeId)))}
  if(options.asOfId!==undefined)q.set('as_of_id',String(id(options.asOfId,true)))
  for(const [key,value] of Object.entries(filters)) if(value!==undefined)q.set(key,String(value))
  const response=await request('/portal-api/manage/audit?'+q.toString(),{signal:options.signal})
  const data=obj(await response.json())
  if(id(data.user_id)!==expectedUserId)throw new PortalActorMismatchError()
  const as_of_id=id(data.as_of_id,true),next_before_id=nullableId(data.next_before_id)
  if(options.asOfId!==undefined&&options.asOfId!==as_of_id)return bad()
  if(!Array.isArray(data.events)||data.events.length>options.limit)return bad()
  const events=data.events.map(event)
  let previous=options.beforeId??(as_of_id+1)
  for(const e of events){
    if(e.id>as_of_id||e.id>=previous)return bad()
    previous=e.id
    // Fail closed on a mismatched filter result, not just a malformed cursor.
    if((filters.action!==undefined&&filters.action!==e.action)||(filters.target_type!==undefined&&filters.target_type!==e.target.type)||(filters.actor_id!==undefined&&filters.actor_id!==e.actor.id)||(filters.status_kind!==undefined&&filters.status_kind!==e.status.kind)||(filters.status_code!==undefined&&filters.status_code!==e.status.code)||(filters.outcome!==undefined&&filters.outcome!==e.outcome))return bad()
  }
  if(next_before_id!==null&&(!events.length||events.length!==options.limit||next_before_id!==events[events.length-1].id))return bad()
  return {user_id:expectedUserId,as_of_id,events,next_before_id}
}
