import express from "express";
import {createHash,randomBytes,timingSafeEqual} from "node:crypto";
import {sessionDigest} from "./security.js";
import {serializable} from "./management-policy.js";
import {allowLaunch} from "./access.js";
import {reserve} from "./rate.js";
import {clientIdForApp,registeredClient} from "./sso-config.js";

const prefix="/portal-api/sso/";
const opaque=()=>randomBytes(32).toString("base64url");
const opaquePattern=/^[A-Za-z0-9_-]{43}$/;
const statePattern=/^[A-Za-z0-9_-]{32,128}$/;
const verifierPattern=/^[A-Za-z0-9._~-]{43,128}$/;
const challenge=verifier=>createHash("sha256").update(verifier,"ascii").digest("base64url");
const maxInt=2147483647;
export const validSsoOrgId=value=>Number.isInteger(value)&&value>0&&value<=maxInt;
const orgParam=value=>typeof value==="string"&&/^[1-9][0-9]{0,9}$/.test(value)&&validSsoOrgId(Number(value))?Number(value):null;
const crmId=value=>typeof value==="string"&&/^[A-Za-z0-9_-]{1,191}$/.test(value);
export const validProductIds=(clientId,subject,org)=>clientId==="vsph-crm"?crmId(subject)&&crmId(org):
  clientId==="vsph-lms"&&typeof subject==="string"&&typeof org==="string"&&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(subject)&&/^[1-9][0-9]{0,19}$/.test(org);
const deny=(status,code)=>({status,code});
const good=body=>({status:200,body});
const cookieDigest=(raw,req)=>sessionDigest(raw(req));
const includeBinding={subject:true,organization:true};
const codeLifetime=60000,tokenLifetime=8*60*60*1000;
const activeUser=user=>user?.active&&!user.mustChangePassword&&["superadmin","admin","user"].includes(user.role);

async function clientState(tx,config,clientId){
  if(!clientId||!config.sso?.secrets.has(clientId))return {mode:"native"};
  const client=await tx.ssoClient.findUnique({where:{clientId}});
  if(!client?.enabled)return {mode:"native"};
  if(!registeredClient(client)||client.issuerOrigin!==config.sso.origin)return {mode:"invalid"};
  return {mode:"sso",client};
}
async function permittedBinding(tx,user,client,binding,direct=null){
  if(!activeUser(user)||!binding?.enabled||binding.userId!==user.id||binding.clientId!==client.clientId||
     binding.subject.userId!==user.id||binding.subject.clientId!==client.clientId||
     !binding.organization.enabled||!validProductIds(client.clientId,binding.subject.productSubject,binding.productOrganization))return false;
  const pair={organizationId:binding.organizationId,userId:user.id};
  if(!await tx.organizationMembership.findUnique({where:{organizationId_userId:pair},select:{userId:true}}))return false;
  if(!await tx.organizationApplication.findUnique({where:{organizationId_appKey:{organizationId:pair.organizationId,appKey:client.appKey}},select:{appKey:true}}))return false;
  if(user.role==="superadmin")return true;
  const hasDirect=direct??!!await tx.grant.findUnique({where:{userId_appKey:{userId:user.id,appKey:client.appKey}},select:{appKey:true}});
  if(hasDirect)return true;
  return !!await tx.organizationGrant.findUnique({where:{organizationId_userId_appKey:{...pair,appKey:client.appKey}},select:{appKey:true}});
}
async function eligibleBindings(tx,user,client){
  const rows=await tx.ssoBinding.findMany({where:{userId:user.id,clientId:client.clientId,enabled:true},
    include:includeBinding,orderBy:{organizationId:"asc"}});
  const direct=user.role==="superadmin"||!!await tx.grant.findUnique({where:{userId_appKey:{userId:user.id,appKey:client.appKey}},select:{appKey:true}});
  const allowed=[];
  for(const row of rows)if(await permittedBinding(tx,user,client,row,direct))allowed.push(row);
  return allowed;
}
async function launchOptions(tx,user,key,config){
  const native=await allowLaunch(tx,user,key);
  if(!native)return deny(404,"not_found");
  const registration=await clientState(tx,config,clientIdForApp(key));
  if(registration.mode==="invalid")return deny(503,"unavailable");
  if(registration.mode==="native")return {status:200,mode:"native",native,bindings:[]};
  const bindings=await eligibleBindings(tx,user,registration.client);
  return {status:200,mode:"sso",client:registration.client,bindings};
}
export async function launchContexts(tx,user,key,config){
  const options=await launchOptions(tx,user,key,config);
  if(options.status!==200)return options;
  return good({user_id:user.id,app_key:key,mode:options.mode,
    contexts:options.bindings.map(binding=>({organization_id:binding.organizationId,name:binding.organization.name}))});
}
export async function resolveSsoLaunch(tx,user,key,config,organizationId){
  const options=await launchOptions(tx,user,key,config);
  if(options.status!==200)return options;
  if(options.mode==="native")return organizationId===undefined?good({url:options.native}):deny(400,"invalid_request");
  if(!options.bindings.length)return deny(409,"sso_mapping_required");
  if(organizationId===undefined&&options.bindings.length!==1)return deny(409,"sso_context_required");
  const binding=organizationId===undefined?options.bindings[0]:options.bindings.find(row=>row.organizationId===organizationId);
  if(!binding)return deny(404,"not_found");
  return good({url:options.client.startPath+"?organization_id="+binding.organizationId});
}

// Invalidate previously issued code/token epochs whenever a supported grant,
// org, membership, app or client revocation occurs, even if later restored.
export async function revokeSsoBindings(tx,{userId,appKey,organizationId,organizationIds,clientId}){
  if(organizationIds!==undefined&&organizationIds.length===0)return;
  if(appKey!==undefined){
    clientId=clientIdForApp(appKey);
    if(!clientId)return;
  }
  if(userId===undefined&&organizationId===undefined&&organizationIds===undefined&&clientId===undefined)throw new Error("Unscoped entitlement revocation");
  await tx.ssoBinding.updateMany({where:{...(userId===undefined?{}:{userId}),
    ...(organizationIds===undefined?(organizationId===undefined?{}:{organizationId}):{organizationId:{in:organizationIds}}),...(clientId===undefined?{}:{clientId})},
    data:{version:{increment:1}}});
}

const exactStrings=(value,keys)=>value&&typeof value==="object"&&!Array.isArray(value)&&
  Object.keys(value).length===keys.length&&keys.every(key=>Object.hasOwn(value,key)&&typeof value[key]==="string");
function authorizationQuery(originalUrl){
  if(originalUrl.length>2048)return null;
  let params;
  try{params=new URL(originalUrl,"http://portal.invalid").searchParams;}catch{return null;}
  const keys=["response_type","client_id","redirect_uri","state","code_challenge","code_challenge_method","organization_id"];
  if([...params].length!==keys.length||keys.some(key=>params.getAll(key).length!==1))return null;
  const q=Object.fromEntries(params);
  const orgId=orgParam(q.organization_id);
  if(q.response_type!=="code"||q.code_challenge_method!=="S256"||!statePattern.test(q.state)||
    !opaquePattern.test(q.code_challenge)||!orgId)return null;
  return {...q,orgId};
}
const sameSecret=(a,b)=>timingSafeEqual(createHash("sha256").update(a).digest(),createHash("sha256").update(b).digest());
function confidentialClient(req,config){
  const header=req.get("authorization");
  if(!header||!/^Basic [A-Za-z0-9+/]+={0,2}$/.test(header)||header.length>600||!config.sso)return null;
  const encoded=header.slice(6),bytes=Buffer.from(encoded,"base64");
  if(bytes.toString("base64")!==encoded)return null;
  const text=bytes.toString("utf8"),index=text.indexOf(":");
  if(index<1)return null;
  const id=text.slice(0,index),secret=config.sso.secrets.get(id);
  return secret&&sameSecret(text.slice(index+1),secret)?id:null;
}
function callback(config,client){return config.sso.origin+client.callbackPath;}
function redirectResult(res,uri,params){
  const url=new URL(uri);
  for(const [key,value] of Object.entries(params))url.searchParams.set(key,value);
  return res.redirect(302,url.toString());
}
function claims(config,client,binding){
  return {issuer:config.sso.origin,audience:client.clientId,subject:String(binding.userId),
    portal_organization:String(binding.organizationId),product_subject:binding.subject.productSubject,product_organization:binding.productOrganization};
}
async function liveBinding(tx,config,client,record){
  if(!record||record.expiresAt<=new Date()||record.binding.clientId!==client.clientId||
     record.binding.version!==record.bindingVersion||record.session.userId!==record.binding.userId||
     record.session.expiresAt<=new Date()||record.session.userVersion!==record.session.user.sessionVersion||
     !await allowLaunch(tx,record.session.user,client.appKey)||
     !await permittedBinding(tx,record.session.user,client,record.binding))return false;
  return true;
}
const grantInclude={binding:{include:includeBinding},session:{include:{user:true}}};

export function registerSso(app,db,{principal,rawSession,config}){
  const jsonError=(res,status,code)=>res.status(status).json({code});
  app.get(prefix+"authorize",async(req,res)=>{
    const q=authorizationQuery(req.originalUrl);
    if(!q||!config.sso?.secrets.has(q.client_id)||req.portalHost!==new URL(config.sso.origin).host)
      return jsonError(res,400,"invalid_request");
    // Bound requests by the trusted peer, never by attacker-chosen fake cookie
    // values which could fill the rate-limit table before authentication.
    const retry=await reserve(db,config.secret,"sso-authorize",q.client_id+":"+(req.portalPeer||"unknown"),120);
    if(retry)return res.status(429).json({code:"rate_limited"});
    const result=await db.$transaction(async tx=>{
      const registration=await clientState(tx,config,q.client_id);
      if(registration.mode!=="sso"||q.redirect_uri!==callback(config,registration.client))return null;
      const client=registration.client,uri=callback(config,client);
      const user=await principal(req,res,tx);
      if(!user)return {uri,error:"login_required"};
      if(!activeUser(user)||!await allowLaunch(tx,user,client.appKey))return {uri,error:"access_denied"};
      const binding=await tx.ssoBinding.findUnique({where:{userId_clientId_organizationId:{
        userId:user.id,clientId:client.clientId,organizationId:q.orgId}},include:includeBinding});
      if(!await permittedBinding(tx,user,client,binding))return {uri,error:"access_denied"};
      const code=opaque();
      await tx.ssoCode.create({data:{digest:sessionDigest(code),bindingId:binding.id,bindingVersion:binding.version,
        sessionDigest:cookieDigest(rawSession,req),redirectUri:uri,challenge:q.code_challenge,
        expiresAt:new Date(Date.now()+codeLifetime)}});
      return {uri,code};
    },serializable);
    if(!result)return jsonError(res,400,"invalid_request");
    return redirectResult(res,result.uri,result.code?{code:result.code,state:q.state}:{error:result.error,state:q.state});
  });
  const form=express.urlencoded({extended:false,limit:4096,parameterLimit:8});
  const formType=(req,res,next)=>req.is("application/x-www-form-urlencoded")&&!req.originalUrl.includes("?")?next():jsonError(res,400,"invalid_request");
  app.post(prefix+"token",formType,form,async(req,res)=>{
    if(config.sso&&req.get("origin")!==config.sso.origin)return jsonError(res,403,"forbidden");
    const clientId=confidentialClient(req,config);
    if(!clientId){res.set("WWW-Authenticate",'Basic realm="VSPH Portal"');return jsonError(res,401,"invalid_client");}
    const b=req.body;
    if(!exactStrings(b,["grant_type","code","redirect_uri","code_verifier"])||b.grant_type!=="authorization_code"||
      !opaquePattern.test(b.code)||!verifierPattern.test(b.code_verifier))return jsonError(res,400,"invalid_grant");
    const retry=await reserve(db,config.secret,"sso-token",clientId,300);
    if(retry)return res.status(429).json({code:"rate_limited"});
    const result=await db.$transaction(async tx=>{
      const registration=await clientState(tx,config,clientId);
      if(registration.mode!=="sso")return null;
      const client=registration.client;
      const record=await tx.ssoCode.findUnique({where:{digest:sessionDigest(b.code)},include:grantInclude});
      if(!record||record.binding.clientId!==clientId||record.redirectUri!==b.redirect_uri||
        b.redirect_uri!==callback(config,client)||!sameSecret(record.challenge,challenge(b.code_verifier)))return null;
      // Only the legitimate client+verifier can consume this code. A matched
      // but stale/revoked grant is destroyed, never revived by later changes.
      if(!await liveBinding(tx,config,client,record)){await tx.ssoCode.deleteMany({where:{digest:record.digest}});return null;}
      const now=Date.now(),expiresAt=new Date(Math.min(now+tokenLifetime,record.session.expiresAt.getTime()));
      const seconds=Math.floor((expiresAt.getTime()-now)/1000);
      if(seconds<1){await tx.ssoCode.deleteMany({where:{digest:record.digest}});return null;}
      if((await tx.ssoCode.deleteMany({where:{digest:record.digest}})).count!==1)return null;
      const token=opaque();
      await tx.ssoToken.create({data:{digest:sessionDigest(token),bindingId:record.bindingId,bindingVersion:record.bindingVersion,
        sessionDigest:record.sessionDigest,issuerOrigin:config.sso.origin,expiresAt}});
      return {...claims(config,client,record.binding),access_token:token,token_type:"Bearer",expires_in:seconds};
    },serializable);
    return result?res.json(result):jsonError(res,400,"invalid_grant");
  });
  app.post(prefix+"introspect",formType,form,async(req,res)=>{
    if(config.sso&&req.get("origin")!==config.sso.origin)return jsonError(res,403,"forbidden");
    const clientId=confidentialClient(req,config);
    if(!clientId){res.set("WWW-Authenticate",'Basic realm="VSPH Portal"');return jsonError(res,401,"invalid_client");}
    const b=req.body;
    if(!exactStrings(b,["token"])||!opaquePattern.test(b.token))return res.json({active:false});
    const result=await db.$transaction(async tx=>{
      const record=await tx.ssoToken.findUnique({where:{digest:sessionDigest(b.token)},include:grantInclude});
      if(!record||record.binding.clientId!==clientId)return {active:false};
      const registration=await clientState(tx,config,clientId);
      if(registration.mode!=="sso"||record.issuerOrigin!==config.sso.origin||!await liveBinding(tx,config,registration.client,record)){
        await tx.ssoToken.deleteMany({where:{digest:record.digest}});
        return {active:false};
      }
      return {active:true,...claims(config,registration.client,record.binding),expires_at:record.expiresAt.toISOString()};
    },serializable);
    return res.json(result);
  });
}
