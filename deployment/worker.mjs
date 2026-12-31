// Restricted launcher gateway. Existing CRM / LMS Workers and Pages routes
// remain authoritative for all paths outside the portal namespace.
const read = new Set(["GET","HEAD"]);
const allowed = new Set(["GET","HEAD","POST","PUT","PATCH","DELETE","OPTIONS"]);
const names = new Set(["__Secure-vsph-portal-session","__Secure-vsph-portal-csrf"]);
const under = (p,x)=>p===x||p.startsWith(x+"/");
const failure=(status)=>new Response(null,{status,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
function incomingCookies(value) {
  return (value||"").split(";").map(x=>x.trim()).filter(x=>names.has(x.split("=")[0])).join("; ");
}
function outgoingCookies(value){
  return names.has(value.split("=")[0])&&/;\s*Path=\/portal-api\/(?:;|$)/i.test(value)&&/;\s*Secure(?:;|$)/i.test(value)&&/;\s*HttpOnly(?:;|$)/i.test(value)&&/;\s*SameSite=Strict(?:;|$)/i.test(value)&&!/;\s*Domain=/i.test(value);
}
export async function handle(request,env,fetcher=fetch){
  const url=new URL(request.url), path=url.pathname, api=path.startsWith("/portal-api/");
  if(url.origin!==env.PORTAL_SITE)return failure(404);
  const owned=path==="/"||path==="/login"||path==="/login/"||under(path,"/portal")||under(path,"/portal-api");
  if(!owned) return env.PASSTHROUGH==="yes"?fetcher(request):failure(404);
  if(/%(?:25)*(?:2f|5c|2e|00)/i.test(path)||path.includes("//"))return failure(404);
  if(path==="/portal"&&read.has(request.method))return new Response(null,{status:307,headers:{Location:url.origin+"/login","Cache-Control":"private, no-store"}});
  if(!allowed.has(request.method)||!api&&!read.has(request.method))return failure(405);
  const peer=request.headers.get("CF-Connecting-IP"), origin=request.headers.get("Origin");
  if(!peer||!env.PORTAL_EDGE_SECRET||!/^[a-f0-9]{64}$/.test(env.PORTAL_EDGE_SECRET))return failure(503);
  if(origin&&origin!==url.origin)return failure(403);
  let target;
  try{target=new URL(env.PORTAL_RENDER_ORIGIN);if(target.protocol!=="https:"||!target.hostname.endsWith(".onrender.com")||target.origin!==env.PORTAL_RENDER_ORIGIN)return failure(503);}
  catch{return failure(503)}
  target.pathname=path;target.search=url.search;
  const headers=new Headers();
  for(const name of ["Accept","Accept-Language","Content-Type","Origin","X-CSRFToken","Prefer","Authorization"]){
    if(!api&&!["Accept","Accept-Language"].includes(name))continue;
    const v=request.headers.get(name);if(v)headers.set(name,v);
  }
  if(api){
    const cookie=incomingCookies(request.headers.get("Cookie"));
    if(cookie)headers.set("Cookie",cookie);
  }
  headers.set("X-Portal-Edge-Token",env.PORTAL_EDGE_SECRET);headers.set("X-Portal-Client-IP",peer);
  let res;try{res=await fetcher(target.href,{method:request.method,headers,body:read.has(request.method)?undefined:request.body,redirect:"manual",cache:"no-store",cf:{cacheEverything:false}})}catch{return failure(502);}
  const h=new Headers();
  for(const name of ["Content-Type","Content-Disposition","Allow","Retry-After","Content-Security-Policy","X-Frame-Options","X-Content-Type-Options","Referrer-Policy","Vary","Date"]){const v=res.headers.get(name);if(v)h.set(name,v);}
  h.set("Cache-Control","private, no-store");h.set("CDN-Cache-Control","no-store");
  // Native product SSO is disabled until separately reviewed. A future
  // authorization response may redirect only to its fixed same-site callback.
  if(res.status>=300&&res.status<400){
    const loc=res.headers.get("Location");let u;
    try{u=new URL(loc)}catch{return failure(502)}
    if(!api||u.origin!==url.origin||!["/crm/v2/portal-sso/callback","/lms/api/auth/portal/callback/"].includes(u.pathname)||u.username||u.password)return failure(502);
    h.set("Location",u.href);
  }
  if(api)for(const value of (res.headers.getSetCookie?.()??res.headers.getAll?.("Set-Cookie")??[]))if(outgoingCookies(value))h.append("Set-Cookie",value);
  return new Response(request.method==="HEAD"?null:res.body,{status:res.status,headers:h});
}
export default{fetch:(request,env)=>handle(request,env)};
