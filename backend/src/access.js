import { launchPathFor,registrySelect,publicApp,destinations } from "./registry.js";
export {destinations};

// The direct grant relation is kept intact. Organization availability and
// membership are never grants: the distinct scoped grant requires both links.
function authorizedFilter(user) {
  const base={enabled:true};
  if (!user.active||user.mustChangePassword) return null;
  if (user.role==="superadmin") return base;
  if (user.role==="admin"||user.role==="user") return {
    ...base,
    OR:[
      {grants:{some:{userId:user.id}}},
      {organizations:{some:{organization:{enabled:true},grants:{some:{userId:user.id}}}}}
    ]
  };
  return null;
}
export async function allowedApplications(db,user) {
  const where=authorizedFilter(user);
  if(!where)return [];
  const apps=await db.application.findMany({where,orderBy:{key:"asc"},select:registrySelect});
  return apps.filter(launchPathFor).map(publicApp);
}
export async function allowLaunch(db,user,key) {
  const where=authorizedFilter(user);
  if(!where)return null;
  const app=await db.application.findFirst({where:{...where,key}});
  return launchPathFor(app);
}
export async function frequentApplications(db,user) {
  const where=authorizedFilter(user);
  if(!where)return [];
  const visits=await db.appVisit.findMany({
    where:{userId:user.id,visitCount:{gt:0},app:{is:where}},
    orderBy:[{visitCount:"desc"},{lastVisitedAt:"desc"},{appKey:"asc"}],
    select:{visitCount:true,lastVisitedAt:true,app:{select:registrySelect}}
  });
  return visits.filter(v=>launchPathFor(v.app)).map(({visitCount,lastVisitedAt,app})=>({
    ...publicApp(app),visit_count:visitCount,last_visited_at:lastVisitedAt.toISOString()
  }));
}

// Caller supplies a serializable transaction with a freshly verified principal.
// Recheck the current entitlement and route before the atomic counter increment.
export async function recordAuthorizedLaunch(tx,user,key) {
  const url=await allowLaunch(tx,user,key);
  if(!url)return null;
  await tx.$executeRaw`INSERT INTO portal_app_visits ("userId","appKey","visitCount","lastVisitedAt")
    VALUES (${user.id},${key},1,CURRENT_TIMESTAMP(3))
    ON CONFLICT ("userId","appKey") DO UPDATE SET
      "visitCount"=LEAST(portal_app_visits."visitCount"::bigint+1,2147483647)::integer,
      "lastVisitedAt"=GREATEST(portal_app_visits."lastVisitedAt",CURRENT_TIMESTAMP(3))`;
  return url;
}
