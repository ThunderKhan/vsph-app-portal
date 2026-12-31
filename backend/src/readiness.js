import { launchPathFor } from "./registry.js";

// Portal startup probes the schema, not its row totals. Empty operational
// tables are valid; populated tables need at most one indexed value.
export async function verifyPortalSchema(db) {
  // Verify expected migrated tables rather than auto-migrate on boot.
  await db.user.findFirst({select:{displayName:true,mustChangePassword:true,createdAt:true,updatedAt:true}});
  const known=await db.application.findMany({where:{key:{in:["crm","lms"]}}});
  if(known.length!==2||!known.every(launchPathFor))throw new Error("Incomplete registry");
  await db.session.findFirst({select:{digest:true}});
  await db.loginWindow.findFirst({select:{digest:true}});
  await db.grant.findFirst({select:{userId:true}});
  await db.appVisit.findFirst({select:{userId:true}});
  await db.organization.findFirst({select:{createdAt:true,updatedAt:true,brandMark:true}});
  await db.organizationMembership.findFirst({select:{organizationId:true}});
  await db.organizationApplication.findFirst({select:{organizationId:true}});
  await db.organizationGrant.findFirst({select:{organizationId:true}});
  await db.auditSequence.findUniqueOrThrow({where:{id:1}});
  await db.auditEvent.findFirst();
  await db.ssoClient.findFirst();
  await db.ssoSubject.findFirst();
  await db.ssoBinding.findFirst();
  await db.ssoCode.findFirst({select:{digest:true}});
  await db.ssoToken.findFirst({select:{digest:true}});
  await db.accountActionToken.findFirst({select:{digest:true}});
}
