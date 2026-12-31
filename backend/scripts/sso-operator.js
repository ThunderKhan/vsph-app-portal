import "dotenv/config";
import {connectDatabase} from "../src/db.js";
import {serverConfig} from "../src/config.js";
import {normalizeEmail,validEmail} from "../src/security.js";
import {validKey} from "../src/registry.js";
import {serializable} from "../src/management-policy.js";
import {clientIdForApp,registeredClient} from "../src/sso-config.js";
import {validProductIds,revokeSsoBindings} from "../src/sso.js";
import {appendAudit,auditEvent,operatorActor,ssoBindingTarget,ssoClientTarget} from "../src/audit.js";

class InputError extends Error {}
const fail=message=>{throw new InputError(message);};
const record=(tx,action,events)=>appendAudit(tx,operatorActor,"sso-operator "+action,{kind:"exit",code:0},events);
const usage=`Usage: node scripts/sso-operator.js
  enable-client|disable-client crm|lms
  bind EMAIL crm|lms PORTAL_ORG_KEY PRODUCT_SUBJECT PRODUCT_ORGANIZATION
  unbind EMAIL crm|lms PORTAL_ORG_KEY
No product accounts, tenants, roles or permissions are created by this command.`;

async function run(db,config,[action,...args]){
  const clientAction=["enable-client","disable-client"].includes(action);
  const bind=action==="bind";
  if(clientAction?args.length!==1:bind?args.length!==5:action!=="unbind"||args.length!==3)fail("Invalid arguments. Use --help.");
  const appKey=clientAction?args[0]:args[1],clientId=clientIdForApp(appKey);
  if(!clientId)fail("Choose crm or lms.");
  return db.$transaction(async tx=>{
    const client=await tx.ssoClient.findUnique({where:{clientId}});
    if(!registeredClient(client))fail("Registered client is unavailable or invalid.");
    if(clientAction){
      const enabled=action==="enable-client";
      if(enabled&&!config.sso?.secrets.has(clientId))fail("Configure this product's private SSO origin and client secret first.");
      if(client.enabled===enabled){
        if(enabled&&client.issuerOrigin!==config.sso.origin)fail("Disable this client before changing its registered issuer origin.");
        return false;
      }
      await tx.ssoClient.update({where:{clientId},data:{enabled,...(enabled?{issuerOrigin:config.sso.origin}:{})}});
      if(!enabled)await revokeSsoBindings(tx,{clientId});
      await record(tx,action,[auditEvent("sso_client.updated",ssoClientTarget(client),[{field:"enabled",from:client.enabled,to:enabled}])]);
      return true;
    }
    const email=normalizeEmail(args[0]),orgKey=args[2];
    if(!validEmail(email)||/[<>\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}]/u.test(email)||!validKey(orgKey))fail("Choose a valid existing portal account and organization key.");
    const user=await tx.user.findUnique({where:{email},select:{id:true,email:true,active:true}});
    const org=await tx.organization.findUnique({where:{key:orgKey},select:{id:true,key:true,enabled:true}});
    if(!user||!org||org.key!==orgKey)fail("Portal account or organization does not exist.");
    const lookup={userId_clientId_organizationId:{userId:user.id,clientId,organizationId:org.id}};
    const existing=await tx.ssoBinding.findUnique({where:lookup,include:{subject:true}});
    const t=ssoBindingTarget(org,user,{key:appKey});
    if(!bind){
      if(!existing||!existing.enabled)return false;
      await tx.ssoBinding.update({where:{id:existing.id},data:{enabled:false,version:{increment:1}}});
      await record(tx,action,[auditEvent("sso_binding.updated",t,[{field:"enabled",from:true,to:false}])]);
      return true;
    }
    const productSubject=args[3],productOrganization=args[4];
    if(!validProductIds(clientId,productSubject,productOrganization))fail("Provide the exact existing product subject and tenant identifiers.");
    if(!user.active||!org.enabled||
       !await tx.organizationMembership.findUnique({where:{organizationId_userId:{organizationId:org.id,userId:user.id}}})||
       !await tx.organizationApplication.findUnique({where:{organizationId_appKey:{organizationId:org.id,appKey}}}))
      fail("The portal account must be an active member of the organization and the app must be available there.");
    const subjectLookup={clientId_productSubject:{clientId,productSubject}};
    let subject=await tx.ssoSubject.findUnique({where:subjectLookup});
    if(subject&&(subject.userId!==user.id||subject.productSubject!==productSubject))fail("This native identity is already reserved to a different portal identity.");
    const same=existing&&existing.subject.productSubject===productSubject&&existing.productOrganization===productOrganization;
    if(existing?.enabled){
      if(same)return false;
      fail("Explicitly unbind the current organization mapping before replacing it.");
    }
    if(!subject)subject=await tx.ssoSubject.create({data:{userId:user.id,clientId,productSubject}});
    const used=await tx.ssoBinding.findUnique({where:{subjectId:subject.id}});
    if(used&&used.id!==existing?.id)fail("This native subject is already bound in a different portal organization.");
    if(existing){
      await tx.ssoBinding.update({where:{id:existing.id},data:{subjectId:subject.id,productOrganization,enabled:true,version:{increment:1}}});
      await record(tx,action,[auditEvent("sso_binding.updated",t,[...(same?[]:[{field:"binding_identity"}]),{field:"enabled",from:false,to:true}])]);
    }else{
      await tx.ssoBinding.create({data:{subjectId:subject.id,userId:user.id,clientId,organizationId:org.id,productOrganization}});
      await record(tx,action,[auditEvent("sso_binding.created",t,[{field:"binding_identity"},{field:"enabled",to:true}])]);
    }
    return true;
  },serializable);
}
if(process.argv.includes("--help"))console.log(usage);
else{
  let db;
  try{
    const config=serverConfig();
    db=connectDatabase();
    const changed=await run(db,config,process.argv.slice(2));
    console.log(changed?"Portal SSO configuration updated.":"Portal SSO configuration already matches; no change.");
  }catch(e){
    console.error(e instanceof InputError?e.message:"Portal SSO operation failed. Check isolated configuration and current mappings.");
    process.exitCode=1;
  }finally{await db?.$disconnect();}
}
