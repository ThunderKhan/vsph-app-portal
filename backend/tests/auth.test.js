import assert from "node:assert/strict";
import { before, after, beforeEach, test } from "node:test";
import { randomBytes, createHash } from "node:crypto";
import { request as nativeRequest } from "node:http";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { connectDatabase } from "../src/db.js";
import { createApp } from "../src/server.js";
import { databaseConfig, serverConfig } from "../src/config.js";
import { hashPassword, verifyPassword, sessionDigest } from "../src/security.js";
import { reserve } from "../src/rate.js";
import { readSsoConfig } from "../src/sso-config.js";

const secret=randomBytes(48).toString("hex");
const password=randomBytes(24).toString("hex");
const baseEnv={...process.env,PORTAL_MODE:"local",PORTAL_SECRET_KEY:secret};
const origin="http://127.0.0.1:5173";
const prefix="/portal-api/";
const login=prefix+"auth/login", logout=prefix+"auth/logout", state=prefix+"session", apps=prefix+"apps";
const launch=key=>prefix+"apps/"+key+"/launch";

test("configuration denies non-portal or insecure remote database and missing prod secrets",()=>{
  for(const u of ["postgresql://u:p@remote/vsph_portal_test","postgresql://u:p@localhost/crm","postgresql://u:p@localhost/vsph_portal_test?sslaccept=accept_invalid_certs"])
    assert.throws(()=>databaseConfig({PORTAL_MODE:"local",PORTAL_DATABASE_URL:u}));
  assert.throws(()=>databaseConfig({PORTAL_DATABASE_URL:"postgresql://u:p@remote/vsph_portal_test"}));
  assert.throws(()=>serverConfig({PORTAL_MODE:"production"}));
  assert.throws(()=>serverConfig({PORTAL_MODE:"production",PORTAL_SECRET_KEY:secret,PORTAL_PUBLIC_ORIGIN:"http://portal.example.invalid"}));
  const prod=serverConfig({PORTAL_MODE:"production",PORTAL_SECRET_KEY:secret,PORTAL_PUBLIC_ORIGIN:"https://portal.example.invalid",PORTAL_TRUST_PROXY_IP:"127.0.0.1"});
  assert.equal(prod.local,false);
  assert.equal(prod.sessionName,"__Secure-vsph-portal-session");
});

test("native hashes use different salted values, validate and reject wrong passwords",async()=>{
  const a=await hashPassword(password),b=await hashPassword(password);
  assert.notEqual(a,b); assert.ok(!a.includes(password));
  assert.ok(await verifyPassword(password,a)); assert.equal(await verifyPassword("wrong",a),false);
  assert.equal(await verifyPassword(password,null),false);
});

// Deliberately fixed throwaway naming guard. No production database can be reset by the tests.
const testUrl=process.env.PORTAL_TEST_DATABASE_URL;
if(!testUrl) throw new Error("Set PORTAL_TEST_DATABASE_URL to an explicitly disposable loopback vsph_portal_test_* DB; migrate first.");
const isolated=databaseConfig({...baseEnv,PORTAL_DATABASE_URL:testUrl});
if(!/^vsph_portal_test_[a-z0-9_]+$/.test(isolated.options.database)) throw new Error("Test DB must have prefix vsph_portal_test_.");
const db=connectDatabase({...baseEnv,PORTAL_DATABASE_URL:testUrl});
let server, address, config, users;
class Browser {
  cookies=new Map();
  csrf=null;
  async request(path,{method="GET",body,csrf=this.csrf,sourceOrigin=origin,headers={}}={}){
    const sent={Cookie:[...this.cookies].map(([k,v])=>k+"="+v).join("; "),...headers};
    if(method!=="GET"){
      if(sourceOrigin!==null) sent.Origin=sourceOrigin;
      if(csrf!==null) sent["X-CSRFToken"]=csrf;
    }
    if(body!==undefined){sent["Content-Type"]="application/json";}
    const response=await fetch(address+path,{method,headers:sent,body:body===undefined?undefined:typeof body==="string"?body:JSON.stringify(body)});
    const setCookie=response.headers.getSetCookie();
    for(const header of setCookie){
      const [pair]=header.split(";");
      const index=pair.indexOf("=");
      if(!pair.slice(index+1))this.cookies.delete(pair.slice(0,index));
      else this.cookies.set(pair.slice(0,index),pair.slice(index+1));
    }
    const data=response.status===204?null:await response.json();
    if(data?.csrf_token)this.csrf=data.csrf_token;
    return {status:response.status,data,headers:response.headers,setCookie};
  }
  async signIn(role="user",remember=false,extra={}){
    if(this.csrf===null)await this.request(state);
    return this.request(login,{method:"POST",body:{email:users[role]?.email||role,password,remember_me:remember,...extra}});
  }
  async list(){
    const response=await this.request(apps);
    assert.equal(response.status,200);
    assert.ok(Number.isSafeInteger(response.data.user_id)&&response.data.user_id>0);
    return response.data.apps.map(app=>app.key);
  }
}
before(async()=>{
  config={...serverConfig(baseEnv),ipLimit:60,identifierLimit:10};
  server=createApp(db,config).listen(0,"127.0.0.1");
  await new Promise(resolve=>server.once("listening",resolve));
  const port=server.address().port;
  address=`http://127.0.0.1:${port}`; config.hosts.add(`127.0.0.1:${port}`);
  assert.equal(await db.application.count({where:{key:{in:["crm","lms"]}}}),2);
  const demo=await db.organization.findUniqueOrThrow({where:{key:"vsph"}});
  assert.equal(demo.brandMark,"vsph");
  assert.deepEqual((await db.organizationApplication.findMany({where:{organizationId:demo.id},select:{appKey:true},orderBy:{appKey:"asc"}})).map(a=>a.appKey),["crm","lms"]);
  assert.equal(await db.organizationMembership.count({where:{organizationId:demo.id}}),0);
  assert.equal(await db.organizationGrant.count({where:{organizationId:demo.id}}),0);
  assert.deepEqual((await db.ssoClient.findMany({orderBy:{clientId:"asc"},select:{clientId:true,enabled:true}})),[
    {clientId:"vsph-crm",enabled:false},{clientId:"vsph-lms",enabled:false}
  ]);
});
beforeEach(async()=>{
  await db.$transaction([db.session.deleteMany(),db.organization.deleteMany(),db.grant.deleteMany(),db.user.deleteMany(),
    db.loginWindow.deleteMany(),db.auditEvent.deleteMany(),db.auditSequence.update({where:{id:1},data:{lastId:0}})]);
  config.sso=null;
  await db.ssoClient.updateMany({data:{enabled:false}});
  await db.application.deleteMany({where:{key:{notIn:["crm","lms"]}}});
  // Reset only synthetic test fixtures, including newly editable built-in labels.
  await db.application.update({where:{key:"crm"},data:{name:"VSPH CRM",description:"Customer management",
    launchPath:"/crm/v2/login",enabled:true,createdAt:null,updatedAt:null}});
  await db.application.update({where:{key:"lms"},data:{name:"VSPH LMS",description:"Learning management",
    launchPath:"/lms/login",enabled:true,createdAt:null,updatedAt:null}});
  const hash=await hashPassword(password);
  users={};
  for(const role of ["user","admin","superadmin","zero","inactive"]){
    users[role]=await db.user.create({data:{email:`${role}@example.invalid`,role:["zero","inactive"].includes(role)?"user":role,passwordHash:hash,active:role!=="inactive"}});
  }
});
after(async()=>{
  if(server) await new Promise(resolve=>server.close(resolve));
  await db.$disconnect();
});

test("anonymous session envelope and protected routes",async()=>{
  const b=new Browser(),s=await b.request(state);
  assert.equal(s.data.authenticated,false);
  assert.equal(s.data.user,null); assert.ok(s.data.csrf_token);
  assert.ok(!b.cookies.has(config.sessionName));
  for(const p of [apps,launch("crm")]){
    const r=await b.request(p);
    assert.equal(r.status,401); assert.equal(r.data.code,"authentication_required");
    assert.ok(r.headers.get("Cache-Control").includes("no-store"));
  }
});

test("same login and live role grant matrix including revocations and zero",async()=>{
  const b=new Browser(); assert.equal((await b.signIn()).status,200);
  for(const grants of [[],["lms"],["crm","lms"],["crm"],[]]){
    await db.grant.deleteMany({where:{userId:users.user.id}});
    for(const appKey of grants) await db.grant.create({data:{appKey,userId:users.user.id}});
    assert.deepEqual(await b.list(),grants);
    for(const key of ["crm","lms"]){
      const r=await b.request(launch(key));
      assert.equal(r.status,grants.includes(key)?200:404);
      if(r.status===200) assert.deepEqual(r.data,{url:key==="crm"?"/crm/v2/login":"/lms/login"});
    }
  }
  assert.equal((await b.signIn("admin")).status,200); assert.deepEqual(await b.list(),[]);
  await db.grant.create({data:{userId:users.admin.id,appKey:"crm"}});
  assert.deepEqual(await b.list(),["crm"]);
  assert.equal((await b.signIn("superadmin")).status,200);assert.deepEqual(await b.list(),["crm","lms"]);
  await db.application.update({where:{key:"lms"},data:{enabled:false}});
  await db.application.create({data:{key:"future",name:"Unregistered"}});
  assert.deepEqual(await b.list(),["crm"]);
  for(const key of ["lms","unknown","future"])assert.equal((await b.request(launch(key))).status,404);
  assert.equal((await b.request(launch("crm")+"?next=/elsewhere")).status,400);
  await db.user.update({where:{id:users.superadmin.id},data:{role:"user"}});
  assert.deepEqual(await b.list(),[]);assert.equal((await b.request(launch("crm"))).status,404);
});

test("invalid, inactive and unknown credentials identical",async()=>{
  const b=new Browser();
  for(const [role,opts] of [["user",{password:"wrong"}],["inactive",{}],["absent@example.invalid",{}]]){
    const r=await b.signIn(role,false,opts);
    assert.equal(r.status,401); assert.deepEqual(r.data,{code:"invalid_credentials"});
    assert.ok(!b.cookies.has(config.sessionName));
  }
});

test("login canonicalizes email; no session/password in response; rotation and remember me expiry",async()=>{
  const b=new Browser();await b.request(state);
  const oldCsrf=b.csrf;
  const r=await b.signIn("user",false,{email:" USER@EXAMPLE.INVALID "});
  assert.equal(r.status,200);assert.equal(r.data.user.email,users.user.email);
  const first=b.cookies.get(config.sessionName);
  const cookie=r.setCookie.find(v=>v.startsWith(config.sessionName+"="));
  assert.match(cookie,/HttpOnly/);assert.match(cookie,/SameSite=Strict/);assert.match(cookie,/Path=\/portal-api\//);assert.doesNotMatch(cookie,/Domain|Max-Age/);
  assert.ok(!JSON.stringify(r.data).includes(password));assert.ok(!JSON.stringify(r.data).includes(first));
  assert.equal((await b.request(logout,{method:"POST",csrf:oldCsrf})).status,403);
  const old=await db.session.findUniqueOrThrow({where:{digest:sessionDigest(first)}});
  assert.ok(old.expiresAt-Date.now()>28790000 && old.expiresAt-Date.now()<=28800000);
  const remembered=await b.signIn("user",true);
  assert.equal(remembered.status,200);assert.notEqual(first,b.cookies.get(config.sessionName));
  assert.ok(remembered.setCookie.some(s=>/Max-Age=1209600/.test(s)));
  const token=b.cookies.get(config.sessionName);
  assert.equal(await db.session.findUnique({where:{digest:sessionDigest(first)}}),null);
  const expires=(await db.session.findUniqueOrThrow({where:{digest:sessionDigest(token)}})).expiresAt;
  assert.ok(expires-Date.now()>1209500000 && expires-Date.now()<=1209600000);
  assert.equal((await b.request(logout,{method:"POST"})).status,204);
  const replay=new Browser();replay.cookies.set(config.sessionName,token);
  assert.equal((await replay.request(apps)).status,401);
});

test("expired, inactive and revoked sessions fail on every protected request",async()=>{
  for(const change of ["expire","disable","revoke","password"]){
    const b=new Browser();
    await db.user.update({where:{id:users.user.id},data:{active:true,passwordHash:await hashPassword(password)}});
    assert.equal((await b.signIn()).status,200);
    if(change==="expire")await db.session.updateMany({data:{expiresAt:new Date(0)}});
    else if(change==="disable")await db.user.update({where:{id:users.user.id},data:{active:false}});
    else await db.user.update({where:{id:users.user.id},data:{sessionVersion:{increment:1},...(change==="password"?{passwordHash:await hashPassword(randomBytes(24).toString("hex"))}:{})}});
    assert.equal((await b.request(launch("lms"))).status,401);
    assert.equal((await b.request(state)).data.authenticated,false);
  }
});

test("exact origin and CSRF required; strict body contract",async()=>{
  const b=new Browser();await b.request(state);
  const body={email:users.user.email,password,remember_me:false};
  for(const opts of [{sourceOrigin:null},{sourceOrigin:"https://sibling.example.invalid"},{csrf:null},{csrf:"not-valid"},{csrf:"é".repeat(128)}])
    assert.equal((await b.request(login,{method:"POST",body,...opts})).status,403);
  for(const value of [{...body,role:"superadmin"},{...body,remember_me:"true"},{...body,password:""},{...body,password:"x".repeat(9000)}])
    assert.ok([400,413].includes((await b.request(login,{method:"POST",body:value})).status));
  assert.equal((await b.signIn()).status,200);
  assert.equal((await b.request(logout,{method:"POST",sourceOrigin:null})).status,403);
  assert.equal((await b.request(state)).data.authenticated,true);
});

test("peer and identifier limits are atomically bounded for concurrent workers",async(testContext)=>{
  const t=Date.now();
  const results=await Promise.all(Array.from({length:12},()=>reserve(db,secret,"test","fixture",3,t)));
  assert.equal(results.filter(v=>v===0).length,3);
  assert.equal(await reserve(db,secret,"test","fixture",3,t+300000),0);
  assert.equal(await reserve(db,secret,"test","fixture",3,t),0); // stale request consumes current bucket, never rewinds it
  assert.equal(await reserve(db,secret,"test","fixture",3,t+300000),0);
  assert.ok(await reserve(db,secret,"test","fixture",3,t+300000)>0);
  const clock=testContext.mock.method(Date,"now",()=>Math.floor(t/300000)*300000+1000);
  const b=new Browser();config.identifierLimit=2;
  try{
    assert.equal((await b.signIn("user",false,{password:"wrong"})).status,401);
    assert.equal((await b.signIn("user",false,{password:"wrong",email:" USER@EXAMPLE.INVALID "})).status,401);
    const denied=await b.signIn(); assert.equal(denied.status,429);assert.ok(Number(denied.headers.get("Retry-After"))>0);
    assert.equal((await b.signIn("admin")).status,200);
    assert.ok((await db.loginWindow.findMany()).every(w=>w.digest.length===64));
  }finally{config.identifierLimit=10;clock.mock.restore();}
});

test("peer limit applies across identifiers and does not trust client-supplied forwarded address",async()=>{
  const b=new Browser();config.ipLimit=2;
  try{
    assert.equal((await b.signIn("user")).status,200);
    assert.equal((await b.signIn("admin")).status,200);
    const attempt=await b.request(login,{method:"POST",body:{email:users.superadmin.email,password,remember_me:false},headers:{"X-Forwarded-For":"192.0.2.10"}});
    assert.equal(attempt.status,429);
  }finally{config.ipLimit=60;}
});

test("production proxy enforces HTTPS, host and secure strict cookies",async()=>{
  const prod=serverConfig({PORTAL_MODE:"production",PORTAL_SECRET_KEY:secret,PORTAL_PUBLIC_ORIGIN:"https://portal.example.invalid",PORTAL_TRUST_PROXY_IP:"127.0.0.1"});
  const secureApp=createApp(db,prod).listen(0,"127.0.0.1");
  await new Promise(resolve=>secureApp.once("listening",resolve));
  const url="http://127.0.0.1:"+secureApp.address().port;
  const proxyHeaders={Host:"portal.example.invalid","X-Forwarded-Proto":"https"};
  try{
    assert.equal((await fetch(url+state,{headers:{Host:"portal.example.invalid"}})).status,403);
    // The native HTTP client retains an explicit Host; fetch normalizes it.
    function throughProxy(path,headers,body) {
      return new Promise((resolve,reject)=>{
        const req=nativeRequest(url+path,{method:body?"POST":"GET",headers},res=>{
          let text="";res.on("data",chunk=>text+=chunk);res.on("end",()=>resolve({status:res.statusCode,headers:res.headers,data:JSON.parse(text)}));
        });
        req.on("error",reject);req.end(body);
      });
    }
    const check=await throughProxy(state,proxyHeaders);
    assert.equal(check.status,200);
    const csrf=check.data.csrf_token;
    const saved=check.headers["set-cookie"].find(h=>h.startsWith(prod.csrfName+"="));
    assert.match(saved,/Secure/);
    const body=JSON.stringify({email:users.user.email,password,remember_me:false});
    const signed=await throughProxy(login,{...proxyHeaders,Origin:"https://portal.example.invalid","Content-Type":"application/json","Content-Length":Buffer.byteLength(body),"X-CSRFToken":csrf,Cookie:saved.split(";")[0]},body);
    assert.equal(signed.status,200);
    const result=signed.headers["set-cookie"].find(h=>h.startsWith(prod.sessionName+"="));
    assert.match(result,/Secure/);assert.match(result,/HttpOnly/);assert.match(result,/SameSite=Strict/);
  }finally{await new Promise(resolve=>secureApp.close(resolve));}
});


test("operator commands grant, revoke and deactivate accounts without public privilege endpoint",async()=>{
  const run=promisify(execFile);
  const cmd=(...args)=>run(process.execPath,["scripts/operator.js",...args],{
    env:{...baseEnv,PORTAL_DATABASE_URL:testUrl},timeout:30000
  });
  const b=new Browser();assert.equal((await b.signIn()).status,200);
  await cmd("grant",users.user.email,"lms");
  await cmd("grant",users.user.email,"lms");
  assert.deepEqual(await b.list(),["lms"]);
  await cmd("revoke",users.user.email,"lms");
  assert.deepEqual(await b.list(),[]);
  const afterGrant=await db.user.findUniqueOrThrow({where:{id:users.user.id}});
  assert.equal(afterGrant.createdAt,null);assert.equal(afterGrant.updatedAt,null);
  await cmd("disable",users.user.email);
  const disabled=await db.user.findUniqueOrThrow({where:{id:users.user.id}});
  assert.equal(disabled.createdAt,null);assert.ok(disabled.updatedAt instanceof Date);
  assert.equal((await b.request(apps)).status,401);
  await cmd("enable",users.user.email);
  const enabled=await db.user.findUniqueOrThrow({where:{id:users.user.id}});
  assert.equal(enabled.createdAt,null);assert.ok(enabled.updatedAt>disabled.updatedAt);
  assert.equal((await b.request(apps)).status,401);
  // Revocation cleared the cookie; a stale session-bound CSRF must also fail.
  assert.equal((await b.signIn()).status,403);
  assert.equal((await b.request(state)).data.authenticated,false);
  assert.equal((await b.signIn()).status,200);
  await cmd("revoke-sessions",users.user.email);
  assert.equal((await db.user.findUniqueOrThrow({where:{id:users.user.id}})).updatedAt.toISOString(),enabled.updatedAt.toISOString());
  assert.equal((await b.request(apps)).status,401);
  await assert.rejects(()=>cmd("create","new@example.invalid","superadmin"),err=>
    err.stderr.includes("private interactive terminal") && !err.stderr.includes(password)); // no default account
  assert.equal(await db.user.findUnique({where:{email:"new@example.invalid"}}),null);
  await assert.rejects(()=>cmd("create",users.user.email,"superadmin"),err=>
    err.stderr.includes("Account already exists.") && !err.stderr.includes(password));
  await assert.rejects(()=>cmd("create","new@example.invalid","root"),err=>
    err.stderr.includes("Unknown role.") && !err.stderr.includes(password));
  await assert.rejects(()=>cmd("change-password","missing@example.invalid"),err=>
    err.stderr.includes("Portal account does not exist") && !err.stderr.includes(password));
  assert.equal((await db.user.findUniqueOrThrow({where:{id:users.user.id}})).role,"user");
});

const frequent = prefix+"apps/frequent";
const opened = (browser,key,options={}) => browser.request(launch(key),{method:"POST",...options});
async function visits(browser) {
  const r=await browser.request(frequent);
  assert.equal(r.status,200);
  assert.match(r.headers.get("Cache-Control"),/no-store/);
  assert.ok(Number.isSafeInteger(r.data.user_id)&&r.data.user_id>0);
  for(const app of r.data.apps){
    assert.deepEqual(Object.keys(app).sort(),["description","key","last_visited_at","name","visit_count"]);
    assert.ok(Number.isInteger(app.visit_count)&&app.visit_count>=1);
    assert.equal(new Date(app.last_visited_at).toISOString(),app.last_visited_at);
  }
  return r.data.apps.map(a=>[a.key,a.visit_count]);
}

test("launch history starts empty and records only deliberately accepted authorized POST launches",async()=>{
  const anon=new Browser();
  assert.equal((await anon.request(frequent)).status,401);
  await anon.request(state);
  assert.equal((await opened(anon,"crm")).status,401);

  const b=new Browser();assert.equal((await b.signIn()).status,200);
  await db.grant.create({data:{userId:users.user.id,appKey:"lms"}});
  assert.deepEqual(await b.list(),["lms"]);
  assert.deepEqual(await visits(b),[]);
  // Legacy safe GET resolves the same destination, but never adds history.
  assert.deepEqual((await b.request(launch("lms"))).data,{url:"/lms/login"});
  assert.deepEqual(await visits(b),[]);
  for(const key of ["crm","unknown"])assert.equal((await opened(b,key)).status,404);
  for(const request of [
    {csrf:null}, {csrf:"invalid"}, {sourceOrigin:"https://untrusted.example.invalid"},
  ]){
    assert.equal((await opened(b,"lms",request)).status,403);
  }
  assert.equal((await opened(b,"lms",{body:{url:"/crm/v2/login",userId:users.admin.id}})).status,400);
  assert.equal((await opened(b,"lms",{body:{}})).status,400);
  assert.equal((await b.request(launch("lms")+"?next=/other",{method:"POST"})).status,400);
  assert.equal(await db.appVisit.count(),0);
  const result=await opened(b,"lms");
  assert.equal(result.status,200);assert.deepEqual(result.data,{url:"/lms/login"});
  assert.deepEqual(await visits(b),[["lms",1]]);
  assert.equal((await db.appVisit.findFirstOrThrow()).userId,users.user.id);
});

test("launch history is isolated by account and filtered on current grants, disabled apps and role changes",async()=>{
  const user=new Browser(),admin=new Browser(),superadmin=new Browser(),zero=new Browser();
  assert.equal((await user.signIn()).status,200);
  assert.equal((await admin.signIn("admin")).status,200);
  assert.equal((await superadmin.signIn("superadmin")).status,200);
  assert.equal((await zero.signIn("zero")).status,200);
  assert.deepEqual(await visits(zero),[]);
  for(const u of [users.user,users.admin]) await db.grant.create({data:{userId:u.id,appKey:"lms"}});
  assert.equal((await opened(user,"lms")).status,200);
  assert.equal((await opened(user,"lms")).status,200);
  assert.equal((await opened(admin,"lms")).status,200);
  assert.equal((await opened(superadmin,"crm")).status,200);
  assert.equal((await opened(superadmin,"lms")).status,200);
  assert.deepEqual(await visits(user),[["lms",2]]);
  assert.deepEqual(await visits(admin),[["lms",1]]);
  assert.deepEqual(new Set((await visits(superadmin)).map(a=>a[0])),new Set(["crm","lms"]));
  assert.deepEqual(await visits(zero),[]);
  await db.grant.deleteMany({where:{userId:users.user.id,appKey:"lms"}});
  assert.deepEqual(await visits(user),[]);
  assert.equal((await opened(user,"lms")).status,404);
  assert.equal((await db.appVisit.findUniqueOrThrow({where:{userId_appKey:{userId:users.user.id,appKey:"lms"}}})).visitCount,2);
  // History survives a revoked grant but is not shown or updated until restored.
  await db.grant.create({data:{userId:users.user.id,appKey:"lms"}});
  assert.deepEqual(await visits(user),[["lms",2]]);
  await db.application.update({where:{key:"lms"},data:{enabled:false}});
  for(const b of [user,admin,superadmin]){
    assert.ok((await visits(b)).every(([key])=>key!=="lms"));
    assert.equal((await opened(b,"lms")).status,404);
  }
  assert.deepEqual(await visits(superadmin),[["crm",1]]);
  await db.user.update({where:{id:users.superadmin.id},data:{role:"user"}});
  assert.deepEqual(await visits(superadmin),[]);
  assert.equal((await opened(superadmin,"crm")).status,404);
  await db.user.delete({where:{id:users.admin.id}});
  assert.equal(await db.appVisit.count({where:{userId:users.admin.id}}),0);
});

test("frequent apps order by accepted count, timestamp recency and deterministic key; count saturates safely",async()=>{
  const b=new Browser();assert.equal((await b.signIn("superadmin")).status,200);
  assert.equal((await opened(b,"crm")).status,200);
  assert.equal((await opened(b,"lms")).status,200);
  assert.equal((await opened(b,"lms")).status,200);
  assert.deepEqual(await visits(b),[["lms",2],["crm",1]]);
  await new Promise(resolve=>setTimeout(resolve,20));
  assert.equal((await opened(b,"crm")).status,200);
  assert.deepEqual(await visits(b),[["crm",2],["lms",2]]);
  // Exact tie is constructed only in this isolated fixture, never in app data.
  await db.appVisit.updateMany({data:{lastVisitedAt:new Date("2026-01-01T00:00:00.000Z")}});
  assert.deepEqual(await visits(b),[["crm",2],["lms",2]]);
  await db.appVisit.update({where:{userId_appKey:{userId:users.superadmin.id,appKey:"lms"}},data:{visitCount:2147483647}});
  assert.equal((await opened(b,"lms")).status,200);
  assert.deepEqual(await visits(b),[["lms",2147483647],["crm",2]]);
});

test("retired sessions cannot read or add launch history",async()=>{
  for(const change of ["logout","expire","disable","revoke"]){
    const b=new Browser();await db.user.update({where:{id:users.superadmin.id},data:{active:true}});
    assert.equal((await b.signIn("superadmin")).status,200);
    const before=await db.appVisit.count({where:{userId:users.superadmin.id}});
    if(change==="logout"){
      const oldCookies=new Map(b.cookies),oldCsrf=b.csrf;
      assert.equal((await b.request(logout,{method:"POST"})).status,204);
      b.cookies=oldCookies;b.csrf=oldCsrf; // Replay only in this isolated HTTP fixture.
    }else if(change==="expire"){
      await db.session.updateMany({where:{userId:users.superadmin.id},data:{expiresAt:new Date(0)}});
    }else if(change==="disable"){
      await db.user.update({where:{id:users.superadmin.id},data:{active:false}});
    }else{
      await db.user.update({where:{id:users.superadmin.id},data:{sessionVersion:{increment:1}}});
    }
    assert.equal((await opened(b,"crm")).status,401);
    assert.equal((await b.request(frequent)).status,401);
    assert.equal(await db.appVisit.count({where:{userId:users.superadmin.id}}),before);
  }
});

test("concurrent authorization increments cannot lose or duplicate an accepted launch",async()=>{
  const b=new Browser();assert.equal((await b.signIn("superadmin")).status,200);
  const outcomes=await Promise.all(Array.from({length:12},()=>opened(b,"crm")));
  assert.ok(outcomes.every(r=>[200,503].includes(r.status)));
  const accepted=outcomes.filter(r=>r.status===200);
  assert.ok(accepted.length>=1);
  assert.ok(accepted.every(r=>r.data.url==="/crm/v2/login"));
  assert.deepEqual(await visits(b),[["crm",accepted.length]]);
  // A subsequent request remains available after any transient conflict.
  assert.equal((await opened(b,"crm")).status,200);
  assert.deepEqual(await visits(b),[["crm",accepted.length+1]]);
});


test("dashboard envelopes bind both app and visit data to the live actor across A to B to A cookie switches",async()=>{
  const b=new Browser();
  await b.request(state);
  for(const path of [apps,frequent]){
    const denied=await b.request(path);
    assert.equal(denied.status,401);
    assert.deepEqual(denied.data,{code:"authentication_required"});
  }
  // Both principals can open the same app but have distinct history.
  for(const u of [users.user,users.admin])
    await db.grant.create({data:{userId:u.id,appKey:"lms"}});
  assert.equal((await b.signIn("user")).status,200);
  assert.equal((await opened(b,"lms")).status,200);
  const aCatalog=(await b.request(apps)).data;
  const aHistory=(await b.request(frequent)).data;
  const aCsrf=b.csrf;
  assert.deepEqual(aCatalog,{user_id:users.user.id,apps:[{key:"lms",name:"VSPH LMS",description:"Learning management"}]});
  assert.equal(aHistory.user_id,users.user.id);
  assert.equal(aHistory.apps[0].visit_count,1);

  assert.equal((await b.signIn("admin")).status,200);
  assert.equal((await opened(b,"lms",{csrf:aCsrf})).status,403);
  assert.equal((await opened(b,"lms")).status,200);
  assert.equal((await opened(b,"lms")).status,200);
  const bCatalog=(await b.request(apps)).data;
  const bHistory=(await b.request(frequent+"?user_id="+users.user.id)).data;
  assert.deepEqual(bCatalog,{user_id:users.admin.id,apps:aCatalog.apps});
  assert.equal(bHistory.user_id,users.admin.id); // Client query cannot choose actor.
  assert.equal(bHistory.apps[0].visit_count,2);

  assert.equal((await b.signIn("user")).status,200);
  const final=(await b.request(state)).data;
  assert.equal(final.user.id,aCatalog.user_id);
  // A client rechecking only final session would miss the intervening B fetch.
  // Explicit response IDs make the mixed pair unambiguously rejectable.
  assert.notEqual(bHistory.user_id,final.user.id);
  assert.equal((await b.request(frequent)).data.user_id,final.user.id);
  assert.equal((await b.request(frequent)).data.apps[0].visit_count,1);

  // The binding remains correct with an empty list or same-account role changes.
  await db.grant.deleteMany({where:{userId:users.user.id,appKey:"lms"}});
  await db.user.update({where:{id:users.user.id},data:{role:"admin"}});
  assert.deepEqual((await b.request(apps)).data,{user_id:users.user.id,apps:[]});
  assert.deepEqual((await b.request(frequent)).data,{user_id:users.user.id,apps:[]});
  assert.equal((await opened(b,"lms")).status,404);
});

test("optional operator-managed display name updates only the target account and its authenticated session DTO",async()=>{
  const run=promisify(execFile);
  const cmd=(...args)=>run(process.execPath,["scripts/operator.js",...args],{
    env:{...baseEnv,PORTAL_DATABASE_URL:testUrl},timeout:30000
  });
  const anonymous=new Browser();
  assert.equal((await anonymous.request(state)).data.user,null);
  const b=new Browser(),other=new Browser();
  const signed=await b.signIn("user",true);
  assert.equal(signed.status,200);
  assert.deepEqual(signed.data.user,{id:users.user.id,email:users.user.email,role:"user",display_name:null,must_change_password:false});
  assert.equal((await other.signIn("admin")).data.user.display_name,null);
  await db.grant.create({data:{userId:users.user.id,appKey:"lms"}});
  assert.equal((await opened(b,"lms")).status,200);
  const before=await db.user.findUniqueOrThrow({where:{id:users.user.id}});
  const raw=b.cookies.get(config.sessionName);
  const priorSession=await db.session.findUniqueOrThrow({where:{digest:sessionDigest(raw)}});

  const result=await cmd("set-name",users.user.email,"  Jose\u0301\u00a0   Test-O’Neil  ");
  assert.match(result.stdout,/Portal operator action completed/);
  assert.ok(!result.stdout.includes("Test-O’Neil")&&!result.stderr.includes(password));
  const current=await db.user.findUniqueOrThrow({where:{id:users.user.id}});
  assert.equal(current.displayName,"José Test-O’Neil");
  assert.equal(current.createdAt,null);
  assert.ok(current.updatedAt instanceof Date);
  await cmd("set-name",users.user.email,"  José  Test-O’Neil  ");
  assert.equal((await db.user.findUniqueOrThrow({where:{id:users.user.id}})).updatedAt.toISOString(),current.updatedAt.toISOString());
  assert.equal(current.email,before.email);
  assert.equal(current.role,before.role);
  assert.equal(current.active,before.active);
  assert.equal(current.sessionVersion,before.sessionVersion);
  assert.ok(current.passwordHash===before.passwordHash,"Name update must not change the password hash");
  const live=await db.session.findUniqueOrThrow({where:{digest:sessionDigest(raw)}});
  assert.equal(live.expiresAt.getTime(),priorSession.expiresAt.getTime());
  assert.equal(live.userVersion,priorSession.userVersion);
  assert.equal(await db.grant.count({where:{userId:users.user.id}}),1);
  assert.equal((await db.appVisit.findUniqueOrThrow({where:{userId_appKey:{userId:users.user.id,appKey:"lms"}}})).visitCount,1);
  const session=await b.request(state);
  assert.deepEqual(session.data.user,{id:users.user.id,email:users.user.email,role:"user",display_name:"José Test-O’Neil",must_change_password:false});
  assert.equal(b.cookies.get(config.sessionName),raw);
  assert.equal((await other.request(state)).data.user.display_name,null);

  // The authorized current-user PATCH route does not accept POST; login
  // still cannot inject arbitrary profile/role fields.
  assert.equal((await b.request(prefix+"profile",{method:"POST",body:{display_name:"Forged"}})).status,405);
  assert.equal((await b.signIn("user",false,{display_name:"Forged"})).status,400);
  assert.equal((await b.request(state)).data.user.display_name,"José Test-O’Neil");
  await cmd("set-name",users.admin.email,"陳 測試");
  assert.equal((await other.request(state)).data.user.display_name,"陳 測試");
  assert.equal((await b.request(state)).data.user.display_name,"José Test-O’Neil");
  assert.equal((await db.user.findUniqueOrThrow({where:{id:users.admin.id}})).role,"admin");
  assert.equal((await new Browser().signIn("superadmin")).data.user.display_name,null);
});

test("display name rejects invalid text safely, enforces maximum and never changes auth or other accounts",async()=>{
  const run=promisify(execFile);
  const cmd=(...args)=>run(process.execPath,["scripts/operator.js",...args],{
    env:{...baseEnv,PORTAL_DATABASE_URL:testUrl},timeout:30000
  });
  await cmd("set-name",users.user.email,"Valid Test");
  for(const input of ["   ","<b>Fake</b>","Test\nName","Test\u202EName","Test\u200BName","1".repeat(8),"A".repeat(101)]){
    await assert.rejects(()=>cmd("set-name",users.user.email,input),err=>
      err.stderr.includes("Display name must")&&!err.stderr.includes(password)&&
      (input.trim()===""||!err.stderr.includes(input)));
    assert.equal((await db.user.findUniqueOrThrow({where:{id:users.user.id}})).displayName,"Valid Test");
  }
  await assert.rejects(()=>cmd("set-name","absent@example.invalid","Valid Test"),err=>
    err.stderr.includes("Portal account does not exist")&&!err.stderr.includes(password));
  assert.equal(await db.user.findUnique({where:{email:"absent@example.invalid"}}),null);
  const boundary="Å".repeat(100);
  await cmd("set-name",users.user.email,boundary);
  assert.equal((await db.user.findUniqueOrThrow({where:{id:users.user.id}})).displayName,boundary);
  assert.equal((await db.user.findUniqueOrThrow({where:{id:users.admin.id}})).displayName,null);
});

const manage=prefix+"manage";
const changePassword=prefix+"auth/change-password";
const mutate=(browser,path,method,body)=>browser.request(manage+path,{method,...(body===undefined?{}:{body})});
async function ownerBrowser(){
  const b=new Browser();assert.equal((await b.signIn("superadmin")).status,200);
  return b;
}
async function addOrganization(b,key="research-team"){
  const r=await mutate(b,"/organizations","POST",{key,name:"Research Team"});
  assert.equal(r.status,201);return r.data.organization;
}
async function addApplication(b,key="analysis-tool"){
  const r=await mutate(b,"/apps","POST",{key,name:"Analysis Tool",description:"Research workspace",launch_path:`/${key}/login`});
  assert.equal(r.status,201);return r.data.app;
}

test("management reads and mutations require the verified superadmin and CSRF, never disclose credentials",async()=>{
  const anon=new Browser();await anon.request(state);
  assert.equal((await anon.request(manage)).status,401);
  assert.equal((await mutate(anon,"/organizations","POST",{key:"unauthorized",name:"Unauthorized"})).status,401);
  for(const r of ["user","admin"]){
    const b=new Browser();assert.equal((await b.signIn(r)).status,200);
    await db.grant.create({data:{userId:users[r].id,appKey:"crm"}});
    assert.equal((await b.request(manage)).status,403);
    assert.equal((await mutate(b,"/organizations","POST",{key:"unauthorized",name:"Unauthorized"})).status,403);
  }
  const owner=await ownerBrowser();
  const r=await owner.request(manage);
  assert.equal(r.status,200);assert.equal(r.data.user_id,users.superadmin.id);
  assert.match(r.headers.get("Cache-Control"),/no-store/);
  assert.deepEqual(r.data.organizations,[]);
  assert.ok(!JSON.stringify(r.data).includes("passwordHash"));
  assert.ok(!JSON.stringify(r.data).includes("temporary_password"));
  assert.ok(!JSON.stringify(r.data).includes(password));
  assert.equal((await owner.request(manage+"/organizations",{method:"POST",csrf:null,body:{key:"blocked",name:"Blocked"}})).status,403);
  assert.equal((await owner.request(manage+"/organizations",{method:"POST",sourceOrigin:"https://sibling.example.invalid",body:{key:"blocked",name:"Blocked"}})).status,403);
  assert.equal(await db.organization.count(),0);
  assert.equal((await mutate(owner,"/organizations","POST",{key:"bad",name:"Bad",enabled:false})).status,400);
});

test("organization links require explicit scoped grants and never change direct grants or product tenancy",async()=>{
  const owner=await ownerBrowser();
  const member=new Browser();await member.signIn();
  const other=new Browser();await other.signIn("admin");
  const org=await addOrganization(owner),otherOrg=await addOrganization(owner,"other-team");
  const app=await addApplication(owner);
  assert.equal(app.enabled,false);assert.equal(app.builtin,false);
  assert.ok(!(await owner.list()).includes(app.key));
  assert.equal((await mutate(owner,`/organizations/${org.id}/members/${users.user.id}`,"PUT")).status,204);
  assert.equal((await mutate(owner,`/organizations/${otherOrg.id}/members/${users.admin.id}`,"PUT")).status,204);
  assert.equal((await mutate(owner,`/organizations/${org.id}/apps/${app.key}`,"PUT")).status,204);
  const scoped=(userId=users.user.id)=>`/organizations/${org.id}/members/${userId}/apps/${app.key}`;
  assert.equal((await mutate(owner,scoped(),"PUT")).status,409); // disabled app
  assert.equal((await mutate(owner,`/apps/${app.key}`,"PATCH",{enabled:true})).status,200);
  assert.deepEqual(await member.list(),[]); // membership + availability is not an entitlement.
  assert.equal((await opened(member,app.key)).status,404);
  assert.equal((await mutate(owner,scoped(users.admin.id),"PUT")).status,409); // cross-org membership
  assert.equal((await mutate(owner,scoped(),"PUT")).status,204);
  assert.deepEqual(await member.list(),[app.key]);
  assert.deepEqual(await other.list(),[]);
  assert.deepEqual((await opened(member,app.key)).data,{url:"/analysis-tool/login"});
  assert.deepEqual(await visits(member),[[app.key,1]]);
  const view=await owner.request(manage);
  assert.ok(view.data.grants.some(g=>g.user_id===users.user.id&&g.app_key===app.key&&g.organization_id===org.id));

  assert.equal((await mutate(owner,`/organizations/${org.id}`,"PATCH",{enabled:false})).status,200);
  assert.deepEqual(await member.list(),[]);assert.deepEqual(await visits(member),[]);
  assert.equal((await opened(member,app.key)).status,404);
  assert.equal((await mutate(owner,`/organizations/${org.id}`,"PATCH",{enabled:true})).status,200);
  assert.deepEqual(await member.list(),[app.key]);assert.deepEqual(await visits(member),[[app.key,1]]);

  const direct=`/users/${users.user.id}/grants/${app.key}`;
  assert.equal((await mutate(owner,direct,"PUT")).status,204);
  assert.equal((await mutate(owner,`/organizations/${org.id}/members/${users.user.id}`,"DELETE")).status,204);
  assert.equal(await db.organizationGrant.count({where:{userId:users.user.id}}),0);
  assert.deepEqual(await member.list(),[app.key]); // independent direct grant persists.
  assert.equal((await mutate(owner,direct,"DELETE")).status,204);
  assert.deepEqual(await member.list(),[]);
  assert.equal((await mutate(owner,`/organizations/${org.id}/members/${users.user.id}`,"PUT")).status,204);
  assert.deepEqual(await member.list(),[]); // no automatic grant restoration.
  assert.equal((await mutate(owner,scoped(),"PUT")).status,204);
  assert.equal((await mutate(owner,`/organizations/${org.id}/apps/${app.key}`,"DELETE")).status,204);
  assert.deepEqual(await member.list(),[]);assert.equal(await db.organizationGrant.count(),0);
  assert.equal(await db.appVisit.count({where:{userId:users.user.id,appKey:app.key}}),1);
  assert.equal((await owner.request(manage)).data.organizations.length,2);
});

test("dynamic application registry rejects unsafe and duplicate routes and protects existing products",async()=>{
  const owner=await ownerBrowser();
  const base={key:"review-tool",name:"Review Tool",description:"Review workspace",launch_path:"/review-tool/login"};
  for(const value of [
    "//evil.invalid/login","https://evil.invalid/login","/review-tool/../login","/review-tool/%2f/login",
    "/review-tool/login?next=https://evil.invalid","/review-tool/login#fragment","/review-tool/\\evil/login",
    "/dashboard/login","/review-tool/admin/login","/review-tool/branding/login","/review-tool/audit-log/login","/review-tool//login",
    "/review-tool/login/","/review-tool/Login","/review-tool/notlogin","/other/login",
  ])assert.equal((await mutate(owner,"/apps","POST",{...base,launch_path:value})).status,400);
  for(const k of ["crm","lms","admin","portal-api","branding","licenses","recent","audit-log","Upper","x"]){
    assert.equal((await mutate(owner,"/apps","POST",{...base,key:k,launch_path:`/${k}/login`})).status,400);
  }
  assert.equal((await mutate(owner,"/apps","POST",{...base,enabled:true})).status,400);
  assert.equal((await mutate(owner,"/apps","POST",{...base,name:"<b>Fake</b>"})).status,400);
  assert.equal((await mutate(owner,"/apps","POST",base)).status,201);
  assert.equal((await mutate(owner,"/apps","POST",base)).status,409);
  assert.equal((await mutate(owner,"/apps/crm","PATCH",{launch_path:"/crm/changed/login"})).status,400);
  assert.equal((await mutate(owner,"/apps/lms","PATCH",{key:"fake-lms"})).status,400);
  assert.deepEqual((await owner.request(launch("crm"))).data,{url:"/crm/v2/login"});
  assert.deepEqual((await owner.request(launch("lms"))).data,{url:"/lms/login"});
  // Even a deliberately corrupt fixture route stored by privileged SQL may not be launched.
  await db.application.update({where:{key:base.key},data:{enabled:true,launchPath:"//evil.invalid"}});
  assert.ok(!(await owner.list()).includes(base.key));
  assert.equal((await opened(owner,base.key)).status,404);
  assert.equal((await owner.request(manage)).data.apps.find(a=>a.key===base.key).launch_path,null);
  assert.equal((await mutate(owner,`/apps/${base.key}`,"PATCH",{launch_path:"/review-tool/v2/login",enabled:true})).status,200);
  assert.deepEqual((await opened(owner,base.key)).data,{url:"/review-tool/v2/login"});
  assert.equal((await mutate(owner,`/apps/${base.key}`,"PATCH",{enabled:false})).status,200);
  assert.equal((await opened(owner,base.key)).status,404);
  assert.ok(!(await visits(owner)).some(([k])=>k===base.key));
});

test("built-in display metadata is editable only by a fully authorized superadmin, never paths, keys, or access",async()=>{
  const owner=await ownerBrowser(),member=new Browser(),admin=new Browser(),anon=new Browser();
  assert.equal((await member.signIn()).status,200);
  assert.equal((await admin.signIn("admin")).status,200);
  await anon.request(state);
  const org=await addOrganization(owner);
  assert.equal((await mutate(owner,`/organizations/${org.id}/members/${users.user.id}`,"PUT")).status,204);
  assert.equal((await mutate(owner,`/organizations/${org.id}/apps/lms`,"PUT")).status,204);
  assert.equal((await mutate(owner,`/organizations/${org.id}/members/${users.user.id}/apps/lms`,"PUT")).status,204);
  assert.equal((await mutate(owner,`/users/${users.admin.id}/grants/crm`,"PUT")).status,204);
  assert.deepEqual((await opened(member,"lms")).data,{url:"/lms/login"});
  assert.deepEqual((await opened(admin,"crm")).data,{url:"/crm/v2/login"});
  const before=await owner.request(manage);
  assert.equal(before.status,200);
  const targets=[
    {key:"crm",name:"Client Workspace",description:"Customer relationships",path:"/crm/v2/login",browser:admin},
    {key:"lms",name:"Learning Centre",description:"Training and learning",path:"/lms/login",browser:member},
  ];
  for(const a of targets){
    const route=`/apps/${a.key}`,body={name:a.name,description:a.description};
    const original=before.data.apps.find(app=>app.key===a.key);
    for(const [b,status] of [[anon,401],[member,403],[admin,403]])
      assert.equal((await mutate(b,route,"PATCH",body)).status,status);
    for(const opts of [{csrf:null},{sourceOrigin:"https://sibling.example.invalid"}])
      assert.equal((await owner.request(manage+route,{method:"PATCH",body,...opts})).status,403);
    for(const invalid of [
      {...body,key:"changed"},
      {...body,launch_path:a.path}, // even submitting the current path is not a metadata edit.
      {...body,launch_path:"/changed/login"},
      {...body,launch_path:"https://evil.invalid/login"},
      {...body,name:" "},{...body,name:"x".repeat(81)},{...body,name:"<b>Fake</b>"},
      {...body,description:"x".repeat(241)},{...body,description:"Hidden\u202emetadata"},
      {...body,enabled:"false"}
    ])assert.equal((await mutate(owner,route,"PATCH",invalid)).status,400);
    assert.deepEqual((await owner.request(manage)).data.apps.find(app=>app.key===a.key),original);
    const changed=await mutate(owner,route,"PATCH",{name:"  "+a.name+"  ",description:"  "+a.description+"  "});
    assert.equal(changed.status,200);
    assert.equal(changed.data.app.created_at,null);
    assert.ok(new Date(changed.data.app.updated_at).toISOString()===changed.data.app.updated_at);
    const {created_at,updated_at,...changedLabel}=changed.data.app;
    assert.deepEqual(changedLabel,{key:a.key,name:a.name,description:a.description,launch_path:a.path,
      enabled:true,builtin:true});
    // A label edit changes presentation but not who can launch or where they go.
    assert.deepEqual((await a.browser.request(apps)).data.apps,[{key:a.key,...body}]);
    const history=(await a.browser.request(frequent)).data.apps;
    assert.equal(history.length,1);
    assert.equal(history[0].name,a.name);assert.equal(history[0].description,a.description);
    assert.equal(history[0].visit_count,1);
    assert.deepEqual((await a.browser.request(launch(a.key))).data,{url:a.path});
    assert.equal((await (a.key==="crm"?member:admin).request(launch(a.key))).status,404);
    // Empty descriptions remain valid; explicit enabled changes still retain grants.
    assert.equal((await mutate(owner,route,"PATCH",{description:"",enabled:false})).status,200);
    assert.deepEqual(await a.browser.list(),[]);
    assert.equal((await opened(a.browser,a.key)).status,404);
    assert.equal((await mutate(owner,route,"PATCH",{description:a.description,enabled:true})).status,200);
    assert.deepEqual((await a.browser.request(apps)).data.apps,[{key:a.key,...body}]);
    assert.deepEqual(await visits(a.browser),[[a.key,1]]);
    const persisted=await db.application.findUniqueOrThrow({where:{key:a.key}});
    assert.equal(persisted.launchPath,a.path);assert.equal(persisted.name,a.name);
    assert.equal(persisted.description,a.description);assert.equal(persisted.enabled,true);
  }
  const after=await owner.request(manage);
  for(const key of ["users","organizations","memberships","organization_apps","grants"])assert.deepEqual(after.data[key],before.data[key]);
  assert.deepEqual(await db.application.findMany({select:{key:true},orderBy:{key:"asc"}}),[{key:"crm"},{key:"lms"}]);
});

test("management record timestamps retain unknown legacy dates and record only actual new entities and edits",async()=>{
  const owner=await ownerBrowser(),member=new Browser();
  assert.equal((await member.signIn()).status,200);
  const legacyOrg=await db.organization.create({data:{key:"legacy-org",name:"Legacy Organization"}});
  const old=(await owner.request(manage)).data;
  const oldUser=old.users.find(u=>u.id===users.user.id),oldApp=old.apps.find(a=>a.key==="crm"),
    oldOrg=old.organizations.find(o=>o.id===legacyOrg.id);
  for(const row of [oldUser,oldApp,oldOrg]){
    assert.equal(row.created_at,null);assert.equal(row.updated_at,null);
  }
  assert.equal((await member.request(manage)).status,403);
  assert.ok(!Object.hasOwn((await member.request(state)).data.user,"created_at"));
  const legacyMutations=[
    [`/users/${oldUser.id}`,{display_name:"  Legacy Member  "},"user",oldUser],
    [`/apps/${oldApp.key}`,{name:"  Legacy CRM  "},"app",oldApp],
    [`/organizations/${oldOrg.id}`,{name:"  Legacy Team  "},"organization",oldOrg],
  ];
  function verifyIso(value,min,max){
    assert.equal(typeof value,"string");
    const ms=Date.parse(value);
    assert.ok(Number.isFinite(ms)&&new Date(ms).toISOString()===value);
    assert.ok(ms>=min&&ms<=max,"Timestamp reflects actual operation time");
  }
  for(const [path,body,kind] of legacyMutations){
    const start=Date.now();
    const result=await mutate(owner,path,"PATCH",body);
    assert.equal(result.status,200);
    const row=result.data[kind];
    assert.equal(row.created_at,null);verifyIso(row.updated_at,start,Date.now());
    assert.deepEqual((await mutate(owner,path,"PATCH",body)).data[kind],row,"No-op edits preserve historical update time");
  }
  const creates=[
    ["/users",{email:"record-date@example.invalid",display_name:"Record Date"},"user"],
    ["/apps",{key:"record-date",name:"Record Date",description:"Record timestamps",launch_path:"/record-date/login"},"app"],
    ["/organizations",{key:"record-date",name:"Record Date"},"organization"],
  ];
  const fresh={};
  for(const [path,body,kind] of creates){
    const start=Date.now(),r=await mutate(owner,path,"POST",body);
    assert.equal(r.status,201);
    const row=r.data[kind];
    verifyIso(row.created_at,start,Date.now());assert.equal(row.created_at,row.updated_at);
    fresh[kind]=row;
  }
  const edits=[
    [`/users/${fresh.user.id}`,{display_name:"Record Date Revised"},"user",fresh.user],
    [`/apps/${fresh.app.key}`,{name:"Record Date Revised",enabled:true},"app",fresh.app],
    [`/organizations/${fresh.organization.id}`,{name:"Record Date Revised"},"organization",fresh.organization],
  ];
  for(const [path,body,kind,before] of edits){
    const start=Date.now(),r=await mutate(owner,path,"PATCH",body);
    assert.equal(r.status,200);
    const after=r.data[kind];
    verifyIso(after.updated_at,start,Date.now());
    assert.equal(after.created_at,before.created_at);
    assert.ok(Date.parse(after.updated_at)>Date.parse(before.updated_at));
    assert.deepEqual((await mutate(owner,path,"PATCH",body)).data[kind],after);
    fresh[kind]=after;
  }
  assert.equal((await mutate(owner,`/users/${fresh.user.id}`,"PATCH",{created_at:new Date(0).toISOString()})).status,400);
  assert.equal((await mutate(owner,`/apps/${fresh.app.key}`,"PATCH",{updated_at:new Date(0).toISOString()})).status,400);
  assert.equal((await mutate(owner,`/organizations/${fresh.organization.id}`,"PATCH",{created_at:null})).status,400);
  const pairs=[
    [await db.user.findUniqueOrThrow({where:{id:fresh.user.id}}),fresh.user],
    [await db.application.findUniqueOrThrow({where:{key:fresh.app.key}}),fresh.app],
    [await db.organization.findUniqueOrThrow({where:{id:fresh.organization.id}}),fresh.organization]
  ];
  for(const [persisted,row] of pairs){
    assert.equal(persisted.createdAt.toISOString(),row.created_at);
    assert.equal(persisted.updatedAt.toISOString(),row.updated_at);
  }
  // Membership/link/entitlement and launch activity do not pretend to edit rows.
  assert.equal((await mutate(owner,`/organizations/${fresh.organization.id}/members/${fresh.user.id}`,"PUT")).status,204);
  assert.equal((await mutate(owner,`/organizations/${fresh.organization.id}/apps/${fresh.app.key}`,"PUT")).status,204);
  assert.equal((await mutate(owner,`/organizations/${fresh.organization.id}/members/${fresh.user.id}/apps/${fresh.app.key}`,"PUT")).status,204);
  assert.equal((await opened(owner,fresh.app.key)).status,200);
  const all=(await owner.request(manage)).data;
  assert.deepEqual(all.users.find(u=>u.id===fresh.user.id),fresh.user);
  assert.deepEqual(all.apps.find(a=>a.key===fresh.app.key),fresh.app);
  assert.deepEqual(all.organizations.find(o=>o.id===fresh.organization.id),fresh.organization);
  const catalog=(await owner.request(apps)).data.apps;
  assert.ok(catalog.every(a=>!Object.hasOwn(a,"created_at")&&!Object.hasOwn(a,"updated_at")));
  assert.ok(!Object.hasOwn((await owner.request(state)).data.user,"created_at"));
  const run=promisify(execFile);
  const cmd=(...args)=>run(process.execPath,["scripts/operator.js",...args],{
    env:{...baseEnv,PORTAL_DATABASE_URL:testUrl},timeout:30000
  });
  const beforeCli=await db.application.findUniqueOrThrow({where:{key:"crm"}});
  await cmd("disable-app","crm");
  const afterCli=await db.application.findUniqueOrThrow({where:{key:"crm"}});
  assert.equal(afterCli.createdAt,null);assert.ok(afterCli.updatedAt>beforeCli.updatedAt);
  await cmd("disable-app","crm");
  assert.equal((await db.application.findUniqueOrThrow({where:{key:"crm"}})).updatedAt.toISOString(),afterCli.updatedAt.toISOString());
});

const auditRoute=manage+"/audit";
async function auditRead(browser,query=""){
  const r=await browser.request(auditRoute+query);
  assert.equal(r.status,200);assert.match(r.headers.get("Cache-Control"),/no-store/);
  return r.data;
}

test("actual privileged audit covers committed mutations, cascades, safe failures and actor-bound read-only history",async()=>{
  await db.user.update({where:{id:users.superadmin.id},data:{displayName:"Audit Owner"}});
  const owner=await ownerBrowser(),member=new Browser(),admin=new Browser(),anon=new Browser();
  assert.equal((await member.signIn()).status,200);assert.equal((await admin.signIn("admin")).status,200);
  await anon.request(state);
  assert.deepEqual(await auditRead(owner),{user_id:users.superadmin.id,as_of_id:0,events:[],next_before_id:null});
  for(const [b,status] of [[anon,401],[member,403],[admin,403]]){
    assert.equal((await b.request(auditRoute)).status,status);
    assert.equal((await mutate(b,"/organizations","POST",{key:"blocked",name:"Blocked"})).status,status);
  }
  assert.equal((await owner.request(manage+"/organizations",{method:"POST",csrf:null,body:{key:"blocked",name:"Blocked"}})).status,403);
  assert.equal((await owner.request(manage+"/organizations",{method:"POST",sourceOrigin:"https://evil.invalid",body:{key:"blocked",name:"Blocked"}})).status,403);
  assert.equal((await owner.request(auditRoute,{method:"POST",body:{action:"user.created"}})).status,404);
  assert.equal(await db.auditEvent.count(),0);

  const made=await mutate(owner,"/users","POST",{email:"audit-member@example.invalid",display_name:"Audit Member"});
  assert.equal(made.status,201);
  const user=made.data.user,temp=made.data.temporary_password,memberId=user.id;
  const pending=new Browser();
  assert.equal((await pending.signIn(user.email,false,{password:temp})).status,200);
  assert.equal((await pending.request(auditRoute)).status,403);
  assert.equal((await mutate(pending,"/organizations","POST",{key:"blocked",name:"Blocked"})).status,403);
  const org=await addOrganization(owner,"audit-org"),app=await addApplication(owner,"audit-tool");
  const patchUser=`/users/${memberId}`,patchOrg=`/organizations/${org.id}`,patchApp=`/apps/${app.key}`;
  assert.equal((await mutate(owner,patchUser,"PATCH",{role:"admin",display_name:"Audit Member Revised"})).status,200);
  assert.equal((await mutate(owner,patchOrg,"PATCH",{name:"Audit Team"})).status,200);
  const secretMarker="synthetic-secret-canary-"+randomBytes(18).toString("hex");
  assert.equal((await mutate(owner,patchApp,"PATCH",{description:secretMarker,enabled:true})).status,200);
  let count=await db.auditEvent.count();assert.equal(count,6);
  for(const [path,body] of [[patchUser,{role:"admin",display_name:" Audit Member Revised "}],[patchOrg,{name:"Audit Team"}],[patchApp,{description:secretMarker,enabled:true}]])
    assert.equal((await mutate(owner,path,"PATCH",body)).status,200);
  assert.equal(await db.auditEvent.count(),count,"Normalized no-op writes are not events");
  const membership=`/organizations/${org.id}/members/${memberId}`,availability=`/organizations/${org.id}/apps/${app.key}`,
    direct=patchUser+`/grants/${app.key}`,scoped=membership+`/apps/${app.key}`;
  for(const path of [membership,availability,direct,scoped]){
    assert.equal((await mutate(owner,path,"PUT")).status,204);
    assert.equal((await mutate(owner,path,"PUT")).status,204);
  }
  assert.equal(await db.auditEvent.count(),count+4);
  for(const path of [direct,scoped]){
    assert.equal((await mutate(owner,path,"DELETE")).status,204);
    assert.equal((await mutate(owner,path,"DELETE")).status,204);
  }
  assert.equal((await mutate(owner,scoped,"PUT")).status,204);
  assert.equal((await mutate(owner,membership,"DELETE")).status,204); // also removes scoped grant
  assert.equal((await mutate(owner,membership,"PUT")).status,204);
  assert.equal((await mutate(owner,scoped,"PUT")).status,204);
  assert.equal((await mutate(owner,availability,"DELETE")).status,204); // also removes scoped grant
  assert.equal(await db.organizationGrant.count({where:{userId:memberId}}),0);

  const failures=[
    [patchApp,"PATCH",{invalid_secret:secretMarker},400,"invalid_request"],
    ["/users/2147483647","PATCH",{display_name:"Unavailable"},404,"not_found"],
    ["/organizations","POST",{key:org.key,name:"Duplicate"},409,"conflict"],
    [`/users/${users.superadmin.id}`,"PATCH",{active:false},409,"last_superadmin"],
  ];
  for(const [path,method,body,status,reason] of failures){
    const response=await mutate(owner,path,method,body);
    assert.equal(response.status,status);assert.equal(response.data.code,reason);
  }
  const data=await auditRead(owner,"?limit=100");
  assert.equal(data.user_id,users.superadmin.id);assert.equal(data.next_before_id,null);
  assert.equal(data.as_of_id,data.events[0].id);
  const successful=data.events.filter(e=>e.outcome==="success"),failed=data.events.filter(e=>e.outcome==="failure");
  assert.equal(failed.length,4);
  assert.deepEqual(new Set(successful.map(e=>e.action)),new Set([
    "user.created","user.updated","organization.created","organization.updated","application.created","application.updated",
    "membership.added","membership.removed","organization_application.added","organization_application.removed",
    "direct_grant.added","direct_grant.removed","scoped_grant.added","scoped_grant.removed"]));
  for(const e of data.events){
    assert.deepEqual(e.actor,{kind:"user",id:users.superadmin.id,email:users.superadmin.email,display_name:"Audit Owner"});
    assert.ok(Number.isSafeInteger(e.id)&&new Date(e.occurred_at).toISOString()===e.occurred_at);
    assert.equal(e.status.kind,"http");
    if(e.outcome==="success"){
      assert.equal(e.status.code,e.action.endsWith(".created")?201:e.action.endsWith(".updated")?200:204);
      assert.equal(e.reason_code,null);assert.ok(e.target.id);
    }else{
      assert.equal(e.target.id,null);assert.deepEqual(e.changes,[]);assert.ok(e.reason_code);
    }
  }
  const userUpdated=successful.find(e=>e.action==="user.updated");
  assert.deepEqual(userUpdated.changes,[{field:"display_name"},{field:"role",from:"user",to:"admin"}]);
  assert.deepEqual(userUpdated.target,{type:"user",id:String(memberId),label:user.email,user_id:memberId,organization_id:null,app_key:null});
  const appUpdated=successful.find(e=>e.action==="application.updated");
  assert.deepEqual(appUpdated.changes,[{field:"description"},{field:"enabled",from:false,to:true}]);
  assert.ok(successful.some(e=>e.changes.some(c=>c.field==="cascade_membership")));
  assert.ok(successful.some(e=>e.changes.some(c=>c.field==="cascade_availability")));
  const serialized=JSON.stringify(data);
  for(const secret of [temp,secretMarker,password,(await db.user.findUniqueOrThrow({where:{id:memberId}})).passwordHash])
    assert.ok(!serialized.includes(secret),"Audit response must never include a credential or free-text marker");
  const persisted=JSON.stringify(await db.auditEvent.findMany());
  assert.ok(!persisted.includes(temp)&&!persisted.includes(secretMarker)&&!persisted.includes(password));
});

test("audit pagination and filters freeze a committed watermark, reject malformed queries and isolate actors",async()=>{
  const owner=await ownerBrowser(),org=await addOrganization(owner,"watermark-org");
  const path=`/organizations/${org.id}`;
  for(let n=0;n<12;n++)assert.equal((await mutate(owner,path,"PATCH",{name:"Audit Name "+n})).status,200);
  const filters="action=organization.updated&target_type=organization&actor_id="+users.superadmin.id+"&status_kind=http&status_code=200&outcome=success";
  const first=await auditRead(owner,"?limit=3&"+filters);
  assert.equal(first.events.length,3);assert.ok(first.next_before_id);
  const earlier=await auditRead(owner,"?limit=100&"+filters+"&as_of_id="+first.as_of_id);
  assert.equal(earlier.events.length,12);
  // Later actual writes must not appear in a bounded export's remaining pages.
  assert.equal((await mutate(owner,path,"PATCH",{name:"Newer Event"})).status,200);
  const collected=[...first.events];let cursor=first.next_before_id;
  while(cursor!==null){
    const page=await auditRead(owner,"?limit=3&"+filters+"&as_of_id="+first.as_of_id+"&before_id="+cursor);
    assert.equal(page.as_of_id,first.as_of_id);assert.equal(page.user_id,first.user_id);
    collected.push(...page.events);cursor=page.next_before_id;
  }
  assert.deepEqual(collected,earlier.events);
  const latest=await auditRead(owner,"?limit=100&"+filters);
  assert.equal(latest.events.length,13);assert.ok(latest.as_of_id>first.as_of_id);
  const invalid=["?limit=0","?limit=101","?limit=01","?limit=2&limit=3","?before_id=1","?before_id=2&as_of_id=1",
    "?as_of_id=2147483647","?actor_id=0","?target_type=other","?action=bad","?status_kind=other","?status_code=999",
    "?status_kind=http&status_code=0","?outcome=other","?unexpected=1","?limit[]=2","?before_id=-1&as_of_id=1"];
  for(const query of invalid)assert.equal((await owner.request(auditRoute+query)).status,400);
  const zero=await auditRead(owner,"?as_of_id=0");assert.deepEqual(zero.events,[]);assert.equal(zero.next_before_id,null);
  assert.deepEqual((await auditRead(owner,"?actor_id="+users.user.id)).events,[]);
  const firstById=await db.auditSequence.findUniqueOrThrow({where:{id:1}});
  assert.equal(firstById.lastId,latest.as_of_id);
  assert.equal(await db.auditEvent.count(),latest.as_of_id);
  // Competing actual successful writes allocate distinct committed ids.
  const other=await addOrganization(owner,"another-watermark");
  const responses=await Promise.all([
    mutate(owner,path,"PATCH",{name:"Parallel First"}),
    mutate(owner,`/organizations/${other.id}`,"PATCH",{name:"Parallel Second"})
  ]);
  assert.ok(responses.every(r=>[200,503].includes(r.status)));
  const after=await auditRead(owner,"?limit=100&"+filters);
  assert.equal(after.events.length,latest.events.length+responses.filter(r=>r.status===200).length);
  assert.equal(new Set(after.events.map(e=>e.id)).size,after.events.length);
  assert.ok(after.events.every((e,index)=>index===0||after.events[index-1].id>e.id));
});

test("audit append failure rolls back actual business mutation and counter, without masking generic failure",async()=>{
  const owner=await ownerBrowser(),org=await addOrganization(owner,"rollback-org");
  const before=await db.organization.findUniqueOrThrow({where:{id:org.id}});
  const auditBefore=await auditRead(owner,"?limit=100");
  // Only the explicitly guarded isolated test DB: simulate audit storage outage.
  await db.$executeRawUnsafe("CREATE FUNCTION portal_audit_fixture_failure() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'isolated audit fixture failure'; END; $$");
  await db.$executeRawUnsafe("CREATE TRIGGER portal_audit_fixture_failure BEFORE INSERT ON portal_audit_events FOR EACH ROW EXECUTE FUNCTION portal_audit_fixture_failure()");
  try{
    const change=await mutate(owner,`/organizations/${org.id}`,"PATCH",{name:"Must Roll Back"});
    assert.equal(change.status,503);assert.deepEqual(change.data,{code:"unavailable"});
    const create=await mutate(owner,"/users","POST",{email:"rollback-user@example.invalid",display_name:"Rollback User"});
    assert.equal(create.status,503);assert.deepEqual(create.data,{code:"unavailable"});
    assert.equal(await db.user.findUnique({where:{email:"rollback-user@example.invalid"}}),null);
    assert.deepEqual(await db.organization.findUniqueOrThrow({where:{id:org.id}}),before);
    assert.deepEqual(await auditRead(owner,"?limit=100"),auditBefore);
    assert.equal((await db.auditSequence.findUniqueOrThrow({where:{id:1}})).lastId,auditBefore.as_of_id);
  }finally{await db.$executeRawUnsafe("DROP TRIGGER portal_audit_fixture_failure ON portal_audit_events"); await db.$executeRawUnsafe("DROP FUNCTION portal_audit_fixture_failure()");}
  const accepted=await mutate(owner,`/organizations/${org.id}`,"PATCH",{name:"Actual Commit"});
  assert.equal(accepted.status,200);
  const after=await auditRead(owner,"?limit=100");
  assert.equal(after.events.length,auditBefore.events.length+1);assert.equal(after.as_of_id,auditBefore.as_of_id+1);
});

test("trusted operator audit has honest exit status, no invented actor, and no no-op records",async()=>{
  const owner=await ownerBrowser();
  const run=promisify(execFile);
  const cmd=(...args)=>run(process.execPath,["scripts/operator.js",...args],{
    env:{...baseEnv,PORTAL_DATABASE_URL:testUrl},timeout:30000
  });
  await cmd("set-name",users.user.email,"Audit Operator Name");
  await cmd("set-name",users.user.email," Audit Operator Name ");
  await cmd("grant",users.user.email,"lms");await cmd("grant",users.user.email,"lms");
  await cmd("revoke",users.user.email,"lms");await cmd("revoke",users.user.email,"lms");
  const page=await auditRead(owner,"?status_kind=exit&status_code=0&outcome=success");
  assert.equal(page.events.length,3);
  assert.deepEqual(page.events.map(e=>e.operation),["operator revoke","operator grant","operator set-name"]);
  for(const e of page.events){
    assert.deepEqual(e.actor,{kind:"operator",id:null,email:null,display_name:null});
    assert.deepEqual(e.status,{kind:"exit",code:0});assert.equal(e.reason_code,null);
  }
  assert.ok(!JSON.stringify(page).includes("Audit Operator Name"));
});

const bulk=(browser,resource,body,opts={})=>browser.request(manage+"/bulk-status/"+resource,{method:"PATCH",body,...opts});
const bulkCounts=(actor,selected,changed)=>({user_id:actor,selected_count:selected,changed_count:changed,unchanged_count:selected-changed});

test("bulk status validates explicit bounded unique selections and real authorization before any writes",async()=>{
  const owner=await ownerBrowser(),member=new Browser(),admin=new Browser(),anon=new Browser();
  await member.signIn();await admin.signIn("admin");await anon.request(state);
  const org=await addOrganization(owner,"bulk-validation");
  const before=await db.organization.findUniqueOrThrow({where:{id:org.id}});
  const good={ids:[org.id],enabled:false};
  const count=await db.auditEvent.count();
  for(const [b,status] of [[anon,401],[member,403],[admin,403]]){
    const result=await bulk(b,"organizations",good);
    assert.equal(result.status,status);
  }
  for(const opts of [{csrf:null},{sourceOrigin:"https://sibling.example.invalid"}])
    assert.equal((await bulk(owner,"organizations",good,opts)).status,403);
  assert.equal(await db.auditEvent.count(),count);
  const invalid=[
    ["organizations",{ids:[],enabled:false}],["organizations",{ids:[org.id,org.id],enabled:false}],
    ["organizations",{ids:[String(org.id)],enabled:false}],["organizations",{ids:[0],enabled:false}],
    ["organizations",{ids:[2147483648],enabled:false}],["organizations",{ids:[org.id],enabled:"false"}],
    ["organizations",{ids:Array.from({length:101},(_,i)=>i+1),enabled:false}],
    ["organizations",{ids:[org.id],enabled:false,delete:true}],
    ["users",{ids:[users.user.id],active:"false"}],["users",{ids:[users.user.id],active:false,role:"superadmin"}],
    ["apps",{keys:["crm","crm"],enabled:false}],["apps",{keys:["CRM"],enabled:false}],["apps",{keys:["crm"],enabled:0}]
  ];
  for(const [resource,body] of invalid)assert.equal((await bulk(owner,resource,body)).status,400);
  for(const [resource,body] of [
    ["organizations",{ids:[org.id,2147483647],enabled:false}],
    ["users",{ids:[users.user.id,2147483647],active:false}],
    ["apps",{keys:["crm","missing-app"],enabled:false}]
  ])assert.equal((await bulk(owner,resource,body)).status,404);
  assert.deepEqual(await db.organization.findUniqueOrThrow({where:{id:org.id}}),before);
  assert.equal((await db.user.findUniqueOrThrow({where:{id:users.user.id}})).active,true);
  assert.equal((await db.application.findUniqueOrThrow({where:{key:"crm"}})).enabled,true);
  const page=await auditRead(owner,"?limit=100&outcome=failure");
  assert.equal(page.events.length,invalid.length+3);
  for(const event of page.events){
    assert.ok(event.operation.startsWith("PATCH /portal-api/manage/bulk-status/"));
    assert.equal(event.target.id,null);assert.deepEqual(event.changes,[]);
    assert.ok([400,404].includes(event.status.code));
  }
  // Exact case/binary identity even if a DB's collation equates a legacy key.
  await db.application.create({data:{key:"legacy-trailing ",name:"Legacy",enabled:true}});
  assert.equal((await bulk(owner,"apps",{keys:["legacy-trailing"],enabled:false})).status,404);
  assert.equal((await db.application.findUniqueOrThrow({where:{key:"legacy-trailing "}})).enabled,true);
});

test("bulk organization/application status preserves explicit access, visits and actual changed-only audit",async()=>{
  const owner=await ownerBrowser(),member=new Browser(),admin=new Browser();
  await member.signIn();await admin.signIn("admin");
  const first=await addOrganization(owner,"bulk-first"),second=await addOrganization(owner,"bulk-second"),app=await addApplication(owner,"bulk-tool");
  assert.equal((await mutate(owner,`/apps/${app.key}`,"PATCH",{enabled:true})).status,200);
  for(const org of [first,second]){
    assert.equal((await mutate(owner,`/organizations/${org.id}/members/${users.user.id}`,"PUT")).status,204);
    assert.equal((await mutate(owner,`/organizations/${org.id}/apps/${app.key}`,"PUT")).status,204);
    assert.equal((await mutate(owner,`/organizations/${org.id}/members/${users.user.id}/apps/${app.key}`,"PUT")).status,204);
  }
  assert.equal((await mutate(owner,`/users/${users.admin.id}/grants/${app.key}`,"PUT")).status,204);
  assert.equal((await opened(member,app.key)).status,200);
  assert.equal((await opened(admin,app.key)).status,200);
  assert.equal((await mutate(owner,`/organizations/${second.id}`,"PATCH",{enabled:false})).status,200);
  const before=await owner.request(manage);
  const orgs=[first.id,second.id],actor=users.superadmin.id;
  const firstDisable=await bulk(owner,"organizations",{ids:orgs,enabled:false});
  assert.equal(firstDisable.status,200);assert.deepEqual(firstDisable.data,bulkCounts(actor,2,1));
  assert.deepEqual(await member.list(),[]);assert.deepEqual(await visits(member),[]);
  assert.deepEqual(await admin.list(),[app.key]); // independent direct grant unchanged.
  const disabledOrgs=await db.organization.findMany({where:{id:{in:orgs}},orderBy:{id:"asc"}});
  const repeated=await bulk(owner,"organizations",{ids:orgs,enabled:false});
  assert.deepEqual(repeated.data,bulkCounts(actor,2,0));
  assert.deepEqual(await db.organization.findMany({where:{id:{in:orgs}},orderBy:{id:"asc"}}),disabledOrgs);
  assert.deepEqual((await bulk(owner,"organizations",{ids:orgs,enabled:true})).data,bulkCounts(actor,2,2));
  assert.deepEqual(await member.list(),[app.key]);assert.deepEqual(await visits(member),[[app.key,1]]);

  await db.application.update({where:{key:"lms"},data:{enabled:false}});
  assert.deepEqual((await bulk(owner,"apps",{keys:["lms",app.key],enabled:false})).data,bulkCounts(actor,2,1));
  assert.deepEqual(await member.list(),[]);assert.deepEqual(await admin.list(),[]);
  const disabledApps=await db.application.findMany({where:{key:{in:["lms",app.key]}},orderBy:{key:"asc"}});
  assert.deepEqual((await bulk(owner,"apps",{keys:["lms",app.key],enabled:false})).data,bulkCounts(actor,2,0));
  assert.deepEqual(await db.application.findMany({where:{key:{in:["lms",app.key]}},orderBy:{key:"asc"}}),disabledApps);
  await db.application.create({data:{key:"legacy-bad",name:"Legacy Bad",launchPath:"//evil.invalid",enabled:false}});
  assert.equal((await bulk(owner,"apps",{keys:[app.key,"legacy-bad"],enabled:true})).status,400);
  assert.deepEqual(await db.application.findMany({where:{key:{in:["lms",app.key]}},orderBy:{key:"asc"}}),disabledApps);
  assert.deepEqual((await bulk(owner,"apps",{keys:["lms",app.key],enabled:true})).data,bulkCounts(actor,2,2));
  assert.deepEqual(await member.list(),[app.key]);assert.deepEqual(await visits(member),[[app.key,1]]);
  assert.deepEqual(await admin.list(),[app.key]);assert.deepEqual(await visits(admin),[[app.key,1]]);
  const after=await owner.request(manage);
  for(const key of ["users","memberships","organization_apps","grants"])assert.deepEqual(after.data[key],before.data[key]);
  const events=(await auditRead(owner,"?limit=100&outcome=success")).events.filter(e=>e.operation.includes("/bulk-status/"));
  assert.equal(events.length,6);
  for(const e of events){
    assert.equal(e.status.code,200);assert.ok(["application.updated","organization.updated"].includes(e.action));
    assert.equal(e.changes.length,1);assert.equal(e.changes[0].field,"enabled");assert.notEqual(e.changes[0].from,e.changes[0].to);
  }
  assert.equal(await db.appVisit.count({where:{appKey:app.key}}),2);
});

test("bulk user status rejects current self disable, revokes only changed sessions and preserves accounts/grants/history",async()=>{
  const owner=await ownerBrowser(),member=new Browser(),admin=new Browser(),zero=new Browser();
  await member.signIn();await admin.signIn("admin");await zero.signIn("zero");
  await db.grant.createMany({data:[{userId:users.user.id,appKey:"lms"},{userId:users.admin.id,appKey:"crm"}]});
  assert.equal((await opened(member,"lms")).status,200);assert.equal((await opened(admin,"crm")).status,200);
  const ids=[users.user.id,users.admin.id,users.inactive.id],actor=users.superadmin.id;
  const snapshot=await db.user.findMany({where:{id:{in:[...ids,actor,users.zero.id]}},orderBy:{id:"asc"}});
  const beforeSessions=await db.session.findMany({orderBy:{digest:"asc"}});
  const guarded=await bulk(owner,"users",{ids:[actor,users.user.id],active:false});
  assert.equal(guarded.status,409);assert.equal(guarded.data.code,"self_disable");
  assert.deepEqual(await db.user.findMany({where:{id:{in:[...ids,actor,users.zero.id]}},orderBy:{id:"asc"} }),snapshot);
  assert.deepEqual(await db.session.findMany({orderBy:{digest:"asc"}}),beforeSessions);
  assert.deepEqual((await bulk(owner,"users",{ids,active:false})).data,bulkCounts(actor,3,2));
  const disabled=await db.user.findMany({where:{id:{in:ids}},orderBy:{id:"asc"}});
  for(const r of disabled){
    const prior=snapshot.find(u=>u.id===r.id);
    assert.equal(r.active,false);assert.equal(r.role,prior.role);assert.equal(r.passwordHash,prior.passwordHash);
    assert.equal(r.sessionVersion,prior.sessionVersion+(prior.active?1:0));
    if(!prior.active)assert.deepEqual(r,prior);
  }
  assert.equal(await db.session.count({where:{userId:{in:ids}}}),0);
  assert.equal((await member.request(apps)).status,401);assert.equal((await admin.request(apps)).status,401);
  assert.equal((await zero.request(state)).data.authenticated,true);
  assert.equal((await owner.request(state)).data.authenticated,true);
  assert.deepEqual((await bulk(owner,"users",{ids,active:false})).data,bulkCounts(actor,3,0));
  assert.deepEqual(await db.user.findMany({where:{id:{in:ids}},orderBy:{id:"asc"}}),disabled);
  assert.deepEqual((await bulk(owner,"users",{ids,active:true})).data,bulkCounts(actor,3,3));
  const newMember=new Browser(),newAdmin=new Browser();
  assert.equal((await newMember.signIn()).status,200);assert.equal((await newAdmin.signIn("admin")).status,200);
  assert.deepEqual(await newMember.list(),["lms"]);assert.deepEqual(await newAdmin.list(),["crm"]);
  assert.deepEqual(await visits(newMember),[["lms",1]]);assert.deepEqual(await visits(newAdmin),[["crm",1]]);
  const history=await auditRead(owner,"?limit=100");
  const events=history.events.filter(e=>e.operation==="PATCH /portal-api/manage/bulk-status/users");
  assert.equal(events.filter(e=>e.outcome==="success").length,5);
  assert.equal(events.filter(e=>e.outcome==="failure"&&e.reason_code==="self_disable"&&e.status.code===409).length,1);
  assert.equal(await db.grant.count({where:{userId:{in:ids}}}),2);
  assert.equal(await db.appVisit.count({where:{userId:{in:ids}}}),2);
});

test("bulk auth and audit rollback is all-or-nothing, and competing usable administrators cannot lock out portal",async()=>{
  const owner=await ownerBrowser(),member=new Browser(),admin=new Browser();
  await member.signIn();await admin.signIn("admin");
  const ids=[users.user.id,users.admin.id];
  const before=await db.user.findMany({where:{id:{in:ids}},orderBy:{id:"asc"}});
  const sessions=await db.session.findMany({where:{userId:{in:ids}},orderBy:{digest:"asc"}});
  const seq=await db.auditSequence.findUniqueOrThrow({where:{id:1}});
  await db.$executeRawUnsafe("CREATE FUNCTION portal_bulk_audit_fixture_failure() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'isolated bulk audit fixture failure'; END; $$");
  await db.$executeRawUnsafe("CREATE TRIGGER portal_bulk_audit_fixture_failure BEFORE INSERT ON portal_audit_events FOR EACH ROW EXECUTE FUNCTION portal_bulk_audit_fixture_failure()");
  try{
    const denied=await bulk(owner,"users",{ids,active:false});
    assert.equal(denied.status,503);assert.deepEqual(denied.data,{code:"unavailable"});
    assert.deepEqual(await db.user.findMany({where:{id:{in:ids}},orderBy:{id:"asc"}}),before);
    assert.deepEqual(await db.session.findMany({where:{userId:{in:ids}},orderBy:{digest:"asc"}}),sessions);
    assert.deepEqual(await db.auditSequence.findUniqueOrThrow({where:{id:1}}),seq);
    assert.equal(await db.auditEvent.count(),0);
  }finally{await db.$executeRawUnsafe("DROP TRIGGER portal_bulk_audit_fixture_failure ON portal_audit_events"); await db.$executeRawUnsafe("DROP FUNCTION portal_bulk_audit_fixture_failure()");}
  assert.deepEqual((await bulk(owner,"users",{ids,active:false})).data,bulkCounts(users.superadmin.id,2,2));
  const events=(await auditRead(owner,"?limit=100")).events;
  assert.equal(events.length,2);assert.ok(events.every(e=>e.outcome==="success"&&e.action==="user.updated"&&e.status.code===200));
  const other=await db.user.create({data:{email:"other-bulk-owner@example.invalid",role:"superadmin",passwordHash:await hashPassword(password)}});
  const second=new Browser();assert.equal((await second.signIn(other.email)).status,200);
  // Each operator is an actual verified superadmin and tries disabling the other.
  const outcomes=await Promise.all([
    bulk(owner,"users",{ids:[other.id],active:false}),
    bulk(second,"users",{ids:[users.superadmin.id],active:false})
  ]);
  assert.ok(outcomes.every(r=>[200,401,403,409,503].includes(r.status)));
  assert.ok(outcomes.filter(r=>r.status===200).length<=1);
  assert.ok(await db.user.count({where:{role:"superadmin",active:true,mustChangePassword:false}})>=1);
  const actualChanges=outcomes.filter(r=>r.status===200).reduce((n,r)=>n+r.data.changed_count,0);
  assert.equal(await db.auditEvent.count({where:{outcome:"success",operation:"PATCH /portal-api/manage/bulk-status/users"}}),2+actualChanges);
});

test("managed account temporary password is returned once, requires restricted change and revokes all old sessions",async()=>{
  const owner=await ownerBrowser();
  const details={email:"new-member@example.invalid",display_name:"New Member"};
  for(const invalidUser of [
    {...details,email:"bad\u202ename@example.invalid"},{...details,email:"<fake>@example.invalid"},
    {...details,display_name:"<Fake>"},{...details,role:"root"},{...details,password:"chosen"}
  ])assert.equal((await mutate(owner,"/users","POST",invalidUser)).status,400);
  const created=await mutate(owner,"/users","POST",details);
  assert.equal(created.status,201);
  const {user,temporary_password:temp}=created.data;
  assert.equal(user.role,"user");assert.equal(user.must_change_password,true);
  assert.equal(user.display_name,"New Member");
  assert.ok(typeof temp==="string"&&temp.length>=24&&new Set(temp).size>=8);
  assert.match(created.headers.get("Cache-Control"),/no-store/);
  assert.equal((await mutate(owner,"/users","POST",details)).status,409);
  const stored=await db.user.findUniqueOrThrow({where:{id:user.id}});
  assert.ok(stored.passwordHash!==temp&&await verifyPassword(temp,stored.passwordHash),"Temporary secret is hashed");
  assert.ok(!JSON.stringify((await owner.request(manage)).data).includes(temp),"Registry cannot replay temporary password");
  assert.equal((await mutate(owner,`/users/${user.id}/grants/lms`,"PUT")).status,204);

  const pending=new Browser(),pendingOther=new Browser();
  const sign=await pending.signIn(details.email,true,{password:temp});
  assert.equal(sign.status,200);assert.equal(sign.data.user.must_change_password,true);
  assert.doesNotMatch(sign.setCookie.find(h=>h.startsWith(config.sessionName+"=")),/Max-Age/);
  const expiry=(await db.session.findUniqueOrThrow({where:{digest:sessionDigest(pending.cookies.get(config.sessionName))}})).expiresAt;
  assert.ok(expiry-Date.now()<=900000&&expiry-Date.now()>890000);
  assert.equal((await pendingOther.signIn(details.email,false,{password:temp})).status,200);
  for(const url of [apps,frequent,launch("lms"),manage]){
    const response=await pending.request(url);
    assert.deepEqual(response.data,{code:"password_change_required"});assert.equal(response.status,403);
  }
  assert.equal((await opened(pending,"lms")).status,403);
  assert.equal((await mutate(pending,"/organizations","POST",{key:"blocked",name:"Blocked"})).status,403);
  const next=randomBytes(24).toString("hex");
  const change=body=>pending.request(changePassword,{method:"POST",body});
  assert.equal((await change({current_password:temp,new_password:temp})).status,400);
  assert.equal((await change({current_password:temp,new_password:"short"})).status,400);
  assert.equal((await change({current_password:temp,new_password:next,user_id:users.admin.id})).status,400);
  assert.equal((await change({current_password:"wrong",new_password:next})).status,401);
  assert.equal((await pending.request(changePassword,{method:"POST",csrf:null,body:{current_password:temp,new_password:next}})).status,403);
  assert.equal((await change({current_password:temp,new_password:next})).status,204);
  assert.equal(await db.session.count({where:{userId:user.id}}),0);
  assert.equal((await pendingOther.request(apps)).status,401);
  const after=await db.user.findUniqueOrThrow({where:{id:user.id}});
  assert.equal(after.mustChangePassword,false);
  assert.equal(after.createdAt.toISOString(),stored.createdAt.toISOString());
  assert.ok(after.updatedAt>stored.updatedAt);
  assert.ok(after.passwordHash!==stored.passwordHash&&await verifyPassword(next,after.passwordHash));
  assert.equal((await new Browser().signIn(details.email,false,{password:temp})).status,401);
  const fresh=new Browser();
  assert.equal((await fresh.signIn(details.email,false,{password:next})).status,200);
  assert.deepEqual(await fresh.list(),["lms"]);
  assert.equal((await opened(fresh,"lms")).status,200);
});

test("last usable superadmin is protected including pending admins, CLI and concurrent deactivation/demotion",async()=>{
  const owner=await ownerBrowser();
  const created=await mutate(owner,"/users","POST",{email:"second-owner@example.invalid",display_name:"Second Owner",role:"superadmin"});
  assert.equal(created.status,201);
  const secondId=created.data.user.id,temp=created.data.temporary_password;
  const currentPath=`/users/${users.superadmin.id}`;
  assert.equal((await mutate(owner,currentPath,"PATCH",{active:false})).data.code,"last_superadmin");
  assert.equal((await mutate(owner,currentPath,"PATCH",{role:"user"})).data.code,"last_superadmin");
  const run=promisify(execFile);
  await assert.rejects(()=>run(process.execPath,["scripts/operator.js","disable",users.superadmin.email],{
    env:{...baseEnv,PORTAL_DATABASE_URL:testUrl},timeout:30000
  }),e=>e.stderr.includes("last active, fully provisioned superadmin"));
  const second=new Browser();
  assert.equal((await second.signIn(created.data.user.email,false,{password:temp})).status,200);
  assert.equal((await second.request(manage)).status,403);
  const pendingAudit=await second.request(auditRoute);
  assert.equal(pendingAudit.status,403);assert.equal(pendingAudit.data.code,"password_change_required");
  const pendingBulk=await mutate(second,"/bulk-status/users","PATCH",{ids:[users.user.id],active:false});
  assert.equal(pendingBulk.status,403);assert.equal(pendingBulk.data.code,"password_change_required");
  const next=randomBytes(24).toString("hex");
  assert.equal((await second.request(changePassword,{method:"POST",body:{current_password:temp,new_password:next}})).status,204);
  assert.equal((await second.request(state)).data.authenticated,false);
  assert.equal((await second.signIn(created.data.user.email,false,{password:next})).status,200);
  assert.equal((await second.request(manage)).status,200);
  // The two authenticated usable administrators race to remove the other's power.
  const both=await Promise.all([
    mutate(owner,`/users/${secondId}`,"PATCH",{active:false}),
    mutate(second,currentPath,"PATCH",{role:"user"})
  ]);
  assert.ok(both.every(r=>[200,401,403,409,503].includes(r.status)));
  assert.ok(both.filter(r=>r.status===200).length<=1);
  assert.ok(await db.user.count({where:{role:"superadmin",active:true,mustChangePassword:false}})>=1);
  if(both[0].status===200)assert.equal((await second.request(manage)).status,401);
  if(both[1].status===200)assert.equal((await owner.request(manage)).status,401);
});

test("management user role changes revoke target sessions, protect identity and validate conflicts",async()=>{
  const owner=await ownerBrowser(),member=new Browser();
  await member.signIn();
  const before=await db.user.findUniqueOrThrow({where:{id:users.user.id}});
  assert.equal((await mutate(owner,`/users/${before.id}`,"PATCH",{email:"other@example.invalid"})).status,400);
  assert.equal((await mutate(owner,`/users/${before.id}`,"PATCH",{must_change_password:false})).status,400);
  assert.equal((await mutate(owner,`/users/${before.id}`,"PATCH",{display_name:"Renamed Member"})).status,200);
  assert.equal((await member.request(state)).data.user.display_name,"Renamed Member");
  assert.equal((await mutate(owner,`/users/${before.id}`,"PATCH",{role:"superadmin"})).status,200);
  assert.equal((await member.request(manage)).status,401);
  assert.equal((await member.request(state)).data.authenticated,false);
  assert.equal((await member.signIn()).data.user.role,"superadmin");
  assert.equal((await member.request(manage)).status,200);
  assert.equal((await mutate(owner,`/users/${before.id}`,"PATCH",{role:"admin",display_name:null})).status,200);
  assert.equal((await member.request(manage)).status,401);
  assert.equal((await member.request(state)).data.authenticated,false);
  assert.equal((await member.signIn()).data.user.display_name,null);
  assert.equal((await member.request(manage)).status,403);
  const after=await db.user.findUniqueOrThrow({where:{id:before.id}});
  assert.equal(after.role,"admin");assert.ok(after.passwordHash===before.passwordHash);
  const org=await addOrganization(owner);
  assert.equal((await mutate(owner,"/organizations","POST",{key:org.key,name:"Duplicate"})).status,409);
  assert.equal((await mutate(owner,`/organizations/${org.id}`,"PATCH",{key:"changed"})).status,400);
});

test("concurrent temporary password changes cannot leave two passwords or old pending sessions valid",async()=>{
  const owner=await ownerBrowser();
  const created=await mutate(owner,"/users","POST",{email:"temp-race@example.invalid",display_name:"Temp Race"});
  assert.equal(created.status,201);
  const temp=created.data.temporary_password,u=created.data.user;
  const first=new Browser(),second=new Browser();
  assert.equal((await first.signIn(u.email,false,{password:temp})).status,200);
  assert.equal((await second.signIn(u.email,false,{password:temp})).status,200);
  const replacements=[randomBytes(24).toString("hex"),randomBytes(24).toString("hex")];
  const attempts=await Promise.all([first,second].map((b,i)=>b.request(changePassword,{method:"POST",
    body:{current_password:temp,new_password:replacements[i]}})));
  assert.ok(attempts.every(r=>[204,401,503].includes(r.status)));
  const successes=attempts.filter(r=>r.status===204);
  assert.equal(successes.length,1);
  const winner=attempts.findIndex(r=>r.status===204);
  const current=await db.user.findUniqueOrThrow({where:{id:u.id}});
  assert.equal(current.mustChangePassword,false);
  assert.ok(await verifyPassword(replacements[winner],current.passwordHash));
  assert.ok(!await verifyPassword(replacements[1-winner],current.passwordHash));
  assert.ok(!await verifyPassword(temp,current.passwordHash));
  assert.equal(await db.session.count({where:{userId:u.id}}),0);
  assert.equal((await first.request(apps)).status,401);
  assert.equal((await second.request(apps)).status,401);
});

test("concurrent organization membership revoke and scoped grant cannot leave orphan access",async()=>{
  const first=await ownerBrowser(),second=await ownerBrowser(),member=new Browser();
  await member.signIn();
  const o=await addOrganization(first);
  const app=await addApplication(first);
  await mutate(first,`/apps/${app.key}`,"PATCH",{enabled:true});
  const membershipPath=`/organizations/${o.id}/members/${users.user.id}`;
  const grantPath=membershipPath+`/apps/${app.key}`;
  const direct=`/users/${users.user.id}/grants/${app.key}`;
  assert.equal((await mutate(first,membershipPath,"PUT")).status,204);
  assert.equal((await mutate(first,`/organizations/${o.id}/apps/${app.key}`,"PUT")).status,204);
  assert.equal((await mutate(first,direct,"PUT")).status,204);
  const [grant,remove]=await Promise.all([
    mutate(first,grantPath,"PUT"),mutate(second,membershipPath,"DELETE")
  ]);
  assert.ok([204,409,503].includes(grant.status));
  assert.ok([204,503].includes(remove.status));
  if(remove.status!==204)assert.equal((await mutate(second,membershipPath,"DELETE")).status,204);
  assert.equal(await db.organizationMembership.count({where:{organizationId:o.id,userId:users.user.id}}),0);
  assert.equal(await db.organizationGrant.count({where:{organizationId:o.id,userId:users.user.id}}),0);
  assert.deepEqual(await member.list(),[app.key]);
  assert.equal((await mutate(first,direct,"DELETE")).status,204);
  assert.deepEqual(await member.list(),[]);
});

test("explicit local Compose mode restricts database service, bind, browser origins and production TLS policy",async()=>{
  const url="postgresql://portal_local:synthetic-db-secret@db:5432/vsph_portal_local";
  const env={...baseEnv,PORTAL_MODE:"compose",PORTAL_DATABASE_URL:url,PORTAL_PORT:"8000"};
  const dbConfig=databaseConfig(env);
  assert.equal(dbConfig.options.host,"db");
  assert.equal(dbConfig.options.port,5432);
  assert.equal(dbConfig.options.database,"vsph_portal_local");
  assert.equal(dbConfig.options.user,"portal_local");
  assert.equal(dbConfig.options.ssl,false); // private, explicit local Compose network.
  for(const bad of [
    url.replace("@db:", "@external.example.invalid:"),
    url.replace("@db:", "@127.0.0.1:"),
    url.replace(":5432/",":5433/"),
    url.replace("vsph_portal_local","vsph_portal_production"),
    url.replace("portal_local:","root:"),
    url+"?sslaccept=accept_invalid_certs",
    url+"#fragment",
  ])assert.throws(()=>databaseConfig({...env,PORTAL_DATABASE_URL:bad}));
  assert.throws(()=>databaseConfig({...env,PORTAL_MODE:"local"}));
  assert.throws(()=>databaseConfig({...env,PORTAL_MODE:"production"}));
  assert.throws(()=>serverConfig({...env,PORTAL_PORT:"8001"}));
  const compose=serverConfig(env);
  assert.equal(compose.compose,true);assert.equal(compose.local,true);
  assert.equal(compose.bindHost,"0.0.0.0");
  assert.deepEqual([...compose.hosts].sort(),["127.0.0.1:5173","localhost:5173"]);
  assert.deepEqual([...compose.origins].sort(),["http://127.0.0.1:5173","http://localhost:5173"]);
  assert.equal(serverConfig(baseEnv).bindHost,"127.0.0.1");
  const prod=serverConfig({...baseEnv,PORTAL_MODE:"production",PORTAL_PUBLIC_ORIGIN:"https://portal.example.invalid",PORTAL_TRUST_PROXY_IP:"127.0.0.1"});
  assert.equal(prod.local,false);assert.equal(prod.compose,false);
  assert.equal(prod.sessionName,"__Secure-vsph-portal-session");
  const proxy=createApp(db,compose).listen(0,"127.0.0.1");
  await new Promise(resolve=>proxy.once("listening",resolve));
  try{
    const url="http://127.0.0.1:"+proxy.address().port+state;
    const status=host=>new Promise((resolve,reject)=>{
      const req=nativeRequest(url,{headers:{Host:host}},res=>{res.resume();res.on("end",()=>resolve(res.statusCode));});
      req.on("error",reject);req.end();
    });
    assert.equal(await status("localhost:5173"),200); // private container health probe.
    assert.equal(await status("127.0.0.1:5173"),200);
    assert.equal(await status("backend:8000"),403);
  }finally{await new Promise(resolve=>proxy.close(resolve));}
});

test("local owner bootstrap is create-on-empty only, rejects production and weak config, preserves existing data",async()=>{
  // This DB is the same guarded, disposable test DB as the rest of the suite.
  const run=promisify(execFile);
  const initial=randomBytes(24).toString("hex"),replacement=randomBytes(24).toString("hex");
  const bootstrapEnv={...baseEnv,PORTAL_DATABASE_URL:testUrl,PORTAL_BOOTSTRAP_PASSWORD:initial};
  delete bootstrapEnv.PORTAL_BOOTSTRAP_EMAIL;
  const boot=extra=>run(process.execPath,["scripts/bootstrap-local.js"],{
    env:{...bootstrapEnv,...extra},timeout:45000
  });
  await db.user.deleteMany();
  for(const extra of [
    {PORTAL_MODE:"production"},
    {PORTAL_MODE:"compose"}, // loopback test URL is not Compose's dedicated DB service
    {PORTAL_BOOTSTRAP_PASSWORD:""},
    {PORTAL_BOOTSTRAP_PASSWORD:"too-short"},
    {PORTAL_BOOTSTRAP_EMAIL:"bad\u202E@example.test"},
  ])await assert.rejects(()=>boot(extra),err=>!err.stdout.includes(initial)&&!err.stderr.includes(initial));
  assert.equal(await db.user.count(),0);
  const first=await boot({});
  assert.match(first.stdout,/Created initial local portal superadmin/);
  assert.ok(!first.stdout.includes(initial)&&!first.stderr.includes(initial));
  const owner=await db.user.findUniqueOrThrow({where:{email:"owner@example.test"}});
  assert.equal(owner.role,"superadmin");assert.equal(owner.active,true);
  assert.equal(owner.mustChangePassword,false);
  assert.equal(owner.displayName,null);
  assert.ok(owner.createdAt instanceof Date);
  assert.equal(owner.updatedAt.toISOString(),owner.createdAt.toISOString());
  const initialAudit=await db.auditEvent.findMany();
  assert.equal(initialAudit.length,1);
  assert.equal(initialAudit[0].actorKind,"system");assert.equal(initialAudit[0].actorId,null);
  assert.equal(initialAudit[0].operation,"bootstrap-local");assert.equal(initialAudit[0].statusKind,"exit");assert.equal(initialAudit[0].statusCode,0);
  assert.equal(initialAudit[0].targetUserId,owner.id);
  assert.ok(await verifyPassword(initial,owner.passwordHash),"Initial password stored as a hash");
  await db.grant.create({data:{userId:owner.id,appKey:"lms"}});
  await db.appVisit.create({data:{userId:owner.id,appKey:"lms",visitCount:2,lastVisitedAt:new Date()}});
  const browser=new Browser();
  const signed=await browser.signIn(owner.email,false,{password:initial});
  assert.equal(signed.status,200);
  assert.equal(signed.data.user.role,"superadmin");
  assert.equal(signed.data.user.must_change_password,false);

  const repeat=await boot({PORTAL_BOOTSTRAP_PASSWORD:replacement});
  assert.match(repeat.stdout,/bootstrap skipped/);
  assert.ok(!repeat.stdout.includes(replacement)&&!repeat.stderr.includes(replacement));
  const after=await db.user.findUniqueOrThrow({where:{id:owner.id}});
  assert.ok(after.passwordHash===owner.passwordHash&&await verifyPassword(initial,after.passwordHash));
  assert.equal(after.sessionVersion,owner.sessionVersion);
  assert.equal(after.createdAt.toISOString(),owner.createdAt.toISOString());
  assert.equal(after.updatedAt.toISOString(),owner.updatedAt.toISOString());
  assert.equal(await db.grant.count({where:{userId:owner.id}}),1);
  assert.equal((await db.appVisit.findFirstOrThrow({where:{userId:owner.id}})).visitCount,2);
  assert.equal(await db.session.count({where:{userId:owner.id}}),1);
  assert.equal((await browser.request(state)).data.authenticated,true);

  // Non-empty DB may have only a disabled/demoted older account. Startup must
  // never promote it, re-enable it, change its password, or add another admin.
  await db.user.update({where:{id:owner.id},data:{role:"user",active:false}});
  assert.match((await boot({PORTAL_BOOTSTRAP_PASSWORD:replacement})).stdout,/bootstrap skipped/);
  assert.match((await boot({PORTAL_BOOTSTRAP_EMAIL:"new-owner@example.test",PORTAL_BOOTSTRAP_PASSWORD:replacement})).stdout,/bootstrap skipped/);
  const retained=await db.user.findUniqueOrThrow({where:{id:owner.id}});
  assert.equal(retained.role,"user");assert.equal(retained.active,false);
  assert.ok(retained.passwordHash===owner.passwordHash);
  assert.equal(await db.user.count(),1);
  assert.deepEqual(await db.auditEvent.findMany(),initialAudit);
});

test("concurrent local first-start bootstrap cannot create more than one privileged account",async()=>{
  const run=promisify(execFile);
  const secrets=[randomBytes(24).toString("hex"),randomBytes(24).toString("hex")];
  const addresses=["seed-one@example.test","seed-two@example.test"];
  await db.user.deleteMany();
  const results=await Promise.all(addresses.map((address,i)=>run(process.execPath,["scripts/bootstrap-local.js"],{
    env:{...baseEnv,PORTAL_DATABASE_URL:testUrl,PORTAL_BOOTSTRAP_EMAIL:address,PORTAL_BOOTSTRAP_PASSWORD:secrets[i]},
    timeout:45000
  })));
  assert.equal(results.filter(x=>x.stdout.includes("Created initial local portal superadmin")).length,1);
  assert.equal(results.filter(x=>x.stdout.includes("bootstrap skipped")).length,1);
  assert.ok(results.every(x=>secrets.every(s=>!x.stdout.includes(s)&&!x.stderr.includes(s))));
  const [created]=await db.user.findMany();
  assert.equal(await db.user.count(),1);assert.equal(created.role,"superadmin");
  assert.ok(await verifyPassword(secrets[addresses.indexOf(created.email)],created.passwordHash));
});

const ssoPrefix=prefix+"sso/";
const ssoContexts=key=>prefix+"apps/"+key+"/launch-contexts";
const ssoSecrets={"vsph-crm":randomBytes(48).toString("base64url"),"vsph-lms":randomBytes(48).toString("base64url")};
const callbackPath={"vsph-crm":"/crm/v2/portal-sso/callback","vsph-lms":"/lms/api/auth/portal/callback/"};
function enableSsoFixtureConfig(){
  config.origins.add(address);
  const e={...baseEnv,PORTAL_MODE:"local",PORTAL_PORT:new URL(address).port,PORTAL_SSO_ORIGIN:address,
    PORTAL_SSO_CRM_SECRET:ssoSecrets["vsph-crm"],PORTAL_SSO_LMS_SECRET:ssoSecrets["vsph-lms"]};
  config.sso=readSsoConfig(e,config);
  return e;
}
function ssoOperator(e,...args){
  return promisify(execFile)(process.execPath,["scripts/sso-operator.js",...args],{
    env:{...e,PORTAL_DATABASE_URL:testUrl},timeout:30000
  });
}
function oauthState(){const verifier=randomBytes(32).toString("base64url");return {
  verifier,state:randomBytes(32).toString("base64url"),
  challenge:createHash("sha256").update(verifier).digest("base64url")
};}
async function authorize(browser,clientId,orgId,proof,overrides={}){
  const query=new URLSearchParams({response_type:"code",client_id:clientId,
    redirect_uri:address+callbackPath[clientId],state:proof.state,code_challenge:proof.challenge,
    code_challenge_method:"S256",organization_id:String(orgId),...overrides});
  return fetch(address+ssoPrefix+"authorize?"+query,{redirect:"manual",headers:{
    Cookie:[...browser.cookies].map(([k,v])=>k+"="+v).join("; ")
  }});
}
async function codeFor(browser,clientId,orgId,proof=oauthState()){
  const r=await authorize(browser,clientId,orgId,proof);
  assert.equal(r.status,302);assert.match(r.headers.get("Cache-Control"),/no-store/);
  const redirect=new URL(r.headers.get("Location"));
  assert.equal(redirect.origin,address);assert.equal(redirect.pathname,callbackPath[clientId]);assert.equal(redirect.searchParams.get("state"),proof.state);
  const code=redirect.searchParams.get("code");assert.match(code,/^[A-Za-z0-9_-]{43}$/);
  return {code,proof};
}
function backchannel(clientId,endpoint,fields,{secret=ssoSecrets[clientId],sourceOrigin=address}={}){
  return fetch(address+ssoPrefix+endpoint,{method:"POST",headers:{
    Origin:sourceOrigin,"Content-Type":"application/x-www-form-urlencoded",
    Authorization:"Basic "+Buffer.from(clientId+":"+secret).toString("base64")
  },body:new URLSearchParams(fields)});
}
const redeem=(clientId,code,proof,opts={})=>backchannel(clientId,"token",{
  grant_type:"authorization_code",code,redirect_uri:address+callbackPath[clientId],code_verifier:proof.verifier
},opts);
const introspect=async(clientId,token,opts={})=>{
  const r=await backchannel(clientId,"introspect",{token},opts);
  assert.equal(r.status,200);
  return r.json();
};
async function issue(browser,clientId,orgId){
  const {code,proof}=await codeFor(browser,clientId,orgId);
  const r=await redeem(clientId,code,proof);
  assert.equal(r.status,200);return r.json();
}
async function ssoOrg(owner,userId,key,apps){
  const o=await addOrganization(owner,key);
  assert.equal((await mutate(owner,`/organizations/${o.id}/members/${userId}`,"PUT")).status,204);
  for(const a of apps)assert.equal((await mutate(owner,`/organizations/${o.id}/apps/${a}`,"PUT")).status,204);
  return o;
}

test("explicit multi-organization SSO launch, exact PKCE code redemption, confidential client and no native identity inference",async()=>{
  const env=enableSsoFixtureConfig(),owner=await ownerBrowser(),member=new Browser(),other=new Browser();
  await member.signIn();await other.signIn("admin");
  assert.throws(()=>readSsoConfig({...env,PORTAL_SSO_LMS_SECRET:ssoSecrets["vsph-crm"]},config));
  assert.throws(()=>readSsoConfig({...env,PORTAL_SSO_ORIGIN:"https://untrusted.invalid"},config));
  const a=await ssoOrg(owner,users.user.id,"sso-alpha",["crm","lms"]),b=await ssoOrg(owner,users.user.id,"sso-beta",["crm","lms"]);
  const userId=users.user.id;
  await mutate(owner,`/users/${userId}/grants/crm`,"PUT");
  await mutate(owner,`/organizations/${a.id}/members/${userId}/apps/lms`,"PUT");
  // Existing direct launch remains native while registered clients are disabled.
  assert.deepEqual((await member.request(ssoContexts("crm"))).data,{user_id:userId,app_key:"crm",mode:"native",contexts:[]});
  assert.deepEqual((await opened(member,"crm")).data,{url:"/crm/v2/login"});
  await ssoOperator(env,"bind",users.user.email,"crm",a.key,"crm-user-alpha","crm-tenant-alpha");
  await ssoOperator(env,"bind",users.user.email,"crm",b.key,"crm-user-beta","crm-tenant-beta");
  await ssoOperator(env,"bind",users.user.email,"lms",a.key,"d1111111-1111-4111-8111-111111111111","41");
  await ssoOperator(env,"bind",users.user.email,"lms",b.key,"d2222222-2222-4222-8222-222222222222","42");
  await ssoOperator(env,"enable-client","crm");await ssoOperator(env,"enable-client","lms");
  const page=(await member.request(ssoContexts("crm"))).data;
  assert.deepEqual(page,{user_id:userId,app_key:"crm",mode:"sso",contexts:[{organization_id:a.id,name:a.name},{organization_id:b.id,name:b.name}]});
  assert.deepEqual((await member.request(ssoContexts("lms"))).data.contexts,[{organization_id:a.id,name:a.name}], "Scoped grant does not confer another org context");
  assert.equal((await owner.request(ssoContexts("crm"))).data.contexts.length,0,"Portal superadmin cannot infer a native account");
  assert.equal((await opened(owner,"crm")).data.code,"sso_mapping_required");
  assert.equal((await opened(member,"crm")).data.code,"sso_context_required");
  assert.equal((await opened(member,"crm",{body:{organization_id:2147483647}})).status,404);
  assert.deepEqual((await opened(member,"crm",{body:{organization_id:b.id}})).data,{url:"/crm/v2/portal-sso?organization_id="+b.id});
  assert.deepEqual((await opened(member,"lms")).data,{url:"/lms/api/auth/portal/start/?organization_id="+a.id});
  assert.deepEqual(await visits(member),[["crm",2],["lms",1]]);

  // Native account ownership cannot be silently attached to another portal user.
  const otherOrg=await ssoOrg(owner,users.admin.id,"sso-other",["crm"]);
  await mutate(owner,`/users/${users.admin.id}/grants/crm`,"PUT");
  await assert.rejects(()=>ssoOperator(env,"bind",users.admin.email,"crm",otherOrg.key,"crm-user-alpha","crm-tenant-alpha"));
  assert.deepEqual((await other.request(ssoContexts("crm"))).data.contexts,[]);
  assert.equal((await opened(other,"crm")).data.code,"sso_mapping_required");
  const proof=oauthState();
  const wrongRedirect=await authorize(member,"vsph-crm",b.id,proof,{redirect_uri:"https://evil.invalid/callback"});
  assert.equal(wrongRedirect.status,400);assert.equal(wrongRedirect.headers.get("location"),null);
  const anonymous=new Browser();
  const noSession=await authorize(anonymous,"vsph-crm",b.id,proof);
  assert.equal(noSession.status,302);assert.equal(new URL(noSession.headers.get("Location")).searchParams.get("error"),"login_required");
  const denied=await authorize(other,"vsph-crm",otherOrg.id,proof);
  assert.equal(denied.status,302);assert.equal(new URL(denied.headers.get("Location")).searchParams.get("error"),"access_denied");

  const {code}=await codeFor(member,"vsph-crm",b.id,proof);
  assert.ok(await db.ssoCode.findUnique({where:{digest:sessionDigest(code)}}));
  assert.equal((await redeem("vsph-crm",code,oauthState())).status,400);
  assert.equal((await redeem("vsph-crm",code,proof,{secret:randomBytes(48).toString("base64url")})).status,401);
  assert.equal((await redeem("vsph-crm",code,proof,{sourceOrigin:origin})).status,403);
  assert.equal((await redeem("vsph-lms",code,proof)).status,400);
  const accepted=await redeem("vsph-crm",code,proof);
  assert.equal(accepted.status,200);
  const token=await accepted.json();
  assert.equal(token.issuer,address);assert.equal(token.audience,"vsph-crm");
  assert.equal(token.subject,String(userId));assert.equal(token.portal_organization,String(b.id));
  assert.equal(token.product_subject,"crm-user-beta");assert.equal(token.product_organization,"crm-tenant-beta");
  assert.equal(token.token_type,"Bearer");assert.match(token.access_token,/^[A-Za-z0-9_-]{43}$/);
  assert.ok(token.expires_in>0&&token.expires_in<=28800);
  assert.equal((await redeem("vsph-crm",code,proof)).status,400);
  assert.equal(await db.ssoCode.findUnique({where:{digest:sessionDigest(code)}}),null);
  assert.ok(await db.ssoToken.findUnique({where:{digest:sessionDigest(token.access_token)}}));
  const state=await introspect("vsph-crm",token.access_token);
  assert.equal(state.active,true);assert.equal(state.portal_organization,String(b.id));assert.equal(state.product_subject,"crm-user-beta");
  assert.equal(new Date(state.expires_at).toISOString(),state.expires_at);
  assert.deepEqual(await introspect("vsph-lms",token.access_token),{active:false});
  assert.ok(!JSON.stringify(await db.ssoToken.findMany()).includes(token.access_token));
  const next=await codeFor(member,"vsph-crm",a.id);
  const competing=await Promise.all([redeem("vsph-crm",next.code,next.proof),redeem("vsph-crm",next.code,next.proof)]);
  assert.equal(competing.filter(r=>r.status===200).length,1);
  assert.ok(competing.every(r=>[200,400,503].includes(r.status)));
  // Recorded mapping audit contains only safe portal target metadata, not native IDs or credentials.
  const history=JSON.stringify((await auditRead(owner,"?limit=100")).events);
  for(const secret of [ssoSecrets["vsph-crm"],ssoSecrets["vsph-lms"],token.access_token,code,"crm-user-beta","crm-tenant-beta"])
    assert.ok(!history.includes(secret));
});

test("SSO entitlement epochs permanently retire issued code/token across revoke/restore, disable and session loss",async()=>{
  const env=enableSsoFixtureConfig(),owner=await ownerBrowser(),member=new Browser();
  await member.signIn("user",true);
  const o=await ssoOrg(owner,users.user.id,"sso-revoke",["crm","lms"]);
  const grant=`/users/${users.user.id}/grants/crm`,membership=`/organizations/${o.id}/members/${users.user.id}`,
    availability=`/organizations/${o.id}/apps/crm`,scoped=membership+"/apps/crm";
  await mutate(owner,grant,"PUT");
  await ssoOperator(env,"bind",users.user.email,"crm",o.key,"native-subject","native-tenant");
  await ssoOperator(env,"enable-client","crm");
  let token=await issue(member,"vsph-crm",o.id);
  const unused=await codeFor(member,"vsph-crm",o.id);
  // Direct grant removal/regrant happens before either introspection or redemption.
  await mutate(owner,grant,"DELETE");await mutate(owner,grant,"PUT");
  assert.deepEqual(await introspect("vsph-crm",token.access_token),{active:false});
  assert.equal((await redeem("vsph-crm",unused.code,unused.proof)).status,400);

  const cycles=[
    async()=>{await mutate(owner,grant,"DELETE");await mutate(owner,scoped,"PUT");await mutate(owner,scoped,"DELETE");await mutate(owner,grant,"PUT");},
    async()=>{await mutate(owner,membership,"DELETE");await mutate(owner,membership,"PUT");},
    async()=>{await mutate(owner,availability,"DELETE");await mutate(owner,availability,"PUT");},
    async()=>{await mutate(owner,`/organizations/${o.id}`,"PATCH",{enabled:false});await mutate(owner,`/organizations/${o.id}`,"PATCH",{enabled:true});},
    async()=>{await mutate(owner,"/apps/crm","PATCH",{enabled:false});await mutate(owner,"/apps/crm","PATCH",{enabled:true});},
    async()=>{await bulk(owner,"organizations",{ids:[o.id],enabled:false});await bulk(owner,"organizations",{ids:[o.id],enabled:true});},
    async()=>{await bulk(owner,"apps",{keys:["crm"],enabled:false});await bulk(owner,"apps",{keys:["crm"],enabled:true});},
    async()=>{await ssoOperator(env,"unbind",users.user.email,"crm",o.key);await ssoOperator(env,"bind",users.user.email,"crm",o.key,"native-subject","native-tenant");},
    async()=>{await ssoOperator(env,"disable-client","crm");await ssoOperator(env,"enable-client","crm");},
  ];
  for(const cycle of cycles){
    token=await issue(member,"vsph-crm",o.id);
    assert.equal((await introspect("vsph-crm",token.access_token)).active,true);
    await cycle();
    assert.deepEqual(await introspect("vsph-crm",token.access_token),{active:false}, "Restoring access never resurrects an issued portal entitlement");
  }
  // Trusted origin configuration is not a license to reinterpret an issued
  // token. A mismatched enabled registration fails closed; a real issuer
  // change requires disabling the client and bumps its existing epochs.
  token=await issue(member,"vsph-crm",o.id);
  assert.equal((await db.ssoToken.findUniqueOrThrow({where:{digest:sessionDigest(token.access_token)}})).issuerOrigin,address);
  const originalConfig=config.sso,alternateEnv={...env,PORTAL_SSO_ORIGIN:origin};
  config.sso=readSsoConfig(alternateEnv,config);
  assert.deepEqual(await introspect("vsph-crm",token.access_token,{sourceOrigin:origin}),{active:false});
  await assert.rejects(()=>ssoOperator(alternateEnv,"enable-client","crm"));
  config.sso=originalConfig;
  assert.deepEqual(await introspect("vsph-crm",token.access_token),{active:false});
  token=await issue(member,"vsph-crm",o.id);
  await ssoOperator(env,"disable-client","crm");
  await ssoOperator(alternateEnv,"enable-client","crm");
  // No intermediate introspection; return to the original approved issuer via
  // another explicit disable/enable. Original entitlement never resurrects.
  await ssoOperator(alternateEnv,"disable-client","crm");
  await ssoOperator(env,"enable-client","crm");
  assert.deepEqual(await introspect("vsph-crm",token.access_token),{active:false});

  token=await issue(member,"vsph-crm",o.id);
  await db.ssoToken.update({where:{digest:sessionDigest(token.access_token)},data:{expiresAt:new Date(0)}});
  assert.deepEqual(await introspect("vsph-crm",token.access_token),{active:false});
  const expired=await codeFor(member,"vsph-crm",o.id);
  await db.ssoCode.update({where:{digest:sessionDigest(expired.code)},data:{expiresAt:new Date(0)}});
  assert.equal((await redeem("vsph-crm",expired.code,expired.proof)).status,400);
  token=await issue(member,"vsph-crm",o.id);
  assert.equal((await member.request(logout,{method:"POST"})).status,204);
  assert.deepEqual(await introspect("vsph-crm",token.access_token),{active:false});
  assert.equal(await db.ssoToken.findUnique({where:{digest:sessionDigest(token.access_token)}}),null);
  // Default native fallback is still available with disabled integration.
  await ssoOperator(env,"disable-client","crm");
  const fresh=new Browser();await fresh.signIn();
  assert.deepEqual((await opened(fresh,"crm")).data,{url:"/crm/v2/login"});
});

const preferUndo={Prefer:"return=status-undo"};
const undoStatus=(browser,type,token,opts={})=>browser.request(manage+"/undo-status/"+type,{method:"POST",body:{token},...opts});
test("Undo is lease-bound, one-use, atomic, and limited to changed statuses",async()=>{
  const actor=await ownerBrowser(),otherLease=await ownerBrowser(),member=new Browser();
  await member.signIn();
  const a=await addOrganization(actor,"undo-a"),b=await addOrganization(actor,"undo-b");
  await mutate(actor,"/organizations/"+b.id,"PATCH",{enabled:false});
  const changed=await bulk(actor,"organizations",{ids:[a.id,b.id],enabled:false},{headers:preferUndo});
  assert.equal(changed.status,200);assert.equal(changed.data.changed_count,1);
  const {token,expires_at}=changed.data.undo;
  assert.ok(Date.parse(expires_at)>Date.now());
  assert.equal((await undoStatus(otherLease,"organizations",token)).status,409);
  assert.equal((await undoStatus(member,"organizations",token)).status,403);
  assert.equal((await undoStatus(actor,"apps",token)).status,409);
  assert.equal((await undoStatus(actor,"organizations",token,{csrf:null})).status,403);
  assert.equal((await undoStatus(actor,"organizations",token+"x")).status,409);
  const results=await Promise.all([undoStatus(actor,"organizations",token),undoStatus(actor,"organizations",token)]);
  assert.equal(results.filter(x=>x.status===200).length,1);
  assert.equal((await undoStatus(actor,"organizations",token)).status,409);
  assert.equal((await db.organization.findUnique({where:{id:a.id}})).enabled,true);
  assert.equal((await db.organization.findUnique({where:{id:b.id}})).enabled,false);
  const log=await auditRead(actor,"?limit=100");
  assert.equal(log.events.filter(e=>e.operation.endsWith("/undo-status/organizations")&&e.outcome==="success").length,1);
  assert.ok(!JSON.stringify(log).includes(token));
});
test("Editing then reverting a target invalidates a bulk Undo without partly restoring its peers",async()=>{
  const owner=await ownerBrowser();
  const result=await bulk(owner,"apps",{keys:["crm","lms"],enabled:false},{headers:preferUndo});
  assert.equal(result.status,200);
  for(const enabled of [true,false])await mutate(owner,"/apps/crm","PATCH",{enabled});
  assert.equal((await undoStatus(owner,"apps",result.data.undo.token)).status,409);
  assert.equal(await db.application.count({where:{enabled:true}}),0);
  const unchanged=await bulk(owner,"apps",{keys:["crm","lms"],enabled:false},{headers:preferUndo});
  assert.equal(unchanged.data.undo,undefined);
});
test("Single account status Undo allows fresh login, never revives old sessions or reverses role changes",async()=>{
  const owner=await ownerBrowser(),member=new Browser();
  await member.signIn();
  const edit=(body)=>owner.request(manage+"/users/"+users.user.id,{method:"PATCH",body,headers:preferUndo});
  const changed=await edit({active:false});
  assert.ok(changed.data.undo);
  assert.equal((await undoStatus(owner,"users",changed.data.undo.token)).status,200);
  assert.equal((await member.request(state)).data.authenticated,false);
  assert.equal((await member.signIn()).status,200);
  const mixed=await edit({active:false,role:"admin"});
  assert.equal(mixed.data.undo,undefined);
});
test("Expired Undo does not write and a demoted actor cannot restore access",async(t)=>{
  const owner=await ownerBrowser();
  const org=await addOrganization(owner,"undo-expiry");
  const result=await bulk(owner,"organizations",{ids:[org.id],enabled:false},{headers:preferUndo});
  const {token,expires_at}=result.data.undo;
  const clock=t.mock.method(Date,"now",()=>Date.parse(expires_at));
  try { assert.equal((await undoStatus(owner,"organizations",token)).status,409); }
  finally {clock.mock.restore();}
  await db.user.update({where:{id:users.superadmin.id},data:{role:"admin"}});
  assert.equal((await undoStatus(owner,"organizations",token)).status,403);
  assert.equal((await db.organization.findUniqueOrThrow({where:{id:org.id}})).enabled,false);
});

test("authenticated edge rejects direct requests and forwarding spoof, preserves strict cookies",async()=>{
  const edgeToken=randomBytes(32).toString("hex"),origin="https://app.vsph.in",host="vsph-portal-test.onrender.com";
  const cfg=serverConfig({PORTAL_MODE:"production",PORTAL_SECRET_KEY:secret,PORTAL_PUBLIC_ORIGIN:origin,PORTAL_EDGE_SECRET:edgeToken,PORTAL_EDGE_ORIGIN_HOST:host});
  const edge=createApp(db,cfg).listen(0,"127.0.0.1");
  await new Promise(r=>edge.once("listening",r));
  try{
    const url="http://127.0.0.1:"+edge.address().port;
    const direct=await fetch(url+state,{headers:{Host:host,"X-Forwarded-Proto":"https","X-Portal-Client-IP":"192.0.2.1"}});
    assert.equal(direct.status,403);
    const headers={Host:host,"X-Portal-Edge-Token":edgeToken,"X-Portal-Client-IP":"192.0.2.1"};
    const through=(path,headers,body)=>new Promise((resolve,reject)=>{
      const req=nativeRequest(url+path,{method:body?"POST":"GET",headers:{...headers,...(body?{"Content-Length":Buffer.byteLength(body)}:{})}},res=>{
        let raw="";res.on("data",chunk=>raw+=chunk);res.on("end",()=>resolve({status:res.statusCode,headers:res.headers,data:JSON.parse(raw)}));
      });req.on("error",reject);req.end(body);
    });
    const first=await through(state,headers);assert.equal(first.status,200);
    const c=first.headers["set-cookie"].map(x=>x.split(";")[0]).join("; ");
    const csrf=first.data.csrf_token;
    const input={email:users.superadmin.email,password,remember_me:false};
    const sign=async extra=>through(login,{...headers,Cookie:c,Origin:origin,"Content-Type":"application/json","X-CSRFToken":csrf,...extra},JSON.stringify(input));
    assert.equal((await sign({Origin:"https://wrong.invalid"})).status,403);
    assert.equal((await sign({"X-Portal-Edge-Token":"x".repeat(64)})).status,403);
    const ok=await sign({});assert.equal(ok.status,200);
    assert.equal(ok.data.user.role,"superadmin");
    assert.ok(ok.headers["set-cookie"].every(x=>/Secure;|Secure$/i.test(x)&&/HttpOnly/i.test(x)&&/SameSite=Strict/i.test(x)&&/Path=\/portal-api\//i.test(x)));
  }finally{await new Promise(r=>edge.close(r));}
});
