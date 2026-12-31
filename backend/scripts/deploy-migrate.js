// Explicit release operation: separate migration owner URL is temporary.
import {spawnSync} from "node:child_process";
import {randomBytes} from "node:crypto";
import {normalizeEmail,validEmail,hashPassword} from "../src/security.js";
import {serializable,creationTimes} from "../src/management-policy.js";
import {appendAudit,auditEvent,userTarget,operatorActor} from "../src/audit.js";
import {databaseConfig} from "../src/config.js";
import {connectDatabase} from "../src/db.js";
const env=process.env;
if(!env.PORTAL_MIGRATION_DATABASE_URL)process.exit(0);
let db;
try{
  if(env.PORTAL_MODE!=="production")throw Error("production only");
  const target=databaseConfig(env).options;
  const migrationEnv={...env,PORTAL_DATABASE_URL:env.PORTAL_MIGRATION_DATABASE_URL};
  const migration=databaseConfig(migrationEnv).options;
  const direct=host=>host.replace("-pooler.",".");
  if(target.database!=="vsph_portal_production"||migration.database!==target.database||
     direct(target.host)!==direct(migration.host)||target.user!=="portal_runtime"||migration.user!=="portal_owner")
    throw Error("isolated owner/runtime database mismatch");
  const result=spawnSync("npm",["run","migrate"],{env:migrationEnv,stdio:"inherit"});
  if(result.status!==0)throw Error("migration failed");
  db=connectDatabase(migrationEnv);
  // Grant only the actual portal tables and identity sequences; the runtime
  // cannot alter the schema or Prisma migration history.
  const tables=["portal_users","portal_applications","portal_grants","portal_sessions","portal_login_windows","portal_app_visits","portal_organizations","portal_organization_memberships","portal_organization_applications","portal_organization_grants","portal_audit_sequence","portal_audit_events","portal_sso_clients","portal_sso_subjects","portal_sso_bindings","portal_sso_codes","portal_sso_tokens","portal_account_action_tokens"];
  await db.$executeRawUnsafe("GRANT SELECT,INSERT,UPDATE,DELETE ON "+tables.map(t=>'"'+t+'"').join(", ")+" TO portal_runtime");
  const sequences=["portal_users_id_seq","portal_organizations_id_seq","portal_sso_subjects_id_seq","portal_sso_bindings_id_seq"];
  await db.$executeRawUnsafe("GRANT USAGE,SELECT ON SEQUENCE "+sequences.map(t=>'"'+t+'"').join(", ")+" TO portal_runtime");
  const pending=env.PORTAL_PENDING_OWNER_EMAIL;
  if(pending){
    if(env.PORTAL_PUBLIC_ORIGIN!=="https://app.vsph.in"||normalizeEmail(pending)!==pending||!validEmail(pending))
      throw Error("verified owner must be explicit and production-only");
    await db.$transaction(async tx=>{
      const existing=await tx.user.findUnique({where:{email:pending}});
      if(existing){if(existing.role!=="superadmin")throw Error("existing account role differs");return;}
      if(await tx.user.count())throw Error("not a fresh portal owner bootstrap");
      // No one ever receives the generated unavailable credential. The owner
      // privately sets a password and activates the account via the operator.
      const created=await tx.user.create({data:{email:pending,role:"superadmin",passwordHash:await hashPassword(randomBytes(48).toString("hex")),active:false,mustChangePassword:true,...creationTimes()}});
      await appendAudit(tx,operatorActor,"operator create",{kind:"exit",code:0},[auditEvent("user.created",userTarget(created),[{field:"role",to:"superadmin"},{field:"active",to:false}])]);
    },serializable);
  }
  console.log("Dedicated portal migrations and restricted runtime privileges verified.");
}catch{
  console.error("Portal migration blocked; verify dedicated DB, credentials and schema.");
  process.exitCode=1;
}finally{await db?.$disconnect();}
