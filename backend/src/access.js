// Product paths are owned by code, never passed by the browser or stored as arbitrary URLs.
export const destinations = Object.freeze({ crm: "/crm/v2/login", lms: "/lms/login" });

function authorizedFilter(user) {
  const base = { enabled: true, key: { in: Object.keys(destinations) } };
  if (!user.active) return null;
  if (user.role === "superadmin") return base;
  if (user.role === "admin" || user.role === "user")
    return { ...base, grants: { some: { userId: user.id } } };
  return null;
}
export async function allowedApplications(db,user) {
  const where = authorizedFilter(user);
  if (!where) return [];
  return db.application.findMany({ where, orderBy:{ key:"asc" },select:{key:true,name:true} });
}
export async function allowLaunch(db,user,key) {
  const where = authorizedFilter(user);
  if (!where || !Object.hasOwn(destinations,key)) return null;
  const app = await db.application.findFirst({ where: { ...where, key } });
  return app ? destinations[key] : null;
}

// Show only real accepted portal launches still permitted by the same policy
// as the main registry. Retained history for revoked apps is not surfaced.
export async function frequentApplications(db,user) {
  const where = authorizedFilter(user);
  if (!where) return [];
  const visits = await db.appVisit.findMany({
    where: { userId:user.id, visitCount:{gt:0}, app:{is:where} },
    orderBy:[{visitCount:"desc"},{lastVisitedAt:"desc"},{appKey:"asc"}],
    select:{visitCount:true,lastVisitedAt:true,app:{select:{key:true,name:true}}}
  });
  return visits.map(({visitCount,lastVisitedAt,app})=>({
    ...app, visit_count:visitCount, last_visited_at:lastVisitedAt.toISOString()
  }));
}

// Caller supplies a DB transaction with a freshly verified session principal.
// The fixed destination and current grant are rechecked before any write.
// Saturate the signed INT counter rather than wrap or return an unsafe number.
export async function recordAuthorizedLaunch(tx,user,key) {
  const url = await allowLaunch(tx,user,key);
  if (!url) return null;
  await tx.$executeRaw`INSERT INTO portal_app_visits (userId, appKey, visitCount, lastVisitedAt)
    VALUES (${user.id}, ${key}, 1, UTC_TIMESTAMP(3))
    ON DUPLICATE KEY UPDATE
      visitCount = LEAST(visitCount + 1, 2147483647),
      lastVisitedAt = GREATEST(lastVisitedAt, UTC_TIMESTAMP(3))`;
  return url;
}
