import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { PlusIcon } from '@phosphor-icons/react/Plus'
import { XIcon } from '@phosphor-icons/react/X'
import { ArrowLeftIcon } from '@phosphor-icons/react/ArrowLeft'
import { CopyIcon } from '@phosphor-icons/react/Copy'
import { EyeIcon } from '@phosphor-icons/react/Eye'
import { EyeSlashIcon } from '@phosphor-icons/react/EyeSlash'
import { SquaresFourIcon } from '@phosphor-icons/react/SquaresFour'
import AccountAvatar from './SharedAccountAvatar'
import OrganizationMark from './OrganizationMark'
import { getManagement, managementError, performManagement, type ManagedApp, type ManagedUser, type ManagementAction, type ManagementResult, type ManagementSnapshot, type Organization } from './admin-api'
import { getSession, isDynamicAppKey, isLaunchDestination, isRegistryKey, PortalActorMismatchError, PortalApiError, type AuthenticatedSession, type PortalRole, type PortalSession } from './portal-api'
import { adminUserId, adminUserRoute, type AdminRoute } from './portal-routes'
const roleNames: Record<PortalRole,string> = {superadmin:'Super admin',admin:'Admin',user:'User'}
function sameLease(first:AuthenticatedSession, second:PortalSession): second is AuthenticatedSession {
  return second.authenticated && second.user.role==='superadmin' && !second.user.must_change_password &&
    first.user.id===second.user.id && first.csrf_token===second.csrf_token && first.user.role===second.user.role
}
function identity(user:ManagedUser) { return user.display_name ?? user.email }
function AccountIdentity({user,children}: {user:ManagedUser;children:ReactNode}) {
  return <div className="admin-identity admin-account-identity"><AccountAvatar userId={user.id}/><div className="admin-identity-text">{children}</div></div>
}
function OrganizationIdentity({org,children}: {org:Organization;children:ReactNode}) {
  return <div className="admin-identity admin-organization-identity"><OrganizationMark organizationId={org.id}/><div className="admin-identity-text">{children}</div></div>
}

function Status({enabled,label}: {enabled:boolean;label?:string}) { return <span className={`admin-status ${enabled?'admin-status-active':'admin-status-inactive'}`}><span aria-hidden="true"/>{label ?? (enabled?'Active':'Disabled')}</span> }
function AppMark({app}: {app:ManagedApp}) { return app.key==='crm'||app.key==='lms' ? <img src={`/branding/vsph-${app.key}-app.svg`} className="admin-app-mark" width="28" height="28" alt=""/> : <span className="admin-app-mark admin-app-mark-neutral"><SquaresFourIcon aria-hidden="true" size={22}/></span> }
function ActionButton({children,onClick,disabled=false,danger=false,label}: {children:ReactNode;onClick:()=>void;disabled?:boolean;danger?:boolean;label?:string}) {
  return <button type="button" className={danger?'admin-link-action admin-danger-text':'admin-link-action'} onClick={onClick} disabled={disabled} aria-label={label}>{children}</button>
}
function PageHeader({title,description,action,actionLabel,disabled}: {title:string;description?:string;action?:()=>void;actionLabel?:string;disabled:boolean}) {
  return <div className="admin-page-header"><div><h1 id="administration-heading" tabIndex={-1}>{title}</h1>{description&&<p>{description}</p>}</div>{action && <button className="admin-primary" type="button" disabled={disabled} onClick={action}><PlusIcon aria-hidden="true"/>{actionLabel}</button>}</div>
}
function Table({caption,headings,children}: {caption:string;headings:string[];children:ReactNode}) {
  const hint=useId()
  return <><p className="admin-table-hint admin-help" id={hint}>Scroll sideways to see all columns.</p><div className="admin-table-wrap" role="region" aria-label={caption} aria-describedby={hint} tabIndex={0}><table><caption className="admin-sr-only">{caption}</caption><thead><tr>{headings.map(h=><th key={h} scope="col">{h}</th>)}</tr></thead><tbody>{children}</tbody></table></div></>
}
function Empty({children}: {children:ReactNode}) { return <div className="admin-empty"><p>{children}</p></div> }

type EntityForm = {kind:'organization';entity?:Organization}|{kind:'application';entity?:ManagedApp}|{kind:'user';entity?:ManagedUser}
type Confirmation = {kind:'confirm';title:string;description:string;button:string;action:ManagementAction;success:string;danger?:boolean}
type Credential = {kind:'credential';user:ManagedUser;temporaryPassword:string}
type Modal = EntityForm|Confirmation|Credential
type DialogState = { route:AdminRoute; modal:Modal }
type ConfirmAction = (confirmation:Omit<Confirmation,'kind'>)=>void
type RunAction = (action:ManagementAction,success:string,close?:boolean)=>Promise<void>

function Dialog({title,children,busy,close}: {title:string;children:ReactNode;busy:boolean;close:()=>void}) {
  const ref=useRef<HTMLDialogElement>(null), heading=useId()
  useEffect(()=>{
    const dialog=ref.current, opener=document.activeElement instanceof HTMLElement?document.activeElement:null
    if(dialog && !dialog.open) dialog.showModal()
    return ()=>{if(dialog?.open)dialog.close();if(opener?.isConnected)opener.focus();else document.getElementById("administration-heading")?.focus()}
  },[])
  return <dialog className="admin-dialog" ref={ref} aria-labelledby={heading} onCancel={event=>{event.preventDefault();if(!busy)close()}}>
    <div className="admin-dialog-header"><h2 id={heading}>{title}</h2><button type="button" className="admin-icon-button" onClick={close} disabled={busy} aria-label="Close dialog"><XIcon aria-hidden="true"/></button></div>{children}
  </dialog>
}

function Field({name,label,defaultValue='',type='text',required=false,help,error,immutable=false,multiline=false}: {name:string;label:string;defaultValue?:string;type?:string;required?:boolean;help?:string;error?:string;immutable?:boolean;multiline?:boolean}) {
  const fieldId=useId(), description=[help?fieldId+'-help':null,error?fieldId+'-error':null].filter(Boolean).join(' ')||undefined
  const props={id:fieldId,name,defaultValue,required,readOnly:immutable, 'aria-invalid':Boolean(error),'aria-describedby':description}
  return <div className="admin-field"><label htmlFor={fieldId}>{label}</label>{multiline?<textarea {...props} rows={3}/>:<input {...props} type={type} autoComplete={type==='email'?'email':'off'} spellCheck={name!=='key'&&name!=='launch_path'}/>}
    {help && <p id={fieldId+'-help'} className="admin-help">{help}</p>}{error && <p id={fieldId+'-error'} className="admin-error" role="alert">{error}</p>}
  </div>
}
function validText(s:string,limit:number) { return Array.from(s.normalize("NFC")).length<=limit && !/[<>\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}]/u.test(s) }
function validName(s:string,limit:number) { return s.length>0 && /\p{L}/u.test(s) && validText(s,limit) }

function EntityEdit({modal,busy,error,close,run,currentId}: {modal:EntityForm;busy:boolean;error:string|null;close:()=>void;run:RunAction;currentId:number}) {
  const [errors,setErrors]=useState<Record<string,string>>({})
  const editing=!!modal.entity
  const title=modal.kind==='organization'?(editing?'Edit organization':'Add organization'):modal.kind==='application'?(editing?'Edit app':'Add app'):(editing?'Edit user':'Create user')
  const existingUser=modal.kind==='user'?modal.entity:undefined
  const existingOrg=modal.kind==='organization'?modal.entity:undefined
  const existingApp=modal.kind==='application'?modal.entity:undefined
  const [role,setRole]=useState<PortalRole>(existingUser?.role??'user')
  const [appKey,setAppKey]=useState(existingApp?.key??'')
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form=event.currentTarget, data=new FormData(form), value=(name:string)=>String(data.get(name)??'').trim()
    const invalid:Record<string,string>={}
    let action:ManagementAction, success:string
    if (modal.kind==='organization') {
      const key=value('key'),name=value('name')
      if(!editing&&!isRegistryKey(key))invalid.key='Use 2–64 lowercase letters, numbers or hyphens, starting with a letter.'
      if(!validName(name,80))invalid.name='Enter a name containing a letter (up to 80 characters).'
      action=existingOrg?{kind:'updateOrganization',id:existingOrg.id,data:{name}}:{kind:'createOrganization',data:{key,name}}
      success=editing?'Organization updated.':'Organization added.'
    } else if (modal.kind==='application') {
      const key=existingApp?.key??value('key'), name=value('name'), description=value('description'), launch_path=value('launch_path')
      if(!isDynamicAppKey(key))invalid.key='Use a unique, non-reserved lowercase key (2–64 characters).'
      if(!validName(name,80))invalid.name='Enter a name containing a letter (up to 80 characters).'
      if(!validText(description,240))invalid.description='Use plain text, up to 240 characters.'
      if(!isLaunchDestination(key,launch_path))invalid.launch_path='Use a safe portal path starting with the app key and ending in /login.'
      action=existingApp?{kind:'updateApp',key:existingApp.key,data:{name,description,launch_path}}:{kind:'createApp',data:{key,name,description,launch_path}}
      success=editing?'Application updated.':'Application added. Enable it when its entry path is ready.'
    } else {
      const email=value('email'), name=value('display_name')
      if(!editing&&(!email||email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)))invalid.email='Enter a valid email address.'
      if((!editing||name)&&!validName(name,100))invalid.display_name='Enter a name containing a letter (up to 100 characters).'
      if(existingUser) {
        action={kind:'updateUser',id:existingUser.id,data:{display_name:name||null,...(existingUser.id!==currentId?{role}:{})}}
      } else action={kind:'createUser',data:{email,display_name:name,role}}
      success=editing?'User updated.':'User created.'
    }
    if(Object.keys(invalid).length) {
      setErrors(invalid)
      const first=form.elements.namedItem(Object.keys(invalid)[0])
      if(first instanceof HTMLElement)first.focus()
      return
    }
    setErrors({});await run(action,success,true)
  }
  return <Dialog title={title} busy={busy} close={close}><form onSubmit={submit} className="admin-dialog-form" noValidate><fieldset disabled={busy} className="admin-form-fields">
    {modal.kind==='organization' ? <>
      <Field name="key" label="Organization key" defaultValue={existingOrg?.key} required immutable={editing} help={editing?'The organization key cannot be changed.':'Lowercase letters, numbers and hyphens. This key cannot be changed later.'} error={errors.key}/>
      <Field name="name" label="Organization name" defaultValue={existingOrg?.name} required error={errors.name}/>
    </> : modal.kind==='application' ? <>
      <div className="admin-field"><label htmlFor="registry-app-key">App key</label><input id="registry-app-key" name="key" value={appKey} onChange={event=>setAppKey(event.target.value)} required readOnly={editing} aria-invalid={Boolean(errors.key)} aria-describedby="app-key-help"/><p id="app-key-help" className={errors.key?'admin-error':'admin-help'}>{errors.key??(editing?'The app key cannot be changed.':'Lowercase letters, numbers and hyphens. This key cannot be changed later.')}</p></div>
      <Field name="name" label="App name" defaultValue={existingApp?.name} required error={errors.name}/>
      <Field name="description" label="Description (optional)" defaultValue={existingApp?.description} multiline help="Shown on the app card." error={errors.description}/>
      <Field name="launch_path" label="Portal entry path" defaultValue={existingApp?.launch_path??''} required help={`Use a path such as /${isDynamicAppKey(appKey)?appKey:'reports'}/login. It must begin with the app key and end with /login.`} error={errors.launch_path}/>
      {!editing&&<p className="admin-inline-note">New apps start disabled. Adding an app does not deploy it or create a separate product login.</p>}
    </> : <>
      <Field name="email" label="Email" type="email" defaultValue={existingUser?.email} required immutable={editing} error={errors.email}/>
      <Field name="display_name" label={editing?'Display name (optional)':'Display name'} defaultValue={existingUser?.display_name??''} required={!editing} error={errors.display_name}/>
      <div className="admin-field"><label htmlFor="managed-role">Portal role</label><select id="managed-role" value={role} onChange={e=>setRole(e.target.value as PortalRole)} disabled={busy||existingUser?.id===currentId}><option value="user">User</option><option value="admin">Admin</option><option value="superadmin">Super admin</option></select><p className="admin-help">{role==='superadmin'?'Super admins can manage all portal organizations, users and applications, and access every enabled app.':'Users and admins access only explicitly granted applications.'}</p>{existingUser&&existingUser.role!==role&&<p className="admin-inline-note">Changing this role signs the user out. The selected role’s permissions apply on sign-in.</p>}</div>
      {!editing&&<p className="admin-inline-note">A temporary password is generated on creation. The account holder must change it before using the portal. No email is sent. Open Manage access for the new user to assign apps.</p>}
    </>}
    </fieldset>{error&&<p className="admin-error" role="alert">{error}</p>}
    <div className="admin-dialog-actions"><button type="button" className="admin-secondary" disabled={busy} onClick={close}>Cancel</button><button type="submit" className="admin-primary" disabled={busy}>{busy?'Saving…':editing?'Save changes':title}</button></div>
  </form></Dialog>
}

function CredentialResult({modal,close}: {modal:Credential;close:()=>void}) {
  const [show,setShow]=useState(false),[copyStatus,setCopyStatus]=useState('')
  useEffect(()=>{
    function hidden(){if(document.visibilityState==='hidden')close()}
    document.addEventListener('visibilitychange',hidden)
    window.addEventListener('pagehide',close)
    return ()=>{document.removeEventListener('visibilitychange',hidden);window.removeEventListener('pagehide',close)}
  },[close])
  async function copy() {
    try {await navigator.clipboard.writeText(modal.temporaryPassword);setCopyStatus('Copied.')}
    catch {setShow(true);setCopyStatus('Couldn’t copy automatically. Select and copy the password.')}
  }
  return <Dialog title="User created" busy={false} close={close}>
    <p className="admin-inline-note">Shown only once. Share this temporary password securely with the account holder. They must change it before using the portal. No email has been sent.</p>
    <div className="admin-field"><label htmlFor="created-email">Email</label><input id="created-email" readOnly value={modal.user.email}/></div>
    <div className="admin-field"><label htmlFor="temporary-password">Temporary password</label><div className="admin-password-input"><input id="temporary-password" value={modal.temporaryPassword} readOnly autoComplete="off" type={show?'text':'password'}/><button type="button" className="admin-reveal" aria-pressed={show} aria-controls="temporary-password" aria-label={show?'Hide temporary password':'Show temporary password'} onClick={()=>setShow(value=>!value)}>{show?<EyeSlashIcon aria-hidden="true"/>:<EyeIcon aria-hidden="true"/>}</button></div></div>
    <button className="admin-secondary" type="button" onClick={()=>void copy()}><CopyIcon aria-hidden="true"/> Copy temporary password</button>
    <p className="admin-help" role="status">{copyStatus}</p>
    <div className="admin-dialog-actions"><button type="button" className="admin-primary" onClick={close}>Done</button></div>
  </Dialog>
}

function AddAssociation({label,options,button,disabled,add}: {label:string;options:{value:string;text:string}[];button:string;disabled:boolean;add:(value:string)=>void}) {
  const field=useId(), [selected,setSelected]=useState('')
  const valid=options.some(o=>o.value===selected)
  return <form className="admin-association-add" onSubmit={e=>{e.preventDefault();if(valid&&!disabled)add(selected)}}>
    <div className="admin-field"><label htmlFor={field}>{label}</label><select id={field} value={valid?selected:''} disabled={disabled||!options.length} onChange={e=>setSelected(e.target.value)}><option value="">{options.length?'Select an option':'No eligible options'}</option>{options.map(o=><option key={o.value} value={o.value}>{o.text}</option>)}</select></div>
    <button type="submit" className="admin-secondary" disabled={disabled||!valid}><PlusIcon aria-hidden="true"/>{button}</button>
  </form>
}
function AssociationList({children,empty}: {children:ReactNode[];empty:string}) {
  return children.length?<ul className="admin-association-list">{children}</ul>:<p className="admin-help">{empty}</p>
}

function OrganizationDetail({org,data,disabled,run,confirm,close}: {org:Organization;data:ManagementSnapshot;disabled:boolean;run:RunAction;confirm:ConfirmAction;close:()=>void}) {
  const members=data.users.filter(u=>data.memberships.some(m=>m.organization_id===org.id&&m.user_id===u.id))
  const available=data.apps.filter(a=>data.organization_apps.some(link=>link.organization_id===org.id&&link.app_key===a.key))
  return <section className="admin-detail" aria-label={`${org.name} organization resources`}>
    <div className="admin-detail-heading"><OrganizationIdentity org={org}><h2>{org.name} — members and apps</h2></OrganizationIdentity><ActionButton onClick={close}>Close details</ActionButton></div>
    <p className="admin-help">Membership and app availability do not grant access. Grant access from the user’s Manage access page.</p>
    <div className="admin-detail-grid">
      <div><h3>Members</h3><AssociationList empty="No members added.">{members.map(u=><li key={u.id}><AccountIdentity user={u}><span>{identity(u)} {!u.active&&<small> (Disabled)</small>}</span></AccountIdentity><ActionButton danger disabled={disabled} label={`Remove ${identity(u)}`} onClick={()=>confirm({title:'Remove member?',description:`Remove ${identity(u)} from ${org.name}? This also permanently removes that member’s organization-scoped grants here; direct grants remain.`,button:'Remove member',action:{kind:'membership',orgId:org.id,userId:u.id,add:false},success:'Membership removed.',danger:true})}>Remove</ActionButton></li>)}</AssociationList>
      <AddAssociation label="Add a member" button="Add member" disabled={disabled||!org.enabled} options={data.users.filter(u=>u.active&&!members.some(m=>m.id===u.id)).map(u=>({value:String(u.id),text:identity(u)}))} add={value=>void run({kind:'membership',orgId:org.id,userId:Number(value),add:true},'Member added.')}/></div>
      <div><h3>Available apps</h3><AssociationList empty="No apps made available.">{available.map(a=><li key={a.key}><span>{a.name}<small>{a.enabled?'':' (Disabled)'}</small></span><ActionButton danger disabled={disabled||!isRegistryKey(a.key)} label={`Remove availability of ${a.name}`} onClick={()=>confirm({title:'Remove app availability?',description:`Remove ${a.name} from ${org.name}? This permanently removes scoped grants for this organization and app. Direct or other organization grants remain.`,button:'Remove availability',action:{kind:'organizationApp',orgId:org.id,appKey:a.key,add:false},success:'App availability removed.',danger:true})}>Remove</ActionButton></li>)}</AssociationList>
      <AddAssociation label="Make an app available" button="Add app" disabled={disabled||!org.enabled} options={data.apps.filter(a=>isRegistryKey(a.key)&&a.launch_path!==null&&!available.some(v=>v.key===a.key)).map(a=>({value:a.key,text:a.name+(a.enabled?'':' (Disabled)')}))} add={value=>void run({kind:'organizationApp',orgId:org.id,appKey:value,add:true},'App made available. No access granted yet.')}/></div>
    </div>
  </section>
}

function UserAccess({data,user,disabled,run,confirm}: {data:ManagementSnapshot;user:ManagedUser;disabled:boolean;run:RunAction;confirm:ConfirmAction}) {
  const memberships=data.organizations.filter(o=>data.memberships.some(m=>m.user_id===user.id&&m.organization_id===o.id))
  const direct=data.grants.filter(g=>g.user_id===user.id&&g.organization_id===null)
  const scoped=data.grants.filter(g=>g.user_id===user.id&&g.organization_id!==null)
  const eligible=memberships.flatMap(o=>o.enabled?data.apps.filter(a=>a.enabled&&a.launch_path!==null&&data.organization_apps.some(link=>link.organization_id===o.id&&link.app_key===a.key)&&!scoped.some(g=>g.organization_id===o.id&&g.app_key===a.key)).map(a=>({value:`${o.id}:${a.key}`,text:`${a.name} — ${o.name}`})) :[])
  const grantsEnabled=user.active&&user.role!=='superadmin'
  return <section className="admin-detail admin-user-detail" aria-label="Account access">
      <div className="admin-detail-heading"><AccountIdentity user={user}><h2>{identity(user)}</h2><p className="admin-help">{user.display_name ? `${user.email} · ${roleNames[user.role]}` : roleNames[user.role]}</p></AccountIdentity><Status enabled={user.active&&!user.must_change_password} label={!user.active?'Disabled':user.must_change_password?'Password change required':'Active'}/></div>
      <p className="admin-help">{!user.active?'No portal access while disabled. Configured grants remain.':user.must_change_password?'The account holder must change their temporary password before accessing any apps. You can configure grants now.':user.role==='superadmin'?'Super admins can access every enabled app. Stored grants do not limit that access.':'Access requires a direct grant or an explicit organization grant. Membership alone is not access.'}</p>
      <div className="admin-detail-grid">
        <div><h3>Organization memberships</h3><AssociationList empty="No organization memberships.">{memberships.map(o=><li key={o.id}><OrganizationIdentity org={o}><span>{o.name}{!o.enabled&&<small> (Disabled)</small>}</span></OrganizationIdentity><ActionButton danger disabled={disabled} label={`Remove membership in ${o.name}`} onClick={()=>confirm({title:'Remove membership?',description:`Remove ${identity(user)} from ${o.name}? Their organization grants here will be permanently removed. Other grants remain.`,button:'Remove membership',action:{kind:'membership',orgId:o.id,userId:user.id,add:false},success:'Membership removed.',danger:true})}>Remove</ActionButton></li>)}</AssociationList>
        <AddAssociation label="Organization" button="Add membership" disabled={disabled||!user.active} options={data.organizations.filter(o=>o.enabled&&!memberships.some(m=>m.id===o.id)).map(o=>({value:String(o.id),text:o.name}))} add={value=>void run({kind:'membership',orgId:Number(value),userId:user.id,add:true},'Membership added. No app access granted yet.')}/></div>
        <div><h3>Direct app access</h3><AssociationList empty="No direct app grants.">{direct.map(g=>{const a=data.apps.find(x=>x.key===g.app_key)!;return <li key={g.app_key}><span>{a.name}{!a.enabled&&<small> (Disabled)</small>}</span><ActionButton danger disabled={disabled||!isRegistryKey(a.key)} label={`Revoke direct access to ${a.name}`} onClick={()=>confirm({title:'Revoke direct access?',description:`Remove the direct grant for ${a.name} from ${identity(user)}. An organization grant or super admin role may still allow access.`,button:'Revoke grant',action:{kind:'directGrant',userId:user.id,appKey:g.app_key,add:false},success:'Direct grant revoked.',danger:true})}>Revoke</ActionButton></li>})}</AssociationList>
        <AddAssociation label="App" button="Grant direct access" disabled={disabled||!grantsEnabled} options={data.apps.filter(a=>a.enabled&&a.launch_path!==null&&!direct.some(g=>g.app_key===a.key)).map(a=>({value:a.key,text:a.name}))} add={value=>void run({kind:'directGrant',appKey:value,userId:user.id,add:true},'Direct access granted.')}/></div>
        <div className="admin-detail-wide"><h3>Organization app access</h3><p className="admin-help">Add a membership and make an app available in that organization before granting access.</p><AssociationList empty="No organization-scoped app grants.">{scoped.map(g=>{const a=data.apps.find(x=>x.key===g.app_key)!;const o=data.organizations.find(x=>x.id===g.organization_id)!;return <li key={`${o.id}:${a.key}`}><span>{a.name} <small>through {o.name}{!o.enabled||!a.enabled?' (Disabled)':''}</small></span><ActionButton danger disabled={disabled||!isRegistryKey(a.key)} label={`Revoke ${a.name} through ${o.name}`} onClick={()=>confirm({title:'Revoke organization grant?',description:`Remove ${identity(user)}’s access to ${a.name} through ${o.name}. Any other direct or organization grant remains.`,button:'Revoke grant',action:{kind:'organizationGrant',orgId:o.id,userId:user.id,appKey:a.key,add:false},success:'Organization grant revoked.',danger:true})}>Revoke</ActionButton></li>})}</AssociationList>
        <AddAssociation label="Organization and app" button="Grant app access" disabled={disabled||!grantsEnabled} options={eligible} add={value=>{const [org,appKey]=value.split(':');void run({kind:'organizationGrant',orgId:Number(org),userId:user.id,appKey,add:true},'Organization app access granted.')}}/></div>
      </div>
    </section>
}

export default function Administration({session,route,navigate,refreshSession,reloadCatalog}: {session:AuthenticatedSession;route:AdminRoute;navigate:(route:AdminRoute)=>void;refreshSession:()=>void;reloadCatalog:()=>void}) {
  const [state,setState]=useState<{kind:'loading'}|{kind:'error'}|{kind:'ready';data:ManagementSnapshot}>({kind:'loading'})
  const [revision,setRevision]=useState(0), [busy,setBusy]=useState(false),[error,setError]=useState<string|null>(null),[notice,setNotice]=useState<string|null>(null)
  const [dialog,setDialog]=useState<DialogState|null>(null), [orgId,setOrgId]=useState<number|null>(null)
  const lock=useRef(false), routeEpoch=useRef(0)
  useLayoutEffect(()=>{routeEpoch.current++;setDialog(null);setError(null);setNotice(null);return()=>{routeEpoch.current++}},[route])
  useEffect(()=>{const hide=()=>{routeEpoch.current++;setDialog(null)};const visibility=()=>{if(document.visibilityState==="hidden")hide()};document.addEventListener("visibilitychange",visibility);window.addEventListener("pagehide",hide);return()=>{document.removeEventListener("visibilitychange",visibility);window.removeEventListener("pagehide",hide)}},[])
  const reload=useCallback(()=>{setState({kind:'loading'});setRevision(x=>x+1)},[])
  useEffect(()=>{
    const controller=new AbortController()
    if(session.user.role!=='superadmin'||session.user.must_change_password){refreshSession();return()=>controller.abort()}
    void (async()=>{
      const data=await getManagement(session.user.id,controller.signal)
      const current=await getSession(controller.signal)
      if(controller.signal.aborted)return
      if(!sameLease(session,current)){refreshSession();return}
      setState({kind:'ready',data})
    })().catch(async err=>{
      if(controller.signal.aborted)return
      setState({kind:'error'})
      if(err instanceof PortalApiError&&(err.status===401||err.status===403))refreshSession()
      else if(err instanceof PortalActorMismatchError){
        try{const current=await getSession(controller.signal);if(!controller.signal.aborted&&!sameLease(session,current))refreshSession()}catch{/* Retry remains available. */}
      }
    })
    return()=>controller.abort()
  },[session,revision,refreshSession])
  const close=useCallback(()=>{if(!lock.current){setDialog(null);setError(null)}},[])
  function open(modal:Modal){if(!lock.current){setError(null);setNotice(null);setDialog({route,modal})}}
  const confirm:ConfirmAction=confirmation=>open({kind:'confirm',...confirmation})
  async function run(action:ManagementAction,success:string,closeOnDone=false){
    if(lock.current)return
    const epoch=routeEpoch.current;lock.current=true;setBusy(true);setError(null);setNotice(null)
    try{
      const current=await getSession()
      if(!sameLease(session,current)){refreshSession();return}
      const result:ManagementResult=await performManagement(action,current.csrf_token)
      const confirmed=await getSession()
      if(!sameLease(session,confirmed)){refreshSession();return}
      // Do not retain or reveal a temporary password after navigation or an
      // account/lease change, even if the server creation completed.
      reloadCatalog()
      if(routeEpoch.current!==epoch||document.visibilityState!=="visible"){reload();return}
      if(result.kind==='createdUser'){setDialog({route,modal:{kind:'credential',user:result.user,temporaryPassword:result.temporaryPassword}})}
      else if(closeOnDone)setDialog(null)
      setNotice(success);reload()
    }catch(err){
      if(err instanceof PortalApiError&&(err.status===401||err.status===403))refreshSession()
      else if(routeEpoch.current===epoch)setError(managementError(err))
    }finally{lock.current=false;setBusy(false)}
  }
  const visibleDialog=dialog?.route===route?dialog.modal:null
  const ready=state.kind==='ready'?state.data:null
  const selectedUserId=adminUserId(route)
  const selectedUser=selectedUserId===null?undefined:ready?.users.find(u=>u.id===selectedUserId)
  return <section className="portal-admin" aria-labelledby="administration-heading">
    {selectedUserId!==null&&<a className="admin-back-link" href="/admin/users" onClick={event=>{if(event.button===0&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey){event.preventDefault();navigate('/admin/users')}}}><ArrowLeftIcon aria-hidden="true" size={18}/> Back to users</a>}
    {route==='/admin'?<PageHeader title="Organizations" description="Groups for portal membership and application availability." action={()=>open({kind:'organization'})} actionLabel="Add organization" disabled={busy||!ready}/>
      :route==='/admin/applications'?<PageHeader title="Applications" description="Register portal entry paths and control launch availability. This does not deploy a product." action={()=>open({kind:'application'})} actionLabel="Add app" disabled={busy||!ready}/>
      :route==='/admin/users'?<PageHeader title="Users" description="Create portal login credentials and manage account roles." action={()=>open({kind:'user'})} actionLabel="Create user" disabled={busy||!ready}/>
      :<PageHeader title="User access" disabled={busy||!ready}/>}

    {notice&&<p className="admin-notice" role="status">{notice}</p>}
    {error&&!visibleDialog&&<p className="admin-error admin-notice" role="alert">{error}</p>}
    {state.kind==='loading'&&<p className="admin-loading" role="status">Loading administration…</p>}
    {state.kind==='error'&&<div className="admin-empty" role="alert"><p>Couldn’t load administration.</p><button className="admin-secondary" type="button" onClick={reload}>Try again</button></div>}
    {ready&&route==='/admin'&&<>
      {ready.organizations.length?<Table caption="Organizations" headings={['Organization','Members','Available apps','Status','Actions']}>{ready.organizations.map(o=><tr key={o.id}><td><OrganizationIdentity org={o}><strong>{o.name}</strong><small>{o.key}</small></OrganizationIdentity></td><td>{ready.memberships.filter(m=>m.organization_id===o.id).length}</td><td>{ready.organization_apps.filter(a=>a.organization_id===o.id).length}</td><td><Status enabled={o.enabled}/></td><td className="admin-row-actions"><ActionButton disabled={busy} label={`Manage ${o.name}`} onClick={()=>setOrgId(o.id)}>Manage</ActionButton><ActionButton disabled={busy} label={`Edit ${o.name}`} onClick={()=>open({kind:'organization',entity:o})}>Edit</ActionButton>
      <ActionButton danger={o.enabled} disabled={busy} label={`${o.enabled?'Disable':'Enable'} ${o.name}`} onClick={()=>confirm({title:o.enabled?'Disable organization?':'Enable organization?',description:o.enabled?`Disable ${o.name}? Organization-scoped access becomes inactive until reenabled. Direct or other organization grants remain.`:`Enable ${o.name}? Retained organization memberships, availability and grants become eligible again if the user and app are active.`,button:o.enabled?'Disable':'Enable',action:{kind:'updateOrganization',id:o.id,data:{enabled:!o.enabled}},success:o.enabled?'Organization disabled.':'Organization enabled.',danger:o.enabled})}>{o.enabled?'Disable':'Enable'}</ActionButton></td></tr>)}</Table>:<Empty>No organizations yet. Add one to organize portal membership and app availability.</Empty>}
      {ready.organizations.find(o=>o.id===orgId)&&<OrganizationDetail org={ready.organizations.find(o=>o.id===orgId)!} data={ready} disabled={busy} run={run} confirm={confirm} close={()=>setOrgId(null)}/>}
    </>}
    {ready&&route==='/admin/applications'&&<>
      {ready.apps.length?<Table caption="Application registry" headings={['Application','Portal entry path','Status','Actions']}>{ready.apps.map(a=><tr key={a.key}><td><div className="admin-app-cell"><AppMark app={a}/><div><strong>{a.name}</strong><small>{a.key}{a.builtin?' · Built-in':''}</small>{a.description&&<small>{a.description}</small>}</div></div></td><td><code>{a.launch_path??'Not configured'}</code></td><td><Status enabled={a.enabled} label={a.launch_path===null?'Unconfigured':undefined}/></td><td className="admin-row-actions">
      {!a.builtin&&isDynamicAppKey(a.key)&&<ActionButton disabled={busy} label={`Edit ${a.name}`} onClick={()=>open({kind:'application',entity:a})}>Edit</ActionButton>}
      <ActionButton danger={a.enabled} disabled={busy||(!a.enabled&&a.launch_path===null)||!isRegistryKey(a.key)} label={`${a.enabled?"Disable":"Enable"} ${a.name}`} onClick={()=>confirm({title:a.enabled?'Disable app?':'Enable app?',description:a.enabled?`Disable ${a.name}? The app will disappear from authorized launcher lists until reenabled. Existing grants are retained. The product itself is not disabled.`:`Enable ${a.name}? The configured entry path becomes launchable for eligible accounts. This does not verify product deployment or sign users into it.`,button:a.enabled?'Disable':'Enable',action:{kind:'updateApp',key:a.key,data:{enabled:!a.enabled}},success:a.enabled?'Application disabled.':'Application enabled.',danger:a.enabled})}>{a.enabled?'Disable':'Enable'}</ActionButton>
      </td></tr>)}</Table>:<Empty>No applications registered.</Empty>}
    </>}
    {ready&&route==='/admin/users'&&<>
      {ready.users.length?<Table caption="Portal users" headings={['Account','Role','Status','Actions']}>{ready.users.map(u=><tr key={u.id}><td><AccountIdentity user={u}><strong>{identity(u)}</strong>{u.display_name&&<small>{u.email}</small>}{u.id===session.user.id&&<small>Current account</small>}</AccountIdentity></td><td>{roleNames[u.role]}</td><td><Status enabled={u.active&&!u.must_change_password} label={!u.active?'Disabled':u.must_change_password?'Password change required':'Active'}/></td><td className="admin-row-actions"><ActionButton disabled={busy} label={`Manage access for ${u.email}`} onClick={()=>navigate(adminUserRoute(u.id))}>Manage access</ActionButton><ActionButton disabled={busy} label={`Edit ${u.email}`} onClick={()=>open({kind:'user',entity:u})}>Edit</ActionButton>
      {u.id!==session.user.id&&<ActionButton danger={u.active} disabled={busy} label={`${u.active?"Disable":"Enable"} ${u.email}`} onClick={()=>confirm({title:u.active?'Disable user?':'Enable user?',description:u.active?`Disable ${u.email}? Existing portal sessions are revoked. Memberships and grants are retained.`:`Enable ${u.email}? Allow this account to sign in again, subject to its current password requirement and app grants.`,button:u.active?'Disable':'Enable',action:{kind:'updateUser',id:u.id,data:{active:!u.active}},success:u.active?'User disabled.':'User enabled.',danger:u.active})}>{u.active?'Disable':'Enable'}</ActionButton>}</td></tr>)}</Table>:<Empty>No users found.</Empty>}
    </>}
    {ready&&selectedUserId!==null&&(selectedUser?<UserAccess key={selectedUser.id} data={ready} user={selectedUser} disabled={busy} run={run} confirm={confirm}/>:<Empty>This user could not be found. Return to Users and choose an account.</Empty>)}
    {visibleDialog?.kind==='credential'&&<CredentialResult modal={visibleDialog} close={close}/>}
    {visibleDialog?.kind==='confirm'&&<Dialog title={visibleDialog.title} busy={busy} close={close}><p className="admin-confirm-copy">{visibleDialog.description}</p>{error&&<p className="admin-error" role="alert">{error}</p>}<div className="admin-dialog-actions"><button type="button" className="admin-secondary" disabled={busy} onClick={close}>Cancel</button><button type="button" className={visibleDialog.danger?'admin-danger':'admin-primary'} disabled={busy} onClick={()=>void run(visibleDialog.action,visibleDialog.success,true)}>{busy?'Updating…':visibleDialog.button}</button></div></Dialog>}
    {visibleDialog&&visibleDialog.kind!=='credential'&&visibleDialog.kind!=='confirm'&&<EntityEdit modal={visibleDialog} busy={busy} error={error} close={close} run={run} currentId={session.user.id}/>}
  </section>
}
