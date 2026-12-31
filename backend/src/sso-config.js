// Code-owned exact public routes, also registered persistently in the DB.
// An enabled row with a changed path is corruption, never an arbitrary redirect.
export const registeredClients=Object.freeze({
  "vsph-crm":Object.freeze({appKey:"crm",startPath:"/crm/v2/portal-sso",callbackPath:"/crm/v2/portal-sso/callback",secretEnv:"PORTAL_SSO_CRM_SECRET"}),
  "vsph-lms":Object.freeze({appKey:"lms",startPath:"/lms/api/auth/portal/start/",callbackPath:"/lms/api/auth/portal/callback/",secretEnv:"PORTAL_SSO_LMS_SECRET"}),
});
export const clientIdForApp=key=>Object.keys(registeredClients).find(id=>registeredClients[id].appKey===key)??null;
export const registeredClient=row=>!!row&&Object.hasOwn(registeredClients,row.clientId)&&
  ["appKey","startPath","callbackPath"].every(key=>registeredClients[row.clientId][key]===row[key]);

export function readSsoConfig(env,{local,origins,secret}){
  const origin=env.PORTAL_SSO_ORIGIN;
  const secrets=new Map(Object.entries(registeredClients).flatMap(([id,entry])=>env[entry.secretEnv]?[[id,env[entry.secretEnv]]]:[]));
  if(!origin&&!secrets.size)return null;
  let parsed;
  try{parsed=new URL(origin);}catch{throw new Error("Configure the exact SSO public portal origin.");}
  if(parsed.origin!==origin||!origins.has(origin)||(!local&&parsed.protocol!=="https:")||
     !["http:","https:"].includes(parsed.protocol)||parsed.username||parsed.password)
    throw new Error("SSO origin must match the portal public browser origin.");
  const values=[...secrets.values()];
  if(values.some(value=>typeof value!=="string"||!/^[A-Za-z0-9_-]{43,256}$/.test(value)||new Set(value).size<16||value===secret)||
      new Set(values).size!==values.length)
    throw new Error("Use separate strong private client secrets for each SSO product.");
  return {origin,secrets};
}
