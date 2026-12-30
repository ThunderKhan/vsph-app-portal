import "dotenv/config";
import express from "express";
import { pathToFileURL } from "node:url";
import { connectDatabase } from "./db.js";
import { serverConfig } from "./config.js";
import { allowedApplications, allowLaunch, frequentApplications, recordAuthorizedLaunch } from "./access.js";
import { reserve } from "./rate.js";
import {
  randomToken, validToken, sessionDigest, normalizeEmail, validEmail, verifyPassword,
  cookie, csrfValue, validCsrf, sameToken,
} from "./security.js";

const path = "/portal-api/";
const cookieOptions = config => ({
  path, httpOnly:true, sameSite:"strict", secure:!config.local,
});
const eightHours = 8 * 60 * 60 * 1000;
const twoWeeks = 14 * 24 * 60 * 60 * 1000;
const error = (res,status,code) => res.status(status).json({code});

export function createApp(db, config = serverConfig()) {
  const app = express();
  app.disable("x-powered-by");
  if (!config.local) app.set("trust proxy", config.proxy);
  const options = cookieOptions(config);
  function rawSession(req) {
    const raw = cookie(req, config.sessionName);
    return validToken(raw) ? raw : "";
  }
  async function principal(req,res,repository=db) {
    const raw = rawSession(req);
    if (!raw) return null;
    const record = await repository.session.findUnique({where:{digest:sessionDigest(raw)},include:{user:true}});
    if (record && record.expiresAt > new Date() && record.user.active && record.userVersion === record.user.sessionVersion)
      return record.user;
    await repository.session.deleteMany({where:{digest:sessionDigest(raw)}});
    res.clearCookie(config.sessionName,options);
    return null;
  }
  function snapshot(req,res,user,raw,force=false) {
    let csrf = cookie(req,config.csrfName);
    if (force || !validCsrf(config.secret,csrf,raw)) {
      csrf = csrfValue(config.secret,raw);
      res.cookie(config.csrfName,csrf,options);
    }
    return res.json({
      authenticated: !!user,
      user: user ? {id:user.id,email:user.email,role:user.role,display_name:user.displayName} : null,
      csrf_token: csrf
    });
  }
  function csrfRequired(req,res,next) {
    const token = req.get("X-CSRFToken");
    const saved = cookie(req,config.csrfName);
    if (!validCsrf(config.secret,saved,rawSession(req)) || !sameToken(saved,token))
      return error(res,403,"forbidden");
    next();
  }
  app.use((req,res,next) => {
    res.set({"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","X-Frame-Options":"DENY"});
    res.vary("Cookie");
    if (!config.hosts.has(req.get("host")) || (!config.local && !req.secure)) return error(res,403,"forbidden");
    if (!["GET","HEAD","OPTIONS"].includes(req.method) && !config.origins.has(req.get("origin")))
      return error(res,403,"forbidden");
    next();
  });
  app.get(path+"session",async(req,res)=>{
    const user = await principal(req,res);
    return snapshot(req,res,user,user ? rawSession(req):"");
  });
  function rateResponse(res,retry) {
    res.set("Retry-After",String(retry));
    return error(res,429,"rate_limited");
  }
  app.post(path+"auth/login",csrfRequired,
    async(req,res,next)=>{
      const retry = await reserve(db,config.secret,"peer",req.ip||"unknown",config.ipLimit);
      if (retry) return rateResponse(res,retry);
      if (!req.is("application/json")) return error(res,415,"invalid_request");
      next();
    },
    express.json({limit:8192,strict:true}),
    async(req,res)=>{
      const value=req.body;
      if (!value || typeof value !== "object" || Array.isArray(value) ||
          Object.keys(value).sort().join(",") !== "email,password,remember_me" ||
          typeof value.email !== "string" || value.email.length > 254 || !value.email.trim() ||
          typeof value.password !== "string" || !value.password || value.password.length > 1024 ||
          typeof value.remember_me !== "boolean") return error(res,400,"invalid_request");
      const email=normalizeEmail(value.email);
      const retry=await reserve(db,config.secret,"email",email,config.identifierLimit);
      if (retry) return rateResponse(res,retry);
      const account=validEmail(email) ? await db.user.findUnique({where:{email}}) : null;
      const matched=await verifyPassword(value.password,account?.passwordHash);
      if (!matched || !account?.active) return error(res,401,"invalid_credentials");

      const raw=randomToken();
      const expiresAt=new Date(Date.now() + (value.remember_me ? twoWeeks:eightHours));
      // Do not use a user snapshot after a concurrent password change or disable.
      const signed=await db.$transaction(async tx=>{
        const current=await tx.user.findUnique({where:{id:account.id}});
        if (!current?.active || current.sessionVersion!==account.sessionVersion ||
            current.passwordHash!==account.passwordHash) return null;
        const previous=rawSession(req);
        if (previous) await tx.session.deleteMany({where:{digest:sessionDigest(previous)}});
        await tx.session.create({data:{digest:sessionDigest(raw),userId:current.id,userVersion:current.sessionVersion,expiresAt}});
        return current;
      });
      if (!signed) return error(res,401,"invalid_credentials");
      res.cookie(config.sessionName,raw,{...options,...(value.remember_me?{maxAge:twoWeeks}:{})});
      return snapshot(req,res,signed,raw,true);
    });
  app.post(path+"auth/logout",csrfRequired,async(req,res)=>{
    const raw=rawSession(req);
    if (raw) await db.session.deleteMany({where:{digest:sessionDigest(raw)}});
    res.clearCookie(config.sessionName,options);
    res.clearCookie(config.csrfName,options);
    return res.status(204).end();
  });
  // Bind every dashboard data response to the verified actor in the same
  // serializable transaction as the live authorization query. The client can
  // reject mixed-actor responses even if cookies change A -> B -> A in between.
  const accessTransaction = {isolationLevel:"Serializable",maxWait:5000,timeout:8000};
  app.get(path+"apps",async(req,res)=>{
    const result=await db.$transaction(async tx=>{
      const user=await principal(req,res,tx);
      return user ? {user_id:user.id,apps:await allowedApplications(tx,user)} : null;
    },accessTransaction);
    return result===null ? error(res,401,"authentication_required") : res.json(result);
  });
  app.get(path+"apps/frequent",async(req,res)=>{
    const result=await db.$transaction(async tx=>{
      const user=await principal(req,res,tx);
      return user ? {user_id:user.id,apps:await frequentApplications(tx,user)} : null;
    },accessTransaction);
    return result===null ? error(res,401,"authentication_required") : res.json(result);
  });
  app.get(path+"apps/:key/launch",async(req,res)=>{
    const user=await principal(req,res);
    if (!user) return error(res,401,"authentication_required");
    if (Object.keys(req.query).length) return error(res,400,"invalid_request");
    const url=await allowLaunch(db,user,req.params.key);
    return url ? res.json({url}) : error(res,404,"not_found");
  });
  app.post(path+"apps/:key/launch",csrfRequired,async(req,res)=>{
    // The caller never supplies a destination, visit count, identity or other body.
    if (req.originalUrl.includes("?") || req.headers["transfer-encoding"] ||
        (req.headers["content-length"]!==undefined && req.headers["content-length"]!=="0"))
      return error(res,400,"invalid_request");
    const result=await db.$transaction(async tx=>{
      const user=await principal(req,res,tx);
      if (!user) return {status:401};
      const url=await recordAuthorizedLaunch(tx,user,req.params.key);
      return url ? {status:200,url} : {status:404};
    },accessTransaction);
    if (result.status===401) return error(res,401,"authentication_required");
    if (result.status===404) return error(res,404,"not_found");
    return res.json({url:result.url});
  });
  app.all([path+"session",path+"apps",path+"apps/frequent"],(req,res)=>res.set("Allow","GET").status(405).json({code:"method_not_allowed"}));
  app.all(path+"apps/:key/launch",(req,res)=>res.set("Allow","GET, POST").status(405).json({code:"method_not_allowed"}));
  app.all([path+"auth/login",path+"auth/logout"],(req,res)=>res.set("Allow","POST").status(405).json({code:"method_not_allowed"}));
  app.use((req,res)=>error(res,404,"not_found"));
  // Never log raw payloads, framework error objects, cookies, or DB URLs.
  app.use((err,req,res,next)=>{
    if (res.headersSent) return next(err);
    if (err.type==="entity.too.large") return error(res,413,"invalid_request");
    if (err.type==="entity.parse.failed" || err.status===400) return error(res,400,"invalid_request");
    return error(res,503,"unavailable");
  });
  return app;
}

async function start() {
  const config=serverConfig();
  const db=connectDatabase();
  try {
    // Verify expected migrated tables rather than auto-migrate on boot.
    await db.user.findFirst({select:{displayName:true}});
    const known=await db.application.findMany({where:{key:{in:["crm","lms"]}}});
    if (known.length!==2) throw new Error("Incomplete registry");
    await db.session.count();
    await db.loginWindow.count();
    await db.grant.count();
    await db.appVisit.count();
    const server=createApp(db,config).listen(config.port,config.local?"127.0.0.1":"0.0.0.0",
      ()=>console.log(`Portal API listening on port ${config.port}.`));
    server.on("error",async()=>{console.error("Portal listener unavailable."); await db.$disconnect(); process.exit(1);});
    for(const signal of ["SIGTERM","SIGINT"])
      process.once(signal,()=>server.close(async()=>{await db.$disconnect();process.exit(0);}));
  } catch {
    await db.$disconnect();
    throw new Error("Portal database not ready. Verify isolated DB and migrations.");
  }
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  start().catch(()=>{console.error("Portal start failed. Check private configuration and migrated database.");process.exitCode=1;});
