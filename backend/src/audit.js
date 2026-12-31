import {validEmail} from "./security.js";
import {plainText,roles} from "./management-policy.js";
import {validKey} from "./registry.js";

const types=["user","organization","application","membership","organization_application","direct_grant","scoped_grant","sso_binding","sso_client"];
const actions=new Set(types.flatMap(type=>type==="sso_client"?["sso_client.updated"]:["user","organization","application","sso_binding"].includes(type)
  ?[`${type}.created`,`${type}.updated`]:[`${type}.added`,`${type}.removed`]));
const operationActions=new Map([
  ...[["users","user"],["organizations","organization"],["apps","application"]].map(([resource,type])=>["POST /portal-api/manage/undo-status/"+resource,[type+".updated"]]),
  ["POST /portal-api/manage/users",["user.created"]],["PATCH /portal-api/manage/users/:id",["user.updated"]],
  ["POST /portal-api/manage/organizations",["organization.created"]],["PATCH /portal-api/manage/organizations/:id",["organization.updated"]],
  ["POST /portal-api/manage/apps",["application.created"]],["PATCH /portal-api/manage/apps/:appKey",["application.updated"]],
  ["PATCH /portal-api/manage/bulk-status/users",["user.updated"]],
  ["PATCH /portal-api/manage/bulk-status/organizations",["organization.updated"]],
  ["PATCH /portal-api/manage/bulk-status/apps",["application.updated"]],
  ["PUT /portal-api/manage/organizations/:orgId/members/:userId",["membership.added"]],
  ["DELETE /portal-api/manage/organizations/:orgId/members/:userId",["membership.removed","scoped_grant.removed"]],
  ["PUT /portal-api/manage/organizations/:orgId/apps/:appKey",["organization_application.added"]],
  ["DELETE /portal-api/manage/organizations/:orgId/apps/:appKey",["organization_application.removed","scoped_grant.removed"]],
  ["PUT /portal-api/manage/users/:userId/grants/:appKey",["direct_grant.added"]],
  ["DELETE /portal-api/manage/users/:userId/grants/:appKey",["direct_grant.removed"]],
  ["PUT /portal-api/manage/organizations/:orgId/members/:userId/apps/:appKey",["scoped_grant.added"]],
  ["DELETE /portal-api/manage/organizations/:orgId/members/:userId/apps/:appKey",["scoped_grant.removed"]],
  ["operator create",["user.created"]],["operator grant",["direct_grant.added"]],["operator revoke",["direct_grant.removed"]],
  ...["set-name","enable","disable","revoke-sessions","change-password"].map(action=>["operator "+action,["user.updated"]]),
  ["operator enable-app",["application.updated"]],["operator disable-app",["application.updated"]],
  ["bootstrap-local",["user.created"]],
  ["sso-operator bind",["sso_binding.created","sso_binding.updated"]],
  ["sso-operator unbind",["sso_binding.updated"]],
  ["sso-operator enable-client",["sso_client.updated"]],
  ["sso-operator disable-client",["sso_client.updated"]]
]);
const reasons=new Map([[400,["invalid_request"]],[404,["not_found"]],[409,["conflict","last_superadmin","self_disable"]],[503,["unavailable","email_unavailable"]]]);
const safeMarker=new Set(["name","description","launch_path","display_name","password","sessions_revoked","cascade_membership","cascade_availability","binding_identity"]);
const typedFields=new Map([["role",v=>roles.has(v)],["active",v=>typeof v==="boolean"],["enabled",v=>typeof v==="boolean"]]);
const maxId=2147483647;
const positive=value=>Number.isSafeInteger(value)&&value>0&&value<=maxId;
const safeEmail=value=>typeof value==="string"&&value.length<=254&&!/[<>\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}]/u.test(value)&&validEmail(value)?value:null;
const safeName=value=>plainText(value,100);
const labelUser=u=>safeEmail(u.email)??`User #${u.id}`;
const labelOrg=o=>validKey(o.key)?o.key:`Organization #${o.id}`;
const labelApp=a=>a.key;

export const actorSnapshot=u=>({kind:"user",id:u.id,email:safeEmail(u.email),display_name:safeName(u.displayName)});
export const operatorActor=Object.freeze({kind:"operator",id:null,email:null,display_name:null});
export const bootstrapActor=Object.freeze({kind:"system",id:null,email:null,display_name:null});

// Record only server-established stable identities, never a submitted label,
// description, route, password, raw body, query, token, or exception.
const target=(type,id,label,{user_id=null,organization_id=null,app_key=null}={})=>
  ({type,id,label,user_id,organization_id,app_key});
export const userTarget=u=>target("user",String(u.id),labelUser(u),{user_id:u.id});
export const orgTarget=o=>target("organization",String(o.id),labelOrg(o),{organization_id:o.id});
export const appTarget=a=>target("application",a.key,labelApp(a),{app_key:a.key});
export const memberTarget=(o,u)=>target("membership",`${o.id}:${u.id}`,`${labelOrg(o)} · ${labelUser(u)}`,{organization_id:o.id,user_id:u.id});
export const orgAppTarget=(o,a)=>target("organization_application",`${o.id}:${a.key}`,`${labelOrg(o)} · ${labelApp(a)}`,{organization_id:o.id,app_key:a.key});
export const directTarget=(u,a)=>target("direct_grant",`${u.id}:${a.key}`,`${labelUser(u)} · ${labelApp(a)}`,{user_id:u.id,app_key:a.key});
export const scopedTarget=(o,u,a)=>target("scoped_grant",`${o.id}:${u.id}:${a.key}`,`${labelOrg(o)} · ${labelUser(u)} · ${labelApp(a)}`,{organization_id:o.id,user_id:u.id,app_key:a.key});
export const ssoBindingTarget=(o,u,a)=>target("sso_binding",`${o.id}:${u.id}:${a.key}`,`${labelOrg(o)} · ${labelUser(u)} · ${labelApp(a)}`,{organization_id:o.id,user_id:u.id,app_key:a.key});
export const ssoClientTarget=client=>target("sso_client",client.clientId,client.clientId,{app_key:client.appKey});
export const failedTarget=type=>target(type,null,{
  user:"User",organization:"Organization",application:"Application",membership:"Membership",
  organization_application:"Organization application",direct_grant:"Direct grant",scoped_grant:"Scoped grant",sso_binding:"Product identity binding",sso_client:"SSO client"
}[type]);

export const auditEvent=(action,target,changes=[])=>({action,target,changes});
const fieldMap={displayName:"display_name",launchPath:"launch_path",name:"name",description:"description",role:"role",active:"active",enabled:"enabled"};
export function auditChanges(current,patch){
  const changes=[];
  for(const [key,field] of Object.entries(fieldMap)){
    if(!Object.hasOwn(patch,key)||current[key]===patch[key])continue;
    changes.push(typedFields.has(field)?{field,from:current[key],to:patch[key]}:{field});
  }
  return changes;
}
function checkChanges(value){
  if(!Array.isArray(value)||value.length>16)throw new Error("Invalid audit changes");
  const seen=new Set();
  return value.map(change=>{
    if(!change||typeof change!=="object")throw new Error("Invalid audit change");
    const {field}=change;
    if(seen.has(field))throw new Error("Duplicate audit field");
    seen.add(field);
    if(safeMarker.has(field)&&Object.keys(change).length===1)return {field};
    const check=typedFields.get(field);
    if(!check||!Object.hasOwn(change,"to")||!check(change.to)||
       Object.keys(change).some(key=>!["field","from","to"].includes(key))||
       (Object.hasOwn(change,"from")&&!check(change.from)))throw new Error("Invalid audit fields");
    return {field,...(Object.hasOwn(change,"from")?{from:change.from}:{}),to:change.to};
  });
}
function expectedTargetId(t){
  const {user_id:u,organization_id:o,app_key:a}=t;
  const shape={
    user:u!==null&&o===null&&a===null?String(u):null,
    organization:o!==null&&u===null&&a===null?String(o):null,
    application:a!==null&&u===null&&o===null?a:null,
    membership:o!==null&&u!==null&&a===null?`${o}:${u}`:null,
    organization_application:o!==null&&u===null&&a!==null?`${o}:${a}`:null,
    direct_grant:o===null&&u!==null&&a!==null?`${u}:${a}`:null,
    scoped_grant:o!==null&&u!==null&&a!==null?`${o}:${u}:${a}`:null,
    sso_binding:o!==null&&u!==null&&["crm","lms"].includes(a)?`${o}:${u}:${a}`:null,
    sso_client:o===null&&u===null&&["crm","lms"].includes(a)?"vsph-"+a:null
  };
  return shape[t.type];
}
function checkEvent(action,operation,t,actor,status,outcome,reason){
  const expectedHttp=action.endsWith(".created")?201:action.endsWith(".updated")?200:204;
  const expectedActor=operation==="bootstrap-local"?"system":(operation.startsWith("operator ")||operation.startsWith("sso-operator "))?"operator":"user";
  if(!actions.has(action)||!operationActions.get(operation)?.includes(action)||!types.includes(t.type)||!action.startsWith(t.type+".")||
     (t.id!==null&&(typeof t.id!=="string"||!/^[a-z0-9:-]{1,160}$/.test(t.id)||expectedTargetId(t)!==t.id))||
     t.user_id!==null&&!positive(t.user_id)||t.organization_id!==null&&!positive(t.organization_id)||
     t.app_key!==null&&!validKey(t.app_key)||typeof t.label!=="string"||t.label.length>400||
     /[<>\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}]/u.test(t.label)||
     actor.kind!==expectedActor||
     (actor.kind==="user"?!positive(actor.id):actor.id!==null||actor.email!==null||actor.display_name!==null)||
     actor.email!==null&&!safeEmail(actor.email)||actor.display_name!==null&&!safeName(actor.display_name)||
     (outcome==="success"
      ?(reason!==null||t.id===null||(actor.kind==="user"?status.kind!=="http"||status.code!==expectedHttp:status.kind!=="exit"||status.code!==0))
      :(outcome!=="failure"||actor.kind!=="user"||status.kind!=="http"||!reasons.get(status.code)?.includes(reason)||
        t.id!==null||t.user_id!==null||t.organization_id!==null||t.app_key!==null||t.label!==failedTarget(t.type).label)))
    throw new Error("Invalid audit event");
}

// All appends hold one database row lock until the same domain transaction
// commits. Allocation is rollback-safe; a later committed ID cannot overtake
// an uncommitted smaller ID. This makes an export's ID watermark stable.
export async function appendAudit(tx,actor,operation,status,events,outcome="success",reason=null){
  if(!events.length)return;
  const records=events.map(event=>{
    const t=event.target;
    checkEvent(event.action,operation,t,actor,status,outcome,reason);
    const changes=checkChanges(event.changes);
    if(outcome==="failure"&&changes.length)throw new Error("Failure cannot claim a change");
    return {actorKind:actor.kind,actorId:actor.id,actorEmail:actor.email,actorDisplayName:actor.display_name,
      action:event.action,operation,targetType:t.type,targetId:t.id,targetLabel:t.label,targetUserId:t.user_id,
      targetOrganizationId:t.organization_id,targetAppKey:t.app_key,changes,
      statusKind:status.kind,statusCode:status.code,outcome,reasonCode:reason};
  });
  const {lastId}=await tx.auditSequence.update({where:{id:1},data:{lastId:{increment:records.length}},select:{lastId:true}});
  if(!positive(lastId)||lastId<records.length)throw new Error("Audit sequence exhausted");
  const start=lastId-records.length+1,occurredAt=new Date();
  const result=await tx.auditEvent.createMany({data:records.map((row,index)=>({...row,id:start+index,occurredAt}))});
  if(result.count!==records.length)throw new Error("Incomplete audit append");
  return {start,lastId};
}

const integerParam=(value,min,max)=>typeof value==="string"&&/^(0|[1-9][0-9]{0,9})$/.test(value)&&
  Number(value)>=min&&Number(value)<=max?Number(value):null;
export function auditQuery(originalUrl){
  if(typeof originalUrl!=="string"||originalUrl.length>1024)return null;
  let params;
  try{params=new URL(originalUrl,"http://portal.invalid").searchParams;}catch{return null;}
  const allowed=new Set(["limit","before_id","as_of_id","action","target_type","actor_id","status_kind","status_code","outcome"]);
  const seen=new Set();
  for(const [key] of params){if(!allowed.has(key)||seen.has(key))return null;seen.add(key);}
  const integer=(key,min,max)=>params.has(key)?integerParam(params.get(key),min,max):undefined;
  const limit=integer("limit",1,100)??(params.has("limit")?null:25);
  const before=integer("before_id",1,maxId),asOf=integer("as_of_id",0,maxId),actorId=integer("actor_id",1,maxId),statusCode=integer("status_code",0,599);
  if([limit,before,asOf,actorId,statusCode].includes(null)||
     before!==undefined&&(asOf===undefined||before>asOf))return null;
  const action=params.get("action"),type=params.get("target_type"),kind=params.get("status_kind"),outcome=params.get("outcome");
  if(action!==null&&!actions.has(action)||type!==null&&!types.includes(type)||
     kind!==null&&!["http","exit"].includes(kind)||outcome!==null&&!["success","failure"].includes(outcome)||
     statusCode!==undefined&&(kind==="exit"&&statusCode>255||kind==="http"&&statusCode<200))return null;
  const filters={...(action===null?{}:{action}),...(type===null?{}:{targetType:type}),...(actorId===undefined?{}:{actorId}),
    ...(kind===null?{}:{statusKind:kind}),...(statusCode===undefined?{}:{statusCode}),...(outcome===null?{}:{outcome})};
  return {limit,before,asOf,filters};
}
function eventDto(row){
  const actor={kind:row.actorKind,id:row.actorId,email:row.actorEmail,display_name:row.actorDisplayName};
  const t=target(row.targetType,row.targetId,row.targetLabel,{user_id:row.targetUserId,organization_id:row.targetOrganizationId,app_key:row.targetAppKey});
  const status={kind:row.statusKind,code:row.statusCode};
  checkEvent(row.action,row.operation,t,actor,status,row.outcome,row.reasonCode);
  const changes=checkChanges(row.changes);
  if(row.outcome==="failure"&&changes.length)throw new Error("Failure cannot claim a change");
  return {id:row.id,occurred_at:row.occurredAt.toISOString(),actor,action:row.action,operation:row.operation,target:t,
    changes,status,outcome:row.outcome,reason_code:row.reasonCode};
}
export async function auditPage(tx,actor,query){
  const {lastId}=await tx.auditSequence.findUniqueOrThrow({where:{id:1},select:{lastId:true}});
  const asOf=query.asOf??lastId;
  if(asOf>lastId)return null;
  const rows=await tx.auditEvent.findMany({where:{...query.filters,id:{lte:asOf,...(query.before===undefined?{}:{lt:query.before})}},
    orderBy:{id:"desc"},take:query.limit+1});
  const events=rows.slice(0,query.limit).map(eventDto);
  return {user_id:actor.id,as_of_id:asOf,events,next_before_id:rows.length>query.limit?events.at(-1).id:null};
}
