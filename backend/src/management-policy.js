// Shared, non-secret management validation and lockout policy.
export const roles=new Set(["superadmin","admin","user"]);
export const serializable={isolationLevel:"Serializable",maxWait:5000,timeout:8000};
export function plainText(value,max,{required=true}={}) {
  if(typeof value!=="string"||/[<>\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}]/u.test(value))return null;
  const normalized=value.normalize("NFC").replace(/\p{Zs}+/gu," ").trim();
  if(Array.from(normalized).length>max||(required&&!/\p{L}/u.test(normalized)))return null;
  return normalized;
}
export function strongPassword(password,email) {
  return typeof password==="string"&&Array.from(password).length>=15&&password.length<=1024&&
    new Set(password).size>=8&&!password.toLowerCase().includes(email.split("@")[0]);
}
export const usableSuperadmin=u=>u.active&&u.role==="superadmin"&&!u.mustChangePassword;
export async function wouldLockout(tx,user,patch) {
  if(!usableSuperadmin(user)||usableSuperadmin({...user,...patch}))return false;
  // Under Serializable, competing removal of usable superadmins must conflict
  // or observe the other committed change; they cannot both pass this count.
  return (await tx.user.count({where:{role:"superadmin",active:true,mustChangePassword:false}}))<=1;
}
export function sessionUser(user) {
  return {id:user.id,email:user.email,role:user.role,display_name:user.displayName,must_change_password:user.mustChangePassword};
}
export function managementUser(user) {
  return {...sessionUser(user),active:user.active};
}
