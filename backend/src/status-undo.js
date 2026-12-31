// Receipts identify a committed audit batch, not a client-supplied inverse patch.
// Keep credentials and record contents out of both the receipt and the audit.
import {keyed,sameToken} from "./security.js";

const TTL=60_000;
const resources={
  users:{type:"user",model:"user",key:"id",target:"targetUserId",field:"active",state:["id","active","sessionVersion","updatedAt"]},
  organizations:{type:"organization",model:"organization",key:"id",target:"targetOrganizationId",field:"enabled",state:["id","enabled","updatedAt"]},
  apps:{type:"application",model:"application",key:"key",target:"targetAppKey",field:"enabled",state:["key","enabled","updatedAt"]}
};
const signature=(secret,lease,type,payload)=>keyed(secret,"portal-status-undo-v1",JSON.stringify([lease,type,payload]));
const stateDigest=async(tx,secret,spec,keys)=>{
  const rows=await tx[spec.model].findMany({where:{[spec.key]:{in:keys}},orderBy:{[spec.key]:"asc"},
    select:Object.fromEntries(spec.state.map(k=>[k,true]))});
  return keyed(secret,"portal-undo-state-v1",JSON.stringify(rows.map(row=>spec.state.map(k=>row[k]))));
};

export async function issueUndo(tx,secret,lease,type,batch,events){
  const spec=resources[type];
  if(!spec||!batch||!events.length||events.length>100||events.some(e=>e.target.type!==spec.type||
    e.changes.length!==1||e.changes[0].field!==spec.field||typeof e.changes[0].from!=="boolean"||
    e.changes[0].from===e.changes[0].to))return null;
  const keys=events.map(e=>spec.key==="id"?Number(e.target.id):e.target.id);
  const expires=Date.now()+TTL;
  const payload=[batch.start,batch.lastId,expires,await stateDigest(tx,secret,spec,keys)].join(".");
  return {token:payload+"."+signature(secret,lease,type,payload),expires_at:new Date(expires).toISOString()};
}

// The caller holds the same serializable transaction as the inverse write and
// its audit append. That append invalidates even simultaneous/replayed Undo.
export async function resolveUndo(tx,secret,lease,actorId,type,token){
  const spec=resources[type];
  if(typeof token!=="string"||!/^\d{1,10}\.\d{1,10}\.\d{13}\.[a-f0-9]{64}\.[a-f0-9]{64}$/.test(token))return null;
  const [first,last,time,digest,mac]=token.split("."),start=Number(first),end=Number(last);
  if(start<1||end<start||end-start>=100||end>2147483647||
    !sameToken(signature(secret,lease,type,[first,last,time,digest].join(".")),mac)||Number(time)<=Date.now())return null;
  const events=await tx.auditEvent.findMany({where:{id:{gte:start,lte:end},actorKind:"user",actorId,outcome:"success",targetType:spec.type},
    select:{changes:true,[spec.target]:true},orderBy:{id:"asc"}});
  if(events.length!==end-start+1)return null;
  const keys=events.map(e=>e[spec.target]);
  const original=events[0].changes?.[0]?.from;
  if(typeof original!=="boolean"||events.some(e=>e.changes.length!==1||e.changes[0].field!==spec.field||e.changes[0].from!==original||
    e.changes[0].to!==!original)||new Set(keys).size!==keys.length)return null;
  const newer=await tx.auditEvent.findFirst({where:{id:{gt:end},outcome:"success",[spec.target]:{in:keys}},select:{id:true}});
  if(newer||!sameToken(await stateDigest(tx,secret,spec,keys),digest)||Number(time)<=Date.now())return null;
  return {[spec.key==="id"?"ids":"keys"]:keys,[spec.field]:original};
}
