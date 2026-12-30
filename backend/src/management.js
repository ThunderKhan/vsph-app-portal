import express from "express";
import {randomBytes} from "node:crypto";
import {normalizeEmail,validEmail,hashPassword} from "./security.js";
import {isBuiltin,validKey,validNewAppKey,validCustomLaunchPath,launchPathFor} from "./registry.js";
import {roles,plainText,strongPassword,serializable,wouldLockout,managementUser,managementDates,creationTimes,hasChanges} from "./management-policy.js";

class RequestError extends Error {
  constructor(status,code){super(code);this.status=status;this.code=code;}
}
const fail=(status,code)=>{throw new RequestError(status,code);};
const invalid=()=>fail(400,"invalid_request");
const missing=()=>fail(404,"not_found");
const conflict=()=>fail(409,"conflict");
const done=(body,status=200)=>({status,body});
const empty=()=>done(null,204);
const timestamps={createdAt:true,updatedAt:true};
const userSelect={id:true,email:true,displayName:true,role:true,active:true,mustChangePassword:true,...timestamps};
const appSelect={key:true,name:true,description:true,launchPath:true,enabled:true,...timestamps};
const orgSelect={id:true,key:true,name:true,enabled:true,...timestamps};
const managementApp=app=>({key:app.key,name:app.name,description:app.description,
  launch_path:launchPathFor(app),enabled:app.enabled,builtin:isBuiltin(app.key),...managementDates(app)});
const managementOrg=org=>({id:org.id,key:org.key,name:org.name,enabled:org.enabled,...managementDates(org)});
const membershipDto=({organizationId,userId})=>({organization_id:organizationId,user_id:userId});
const orgAppDto=({organizationId,appKey})=>({organization_id:organizationId,app_key:appKey});
const grantDto=({organizationId,userId,appKey})=>({organization_id:organizationId??null,user_id:userId,app_key:appKey});

function fields(body,required,optional=[]){
  if(!body||typeof body!=="object"||Array.isArray(body))invalid();
  const keys=Object.keys(body);
  if(!keys.length||!required.every(k=>Object.hasOwn(body,k))||
     keys.some(k=>!required.includes(k)&&!optional.includes(k)))invalid();
  return body;
}
function text(value,max,required=true){
  const safe=plainText(value,max,{required});
  if(safe===null)invalid();
  return safe;
}
function bool(value){if(typeof value!=="boolean")invalid();return value;}
function key(value){if(!validKey(value))invalid();return value;}
function id(value){
  if(typeof value!=="string"||!/^[1-9][0-9]{0,9}$/.test(value)||Number(value)>2147483647)invalid();
  return Number(value);
}
function email(value){
  if(typeof value!=="string"||value.length>254||/[<>\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}]/u.test(value))invalid();
  const normalized=normalizeEmail(value);
  if(!validEmail(normalized))invalid();
  return normalized;
}
function role(value){if(!roles.has(value))invalid();return value;}
function bodyless(req){
  if(req.headers["transfer-encoding"]||(req.headers["content-length"]!==undefined&&req.headers["content-length"]!=="0"))invalid();
}
function temporaryPassword(address){
  // Random generated credential shown once, never persisted in plaintext.
  for(let i=0;i<64;i++){
    const value=randomBytes(24).toString("base64url");
    if(strongPassword(value,address))return value;
  }
  throw new Error("Could not generate credential");
}
async function getUser(tx,userId){
  const u=await tx.user.findUnique({where:{id:userId},select:userSelect});
  if(!u)missing();
  return u;
}
async function getOrg(tx,organizationId){
  const o=await tx.organization.findUnique({where:{id:organizationId},select:orgSelect});
  if(!o)missing();
  return o;
}
async function getApp(tx,appKey){
  const a=await tx.application.findUnique({where:{key:appKey},select:appSelect});
  if(!a)missing();
  return a;
}
function activeUser(u){if(!u.active)conflict();}
function enabledOrg(o){if(!o.enabled)conflict();}
function usableApp(a){if(!a.enabled||!launchPathFor(a))conflict();}

async function registry(tx,actor){
  const users=await tx.user.findMany({select:userSelect,orderBy:{id:"asc"}});
  const organizations=await tx.organization.findMany({select:orgSelect,orderBy:{key:"asc"}});
  const apps=await tx.application.findMany({select:appSelect,orderBy:{key:"asc"}});
  const memberships=await tx.organizationMembership.findMany({select:{organizationId:true,userId:true},
    orderBy:[{organizationId:"asc"},{userId:"asc"}]});
  const organizationApps=await tx.organizationApplication.findMany({select:{organizationId:true,appKey:true},
    orderBy:[{organizationId:"asc"},{appKey:"asc"}]});
  const direct=await tx.grant.findMany({select:{userId:true,appKey:true},
    orderBy:[{userId:"asc"},{appKey:"asc"}]});
  const scoped=await tx.organizationGrant.findMany({select:{organizationId:true,userId:true,appKey:true},
    orderBy:[{organizationId:"asc"},{userId:"asc"},{appKey:"asc"}]});
  return done({user_id:actor.id,users:users.map(managementUser),organizations:organizations.map(managementOrg),apps:apps.map(managementApp),
    memberships:memberships.map(membershipDto),organization_apps:organizationApps.map(orgAppDto),
    grants:[...direct,...scoped].map(grantDto)});
}
async function createUser(tx,actor,req){
  const b=fields(req.body,["email","display_name"],["role"]);
  const address=email(b.email),displayName=text(b.display_name,100),newRole=Object.hasOwn(b,"role")?role(b.role):"user";
  if(await tx.user.findUnique({where:{email:address},select:{id:true}}))conflict();
  const temporary_password=temporaryPassword(address);
  const u=await tx.user.create({data:{email:address,displayName,role:newRole,
    passwordHash:await hashPassword(temporary_password),mustChangePassword:true,...creationTimes()},select:userSelect});
  return done({user:managementUser(u),temporary_password},201);
}
async function updateUser(tx,actor,req){
  const b=fields(req.body,[],["display_name","role","active"]);
  const u=await getUser(tx,id(req.params.id));
  const patch={};
  if(Object.hasOwn(b,"display_name"))patch.displayName=b.display_name===null?null:text(b.display_name,100);
  if(Object.hasOwn(b,"role"))patch.role=role(b.role);
  if(Object.hasOwn(b,"active"))patch.active=bool(b.active);
  if(!hasChanges(u,patch))return done({user:managementUser(u)});
  if(await wouldLockout(tx,u,patch))fail(409,"last_superadmin");
  const authChanged=(Object.hasOwn(patch,"role")&&patch.role!==u.role)||
    (Object.hasOwn(patch,"active")&&patch.active!==u.active);
  if(authChanged){
    patch.sessionVersion={increment:1};
    await tx.session.deleteMany({where:{userId:u.id}});
  }
  return done({user:managementUser(await tx.user.update({where:{id:u.id},data:{...patch,updatedAt:new Date()},select:userSelect}))});
}
async function createOrg(tx,actor,req){
  const b=fields(req.body,["key","name"]);
  const orgKey=key(b.key);
  if(await tx.organization.findUnique({where:{key:orgKey},select:{id:true}}))conflict();
  return done({organization:managementOrg(await tx.organization.create({data:{key:orgKey,name:text(b.name,80),...creationTimes()},select:orgSelect}))},201);
}
async function updateOrg(tx,actor,req){
  const b=fields(req.body,[],["name","enabled"]);
  const o=await getOrg(tx,id(req.params.id));
  const patch={};
  if(Object.hasOwn(b,"name"))patch.name=text(b.name,80);
  if(Object.hasOwn(b,"enabled"))patch.enabled=bool(b.enabled);
  if(!hasChanges(o,patch))return done({organization:managementOrg(o)});
  return done({organization:managementOrg(await tx.organization.update({where:{id:o.id},data:{...patch,updatedAt:new Date()},select:orgSelect}))});
}
async function createApp(tx,actor,req){
  const b=fields(req.body,["key","name","description","launch_path"]);
  if(!validNewAppKey(b.key)||!validCustomLaunchPath(b.key,b.launch_path))invalid();
  if(await tx.application.findUnique({where:{key:b.key},select:{key:true}}))conflict();
  return done({app:managementApp(await tx.application.create({data:{key:b.key,name:text(b.name,80),
    description:text(b.description,240,false),launchPath:b.launch_path,enabled:false,...creationTimes()},select:appSelect}))},201);
}
async function updateApp(tx,actor,req){
  const b=fields(req.body,[],["name","description","launch_path","enabled"]);
  const a=await getApp(tx,key(req.params.appKey));
  const patch={};
  // Built-in portal labels are editable; their code-owned product paths are not.
  if(isBuiltin(a.key)&&Object.hasOwn(b,"launch_path"))invalid();
  if(Object.hasOwn(b,"name"))patch.name=text(b.name,80);
  if(Object.hasOwn(b,"description"))patch.description=text(b.description,240,false);
  if(Object.hasOwn(b,"launch_path")){
    if(!validCustomLaunchPath(a.key,b.launch_path))invalid();
    patch.launchPath=b.launch_path;
  }
  if(Object.hasOwn(b,"enabled"))patch.enabled=bool(b.enabled);
  const combined={...a,...patch};
  if(combined.enabled&&!launchPathFor(combined))invalid();
  if(!hasChanges(a,patch))return done({app:managementApp(a)});
  return done({app:managementApp(await tx.application.update({where:{key:a.key},data:{...patch,updatedAt:new Date()},select:appSelect}))});
}
async function membership(tx,actor,req,add){
  const organizationId=id(req.params.orgId),userId=id(req.params.userId);
  const o=await getOrg(tx,organizationId),u=await getUser(tx,userId);
  const pair={organizationId,userId};
  if(add){
    enabledOrg(o);activeUser(u);
    await tx.organizationMembership.upsert({where:{organizationId_userId:pair},create:pair,update:{}});
  }else await tx.organizationMembership.deleteMany({where:pair});
  return empty();
}
async function organizationApp(tx,actor,req,add){
  const organizationId=id(req.params.orgId),appKey=key(req.params.appKey);
  const o=await getOrg(tx,organizationId),a=await getApp(tx,appKey);
  const pair={organizationId,appKey};
  if(add){
    enabledOrg(o);if(!launchPathFor(a))conflict();
    await tx.organizationApplication.upsert({where:{organizationId_appKey:pair},create:pair,update:{}});
  }else await tx.organizationApplication.deleteMany({where:pair});
  return empty();
}
async function directGrant(tx,actor,req,add){
  const userId=id(req.params.userId),appKey=key(req.params.appKey);
  const u=await getUser(tx,userId),a=await getApp(tx,appKey);
  const pair={userId,appKey};
  if(add){
    activeUser(u);usableApp(a);
    await tx.grant.upsert({where:{userId_appKey:pair},create:pair,update:{}});
  }else await tx.grant.deleteMany({where:pair});
  return empty();
}
async function organizationGrant(tx,actor,req,add){
  const organizationId=id(req.params.orgId),userId=id(req.params.userId),appKey=key(req.params.appKey);
  const o=await getOrg(tx,organizationId),u=await getUser(tx,userId),a=await getApp(tx,appKey);
  const triple={organizationId,userId,appKey};
  if(add){
    enabledOrg(o);activeUser(u);usableApp(a);
    if(!await tx.organizationMembership.findUnique({where:{organizationId_userId:{organizationId,userId}}})||
       !await tx.organizationApplication.findUnique({where:{organizationId_appKey:{organizationId,appKey}}}))conflict();
    await tx.organizationGrant.upsert({where:{organizationId_userId_appKey:triple},create:triple,update:{}});
  }else await tx.organizationGrant.deleteMany({where:triple});
  return empty();
}

export function registerManagement(app,db,principal,csrfRequired) {
  const base="/portal-api/manage";
  const withActor=(handler,{body=false,mutation=false}={})=>async(req,res,next)=>{
    try{
      const result=await db.$transaction(async tx=>{
        const actor=await principal(req,res,tx);
        if(!actor)fail(401,"authentication_required");
        if(actor.mustChangePassword)fail(403,"password_change_required");
        if(actor.role!=="superadmin")fail(403,"forbidden");
        if(req.originalUrl.includes("?"))invalid();
        if(mutation&&!body)bodyless(req);
        return handler(tx,actor,req);
      },serializable);
      // In particular, a temporary credential is returned only after COMMIT.
      return result.status===204?res.status(204).end():res.status(result.status).json(result.body);
    }catch(e){
      if(e instanceof RequestError)return res.status(e.status).json({code:e.code});
      if(["P2002","P2003"].includes(e?.code))return res.status(409).json({code:"conflict"});
      // Unknown/transaction errors fail closed. Never emit their data/details.
      return next(e);
    }
  };
  const jsonType=(req,res,next)=>req.is("application/json")?next():res.status(415).json({code:"invalid_request"});
  const json=express.json({limit:8192,strict:true});
  const write=(method,route,handler)=>app[method](base+route,csrfRequired,jsonType,json,withActor(handler,{body:true,mutation:true}));
  const link=(route,handler)=>{
    for(const method of ["put","delete"])app[method](base+route,csrfRequired,
      withActor((tx,actor,req)=>handler(tx,actor,req,method==="put"),{mutation:true}));
  };
  app.get(base,withActor(registry));
  write("post","/users",createUser);write("patch","/users/:id",updateUser);
  write("post","/organizations",createOrg);write("patch","/organizations/:id",updateOrg);
  write("post","/apps",createApp);write("patch","/apps/:appKey",updateApp);
  link("/organizations/:orgId/members/:userId",membership);
  link("/organizations/:orgId/apps/:appKey",organizationApp);
  link("/users/:userId/grants/:appKey",directGrant);
  link("/organizations/:orgId/members/:userId/apps/:appKey",organizationGrant);
}
