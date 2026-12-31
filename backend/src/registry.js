// Product paths are portal configuration, not arbitrary browser redirects.
export const destinations=Object.freeze({crm:"/crm/v2/login",lms:"/lms/login"});
export const isBuiltin=key=>Object.hasOwn(destinations,key);
const reserved=new Set(["admin","api","portal","portal-api","dashboard","login","logout","apps","profile","change-password","auth","assets","static","vite","src","public","health","preview","management","manage","settings","favicon","robots","sitemap","recent","branding","licenses","audit-log"]);
export const validKey=value=>typeof value==="string" && /^[a-z][a-z0-9-]{1,63}$/.test(value);
export const validNewAppKey=key=>validKey(key)&&!reserved.has(key)&&!isBuiltin(key);
export function validCustomLaunchPath(key,value) {
  if(!validNewAppKey(key)||typeof value!=="string"||value.length>200) return false;
  const parts=value.split("/");
  if(parts.length<3||parts[0]!==""||parts[1]!==key||parts.at(-1)!=="login")return false;
  return parts.slice(2,-1).every(part=>
    /^[a-z0-9][a-z0-9-]{0,63}$/.test(part)&&!reserved.has(part)&&!isBuiltin(part));
}
// Recheck persisted routes at read and launch, not just registration.
// Built-in paths remain code-owned and cannot be altered by registry entries.
export function launchPathFor(app) {
  if(!app)return null;
  if(isBuiltin(app.key))return app.launchPath===destinations[app.key]?destinations[app.key]:null;
  return validCustomLaunchPath(app.key,app.launchPath)?app.launchPath:null;
}
export const registrySelect={key:true,name:true,description:true,launchPath:true};
export const publicApp=({key,name,description})=>({key,name,description});
