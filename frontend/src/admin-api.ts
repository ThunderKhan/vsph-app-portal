import { isLaunchDestination, isRegistryKey, PortalActorMismatchError, PortalApiError, request, type PortalRole } from './portal-api'

export type EntityDates = { created_at: string|null; updated_at: string|null }
export type ManagedUser = EntityDates & { id: number; email: string; display_name: string | null; role: PortalRole; active: boolean; must_change_password: boolean }
export type Organization = EntityDates & { id: number; key: string; name: string; enabled: boolean;brand_mark:'vsph'|null }
export type ManagedApp = EntityDates & { key: string; name: string; description: string; launch_path: string | null; enabled: boolean; builtin: boolean }
export type Membership = { organization_id: number; user_id: number }
export type OrganizationApp = { organization_id: number; app_key: string }
export type AppGrant = { user_id: number; app_key: string; organization_id: number | null }
export type ManagementSnapshot = { user_id: number; users: ManagedUser[]; organizations: Organization[]; apps: ManagedApp[]; memberships: Membership[]; organization_apps: OrganizationApp[]; grants: AppGrant[] }

export type BulkStatusAction =
  | {kind:'bulkStatus';target:'organizations';ids:number[];enabled:boolean}
  | {kind:'bulkStatus';target:'apps';keys:string[];enabled:boolean}
  | {kind:'bulkStatus';target:'users';ids:number[];active:boolean}
export type StatusUndo = {target:BulkStatusAction['target'];token:string;expires:number}
export type ManagementAction =
  | {kind:'undoStatus';undo:StatusUndo}
  | BulkStatusAction
  | { kind: 'createUser'; data: { email: string; display_name: string; role: PortalRole;send_invitation?:boolean } }
  | {kind:'resendInvitation';id:number}
  | { kind: 'updateUser'; id: number; data: { display_name?: string | null; role?: PortalRole; active?: boolean } }
  | { kind: 'createOrganization'; data: { key: string; name: string } }
  | { kind: 'updateOrganization'; id: number; data: { name?: string; enabled?: boolean } }
  | { kind: 'createApp'; data: { key: string; name: string; description: string; launch_path: string } }
  | { kind: 'updateApp'; key: string; data: { name?: string; description?: string; launch_path?: string; enabled?: boolean } }
  | { kind: 'membership'; orgId: number; userId: number; add: boolean }
  | { kind: 'organizationApp'; orgId: number; appKey: string; add: boolean }
  | { kind: 'directGrant'; userId: number; appKey: string; add: boolean }
  | { kind: 'organizationGrant'; orgId: number; userId: number; appKey: string; add: boolean }
export type ManagementResult = ( {kind:'bulkStatus';selected_count:number;changed_count:number;unchanged_count:number} | { kind: 'done' } | { kind: 'createdUser'; user: ManagedUser; temporaryPassword: string } | {kind:'invitedUser';user:ManagedUser;invitationStatus:'accepted'|'failed'} | {kind:'invitation';invitationStatus:'accepted'|'failed'} ) & {undo?:StatusUndo}

function record(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Error('Invalid management response')
  return value as Record<string, unknown>
}
function id(value: unknown): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 1) throw new Error('Invalid management response')
  return value
}
function str(value: unknown, max: number, empty = false): string {
  if (typeof value !== 'string' || Array.from(value).length > max || (!empty && !value.trim())) throw new Error('Invalid management response')
  return value
}
function bool(value: unknown): boolean {
  if (typeof value !== 'boolean') throw new Error('Invalid management response')
  return value
}
function parseRole(value: unknown): PortalRole {
  if (value !== 'superadmin' && value !== 'admin' && value !== 'user') throw new Error('Invalid management response')
  return value
}
function key(value: unknown): string {
  if (typeof value !== 'string' || !isRegistryKey(value)) throw new Error('Invalid management response')
  return value
}
function appIdentifier(value: unknown): string {
  return str(value,64)
}
function items<T>(value: unknown, parse: (item: unknown) => T): T[] {
  if (!Array.isArray(value)) throw new Error('Invalid management response')
  return value.map(parse)
}
function timestamp(value:unknown): string|null {
  if(value===null)return null
  if(typeof value!=='string')throw new Error('Invalid management timestamp')
  const parsed=new Date(value)
  if(!Number.isFinite(parsed.getTime())||parsed.toISOString()!==value)throw new Error('Invalid management timestamp')
  return value
}
function entityDates(value:Record<string,unknown>): EntityDates {
  return {created_at:timestamp(value.created_at),updated_at:timestamp(value.updated_at)}
}
function user(value: unknown): ManagedUser {
  const r = record(value)
  return { ...entityDates(r), id: id(r.id), email: str(r.email,254), display_name: r.display_name === null ? null : str(r.display_name,100), role: parseRole(r.role), active: bool(r.active), must_change_password: bool(r.must_change_password) }
}
function organization(value: unknown): Organization {
  const r = record(value)
  if(r.brand_mark!==undefined&&r.brand_mark!==null&&r.brand_mark!=='vsph')throw new Error('Invalid organization brand mark')
  return {...entityDates(r),id:id(r.id),key:key(r.key),name:str(r.name,80),enabled:bool(r.enabled),brand_mark:r.brand_mark==='vsph'?'vsph':null}
}
function app(value: unknown): ManagedApp {
  const r = record(value), k = appIdentifier(r.key), path = r.launch_path === null ? null : str(r.launch_path,200), builtin = bool(r.builtin), enabled = bool(r.enabled)
  if (builtin !== (k === 'crm' || k === 'lms') || (path !== null && !isLaunchDestination(k,path)) || (path === null && builtin)) throw new Error('Invalid management application')
  return {...entityDates(r),key:k,name:str(r.name,80),description:str(r.description,240,true),launch_path:path,enabled,builtin}
}
export async function getManagement(expectedUserId: number, signal?: AbortSignal): Promise<ManagementSnapshot> {
  const response = await request('/portal-api/manage', { signal }), data = record(await response.json())
  if (id(data.user_id) !== expectedUserId) throw new PortalActorMismatchError()
  const users = items(data.users,user), organizations = items(data.organizations,organization), apps = items(data.apps,app)
  const memberships = items(data.memberships,value=>{const r=record(value);return {organization_id:id(r.organization_id),user_id:id(r.user_id)}})
  const organization_apps = items(data.organization_apps,value=>{const r=record(value);return {organization_id:id(r.organization_id),app_key:appIdentifier(r.app_key)}})
  const grants = items(data.grants,value=>{const r=record(value);return {user_id:id(r.user_id),app_key:appIdentifier(r.app_key),organization_id:r.organization_id===null?null:id(r.organization_id)}})
  const u = new Set(users.map(x=>x.id)), o = new Set(organizations.map(x=>x.id)), a = new Set(apps.map(x=>x.key))
  if (u.size!==users.length || o.size!==organizations.length || a.size!==apps.length ||
      !users.some(x=>x.id===expectedUserId && x.active && x.role==='superadmin' && !x.must_change_password) ||
      memberships.some(x=>!u.has(x.user_id)||!o.has(x.organization_id)) || organization_apps.some(x=>!o.has(x.organization_id)||!a.has(x.app_key)) ||
      grants.some(x=>!u.has(x.user_id)||!a.has(x.app_key)||(x.organization_id!==null&&!o.has(x.organization_id)))) throw new Error('Invalid management response')
  return {user_id:expectedUserId,users,organizations,apps,memberships,organization_apps,grants}
}

export async function performManagement(action: ManagementAction, token: string,expectedUserId:number): Promise<ManagementResult> {
  let path: string, method: 'POST' | 'PATCH' | 'PUT' | 'DELETE', data: object | undefined
  const appKey = (value: string) => encodeURIComponent(key(value))
  switch(action.kind) {
    case 'undoStatus': path='/undo-status/'+action.undo.target;method='POST';data={token:action.undo.token};break
    case 'bulkStatus': {
      const records=action.target==='apps'?action.keys.map(key):action.ids.map(id)
      if(records.length<1||records.length>100||new Set<string|number>(records).size!==records.length||records.some(x=>typeof x==='number'&&x>2147483647))throw new Error('Invalid bulk selection')
      path='/bulk-status/'+action.target;method='PATCH'
      data=action.target==='apps'?{keys:records,enabled:action.enabled}:action.target==='organizations'?{ids:records,enabled:action.enabled}:{ids:records,active:action.active}
      break
    }
    case 'createUser': path='/users';method='POST';data=action.data;break
    case 'resendInvitation':path=`/users/${id(action.id)}/invitation`;method='POST';data={};break
    case 'updateUser': path=`/users/${id(action.id)}`;method='PATCH';data=action.data;break
    case 'createOrganization': path='/organizations';method='POST';data=action.data;break
    case 'updateOrganization': path=`/organizations/${id(action.id)}`;method='PATCH';data=action.data;break
    case 'createApp': path='/apps';method='POST';data=action.data;break
    case 'updateApp': path=`/apps/${appKey(action.key)}`;method='PATCH';data=action.data;break
    case 'membership': path=`/organizations/${id(action.orgId)}/members/${id(action.userId)}`;method=action.add?'PUT':'DELETE';break
    case 'organizationApp': path=`/organizations/${id(action.orgId)}/apps/${appKey(action.appKey)}`;method=action.add?'PUT':'DELETE';break
    case 'directGrant': path=`/users/${id(action.userId)}/grants/${appKey(action.appKey)}`;method=action.add?'PUT':'DELETE';break
    case 'organizationGrant': path=`/organizations/${id(action.orgId)}/members/${id(action.userId)}/apps/${appKey(action.appKey)}`;method=action.add?'PUT':'DELETE';break
  }
  const target=action.kind==='bulkStatus'?action.target:
    action.kind==='updateUser'&&action.data.active!==undefined?'users':
    action.kind==='updateApp'&&action.data.enabled!==undefined?'apps':
    action.kind==='updateOrganization'&&action.data.enabled!==undefined?'organizations':null
  const response = await request('/portal-api/manage'+path,{method,headers:{'X-CSRFToken':token,...(target?{Prefer:'return=status-undo'}:{}),...(data?{'Content-Type':'application/json'}:{})},...(data?{body:JSON.stringify(data)}:{})})
  function receipt(result:Record<string,unknown>):{undo?:StatusUndo}{
    if(!target||result.undo===undefined)return {}
    if(id(result.user_id)!==expectedUserId)throw new PortalActorMismatchError()
    const u=record(result.undo),token=str(u.token,256),expiry=Date.parse(str(u.expires_at,32))
    if(!Number.isFinite(expiry))throw new Error('Invalid undo expiry')
    const serverTime=Date.parse(response.headers.get('Date')??'')
    const remaining=Number.isFinite(serverTime)?Math.min(60_000,Math.max(0,expiry-serverTime)):60_000
    return {undo:{token,target,expires:Date.now()+remaining}}
  }
  if(action.kind==='undoStatus'){
    const result=record(await response.json())
    if(id(result.user_id)!==expectedUserId)throw new PortalActorMismatchError()
    if(response.status!==200||result.unchanged_count!==0||id(result.changed_count)!==result.selected_count)throw new Error('Unconfirmed undo')
    return {kind:'done'}
  }
  if(action.kind==='bulkStatus'){
    if(response.status!==200)throw new Error('Unconfirmed bulk update')
    const result=record(await response.json()), selected=action.target==='apps'?action.keys.length:action.ids.length
    if(id(result.user_id)!==expectedUserId)throw new PortalActorMismatchError()
    const count=(value:unknown)=>{if(typeof value!=='number'||!Number.isInteger(value)||value<0||value>selected)throw new Error('Unconfirmed bulk update');return value}
    const selected_count=count(result.selected_count),changed_count=count(result.changed_count),unchanged_count=count(result.unchanged_count)
    if(selected_count!==selected||changed_count+unchanged_count!==selected)throw new Error('Unconfirmed bulk update')
    return {kind:'bulkStatus',selected_count,changed_count,unchanged_count,...receipt(result)}
  }
  if (action.kind==='createUser') {
    if (response.status!==201) throw new Error('Unconfirmed user creation')
    const result=record(await response.json()), created=user(result.user)
    if (!created.must_change_password || !created.active) throw new Error('Invalid newly created user')
    if(action.data.send_invitation===true){
      if(id(result.user_id)!==expectedUserId)throw new PortalActorMismatchError()
      if(Object.hasOwn(result,'temporary_password')||(result.invitation_status!=='accepted'&&result.invitation_status!=='failed'))throw new Error('Unconfirmed invitation')
      return {kind:'invitedUser',user:created,invitationStatus:result.invitation_status}
    }
    // Never expose an untrusted/raw API body or put temporary credentials into
    // global state, logs, URLs, or persistent storage.
    return {kind:'createdUser',user:created,temporaryPassword:str(result.temporary_password,256)}
  }
  if(action.kind==='resendInvitation'){
    if(response.status!==200)throw new Error('Unconfirmed invitation resend')
    const result=record(await response.json())
    if(id(result.user_id)!==expectedUserId)throw new PortalActorMismatchError()
    if(result.invitation_status!=='accepted'&&result.invitation_status!=='failed')throw new Error('Unconfirmed invitation resend')
    return {kind:'invitation',invitationStatus:result.invitation_status}
  }
  if ((method==='POST'&&response.status!==201)||(method==='PATCH'&&response.status!==200)||((method==='PUT'||method==='DELETE')&&response.status!==204)) throw new Error('Unconfirmed management action')
  return {kind:'done',...(target?receipt(record(await response.json())):{})}
}

export function managementError(error: unknown): string {
  if (error instanceof PortalApiError) {
    if(error.code==='email_unavailable')return 'Email invitations aren’t available. Try again when email delivery is configured.'
    if(error.code==='self_disable')return 'Your current account cannot be disabled. Deselect it and try again.'
    if (error.code==='last_superadmin') return 'Keep at least one active super admin who has completed the required password change.'
    if (error.status===409) return 'That entry already exists or changed. Refresh the list and try again.'
    if (error.status===400) return 'Check the entered details and try again.'
    if (error.status===403||error.status===401) return 'Your authorization changed. Sign in again if needed.'
    if (error.status===404) return 'This entry is no longer available. Refresh the list.'
    if (error.status===429) return 'Too many attempts. Wait a moment and try again.'
  }
  return 'Couldn’t complete this action. Refresh the list before trying again.'
}
