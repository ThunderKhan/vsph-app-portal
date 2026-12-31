-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('superadmin', 'admin', 'user');

-- CreateEnum
CREATE TYPE "AccountActionPurpose" AS ENUM ('invite', 'reset', 'email_change');

-- CreateTable
CREATE TABLE "portal_users" (
    "id" SERIAL NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "displayName" VARCHAR(100),
    "mustChangePassword" BOOLEAN NOT NULL DEFAULT false,
    "passwordHash" VARCHAR(255) NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'user',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sessionVersion" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMPTZ(3),
    "updatedAt" TIMESTAMPTZ(3),

    CONSTRAINT "portal_users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "portal_applications" (
    "key" VARCHAR(64) NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "description" VARCHAR(240) NOT NULL DEFAULT '',
    "launchPath" VARCHAR(200),
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ(3),
    "updatedAt" TIMESTAMPTZ(3),

    CONSTRAINT "portal_applications_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "portal_grants" (
    "userId" INTEGER NOT NULL,
    "appKey" VARCHAR(64) NOT NULL,

    CONSTRAINT "portal_grants_pkey" PRIMARY KEY ("userId","appKey")
);

-- CreateTable
CREATE TABLE "portal_sessions" (
    "digest" CHAR(64) NOT NULL,
    "userId" INTEGER NOT NULL,
    "userVersion" INTEGER NOT NULL,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "portal_sessions_pkey" PRIMARY KEY ("digest")
);

-- CreateTable
CREATE TABLE "portal_login_windows" (
    "digest" CHAR(64) NOT NULL,
    "bucket" INTEGER NOT NULL,
    "attempts" INTEGER NOT NULL,

    CONSTRAINT "portal_login_windows_pkey" PRIMARY KEY ("digest")
);

-- CreateTable
CREATE TABLE "portal_app_visits" (
    "userId" INTEGER NOT NULL,
    "appKey" VARCHAR(64) NOT NULL,
    "visitCount" INTEGER NOT NULL DEFAULT 1,
    "lastVisitedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "portal_app_visits_pkey" PRIMARY KEY ("userId","appKey")
);

-- CreateTable
CREATE TABLE "portal_organizations" (
    "id" SERIAL NOT NULL,
    "key" VARCHAR(64) NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ(3),
    "updatedAt" TIMESTAMPTZ(3),
    "brandMark" VARCHAR(16),

    CONSTRAINT "portal_organizations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "portal_organization_memberships" (
    "organizationId" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,

    CONSTRAINT "portal_organization_memberships_pkey" PRIMARY KEY ("organizationId","userId")
);

-- CreateTable
CREATE TABLE "portal_organization_applications" (
    "organizationId" INTEGER NOT NULL,
    "appKey" VARCHAR(64) NOT NULL,

    CONSTRAINT "portal_organization_applications_pkey" PRIMARY KEY ("organizationId","appKey")
);

-- CreateTable
CREATE TABLE "portal_organization_grants" (
    "organizationId" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,
    "appKey" VARCHAR(64) NOT NULL,

    CONSTRAINT "portal_organization_grants_pkey" PRIMARY KEY ("organizationId","userId","appKey")
);

-- CreateTable
CREATE TABLE "portal_audit_sequence" (
    "id" INTEGER NOT NULL,
    "lastId" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "portal_audit_sequence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "portal_audit_events" (
    "id" INTEGER NOT NULL,
    "occurredAt" TIMESTAMPTZ(3) NOT NULL,
    "actorKind" VARCHAR(16) NOT NULL,
    "actorId" INTEGER,
    "actorEmail" VARCHAR(254),
    "actorDisplayName" VARCHAR(100),
    "action" VARCHAR(48) NOT NULL,
    "operation" VARCHAR(128) NOT NULL,
    "targetType" VARCHAR(32) NOT NULL,
    "targetId" VARCHAR(160),
    "targetLabel" VARCHAR(400) NOT NULL,
    "targetUserId" INTEGER,
    "targetOrganizationId" INTEGER,
    "targetAppKey" VARCHAR(64),
    "changes" JSONB NOT NULL,
    "statusKind" VARCHAR(8) NOT NULL,
    "statusCode" INTEGER NOT NULL,
    "outcome" VARCHAR(8) NOT NULL,
    "reasonCode" VARCHAR(32),

    CONSTRAINT "portal_audit_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "portal_sso_clients" (
    "clientId" VARCHAR(32) NOT NULL,
    "appKey" VARCHAR(64) NOT NULL,
    "startPath" VARCHAR(160) NOT NULL,
    "callbackPath" VARCHAR(160) NOT NULL,
    "issuerOrigin" VARCHAR(512),
    "enabled" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "portal_sso_clients_pkey" PRIMARY KEY ("clientId")
);

-- CreateTable
CREATE TABLE "portal_sso_subjects" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "clientId" VARCHAR(32) NOT NULL,
    "productSubject" VARCHAR(191) NOT NULL,

    CONSTRAINT "portal_sso_subjects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "portal_sso_bindings" (
    "id" SERIAL NOT NULL,
    "subjectId" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,
    "clientId" VARCHAR(32) NOT NULL,
    "organizationId" INTEGER NOT NULL,
    "productOrganization" VARCHAR(191) NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "portal_sso_bindings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "portal_sso_codes" (
    "digest" CHAR(64) NOT NULL,
    "bindingId" INTEGER NOT NULL,
    "bindingVersion" INTEGER NOT NULL,
    "sessionDigest" CHAR(64) NOT NULL,
    "redirectUri" VARCHAR(512) NOT NULL,
    "challenge" CHAR(43) NOT NULL,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "portal_sso_codes_pkey" PRIMARY KEY ("digest")
);

-- CreateTable
CREATE TABLE "portal_sso_tokens" (
    "digest" CHAR(64) NOT NULL,
    "bindingId" INTEGER NOT NULL,
    "bindingVersion" INTEGER NOT NULL,
    "sessionDigest" CHAR(64) NOT NULL,
    "issuerOrigin" VARCHAR(512) NOT NULL,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "portal_sso_tokens_pkey" PRIMARY KEY ("digest")
);

-- CreateTable
CREATE TABLE "portal_account_action_tokens" (
    "digest" CHAR(64) NOT NULL,
    "userId" INTEGER NOT NULL,
    "purpose" "AccountActionPurpose" NOT NULL,
    "userVersion" INTEGER NOT NULL,
    "currentEmail" VARCHAR(254) NOT NULL,
    "recipientEmail" VARCHAR(254) NOT NULL,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "portal_account_action_tokens_pkey" PRIMARY KEY ("digest")
);

-- CreateIndex
CREATE UNIQUE INDEX "portal_users_email_key" ON "portal_users"("email");

-- CreateIndex
CREATE INDEX "portal_grants_appKey_idx" ON "portal_grants"("appKey");

-- CreateIndex
CREATE INDEX "portal_sessions_expiresAt_idx" ON "portal_sessions"("expiresAt");

-- CreateIndex
CREATE INDEX "portal_sessions_userId_idx" ON "portal_sessions"("userId");

-- CreateIndex
CREATE INDEX "portal_login_windows_bucket_idx" ON "portal_login_windows"("bucket");

-- CreateIndex
CREATE INDEX "portal_app_visits_appKey_idx" ON "portal_app_visits"("appKey");

-- CreateIndex
CREATE UNIQUE INDEX "portal_organizations_key_key" ON "portal_organizations"("key");

-- CreateIndex
CREATE INDEX "portal_organization_memberships_userId_idx" ON "portal_organization_memberships"("userId");

-- CreateIndex
CREATE INDEX "portal_organization_applications_appKey_idx" ON "portal_organization_applications"("appKey");

-- CreateIndex
CREATE INDEX "portal_organization_grants_organizationId_appKey_idx" ON "portal_organization_grants"("organizationId", "appKey");

-- CreateIndex
CREATE INDEX "portal_audit_events_action_id_idx" ON "portal_audit_events"("action", "id");

-- CreateIndex
CREATE INDEX "portal_audit_events_targetType_id_idx" ON "portal_audit_events"("targetType", "id");

-- CreateIndex
CREATE INDEX "portal_audit_events_actorId_id_idx" ON "portal_audit_events"("actorId", "id");

-- CreateIndex
CREATE INDEX "portal_audit_events_statusKind_statusCode_id_idx" ON "portal_audit_events"("statusKind", "statusCode", "id");

-- CreateIndex
CREATE INDEX "portal_audit_events_outcome_id_idx" ON "portal_audit_events"("outcome", "id");

-- CreateIndex
CREATE UNIQUE INDEX "portal_sso_clients_appKey_key" ON "portal_sso_clients"("appKey");

-- CreateIndex
CREATE INDEX "portal_sso_subjects_userId_clientId_idx" ON "portal_sso_subjects"("userId", "clientId");

-- CreateIndex
CREATE UNIQUE INDEX "portal_sso_subjects_clientId_productSubject_key" ON "portal_sso_subjects"("clientId", "productSubject");

-- CreateIndex
CREATE UNIQUE INDEX "portal_sso_subjects_id_userId_clientId_key" ON "portal_sso_subjects"("id", "userId", "clientId");

-- CreateIndex
CREATE UNIQUE INDEX "portal_sso_bindings_subjectId_key" ON "portal_sso_bindings"("subjectId");

-- CreateIndex
CREATE INDEX "portal_sso_bindings_clientId_organizationId_idx" ON "portal_sso_bindings"("clientId", "organizationId");

-- CreateIndex
CREATE INDEX "portal_sso_bindings_organizationId_userId_idx" ON "portal_sso_bindings"("organizationId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "portal_sso_bindings_subjectId_userId_clientId_key" ON "portal_sso_bindings"("subjectId", "userId", "clientId");

-- CreateIndex
CREATE UNIQUE INDEX "portal_sso_bindings_userId_clientId_organizationId_key" ON "portal_sso_bindings"("userId", "clientId", "organizationId");

-- CreateIndex
CREATE INDEX "portal_sso_codes_expiresAt_idx" ON "portal_sso_codes"("expiresAt");

-- CreateIndex
CREATE INDEX "portal_sso_tokens_expiresAt_idx" ON "portal_sso_tokens"("expiresAt");

-- CreateIndex
CREATE INDEX "portal_account_action_tokens_expiresAt_idx" ON "portal_account_action_tokens"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "portal_account_action_tokens_userId_purpose_key" ON "portal_account_action_tokens"("userId", "purpose");

-- AddForeignKey
ALTER TABLE "portal_grants" ADD CONSTRAINT "portal_grants_userId_fkey" FOREIGN KEY ("userId") REFERENCES "portal_users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portal_grants" ADD CONSTRAINT "portal_grants_appKey_fkey" FOREIGN KEY ("appKey") REFERENCES "portal_applications"("key") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portal_sessions" ADD CONSTRAINT "portal_sessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "portal_users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portal_app_visits" ADD CONSTRAINT "portal_app_visits_userId_fkey" FOREIGN KEY ("userId") REFERENCES "portal_users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portal_app_visits" ADD CONSTRAINT "portal_app_visits_appKey_fkey" FOREIGN KEY ("appKey") REFERENCES "portal_applications"("key") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portal_organization_memberships" ADD CONSTRAINT "portal_organization_memberships_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "portal_organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portal_organization_memberships" ADD CONSTRAINT "portal_organization_memberships_userId_fkey" FOREIGN KEY ("userId") REFERENCES "portal_users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portal_organization_applications" ADD CONSTRAINT "portal_organization_applications_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "portal_organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portal_organization_applications" ADD CONSTRAINT "portal_organization_applications_appKey_fkey" FOREIGN KEY ("appKey") REFERENCES "portal_applications"("key") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portal_organization_grants" ADD CONSTRAINT "portal_organization_grants_organizationId_userId_fkey" FOREIGN KEY ("organizationId", "userId") REFERENCES "portal_organization_memberships"("organizationId", "userId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portal_organization_grants" ADD CONSTRAINT "portal_organization_grants_organizationId_appKey_fkey" FOREIGN KEY ("organizationId", "appKey") REFERENCES "portal_organization_applications"("organizationId", "appKey") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portal_sso_clients" ADD CONSTRAINT "portal_sso_clients_appKey_fkey" FOREIGN KEY ("appKey") REFERENCES "portal_applications"("key") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portal_sso_subjects" ADD CONSTRAINT "portal_sso_subjects_userId_fkey" FOREIGN KEY ("userId") REFERENCES "portal_users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portal_sso_subjects" ADD CONSTRAINT "portal_sso_subjects_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "portal_sso_clients"("clientId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portal_sso_bindings" ADD CONSTRAINT "portal_sso_bindings_subjectId_userId_clientId_fkey" FOREIGN KEY ("subjectId", "userId", "clientId") REFERENCES "portal_sso_subjects"("id", "userId", "clientId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portal_sso_bindings" ADD CONSTRAINT "portal_sso_bindings_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "portal_organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portal_sso_codes" ADD CONSTRAINT "portal_sso_codes_bindingId_fkey" FOREIGN KEY ("bindingId") REFERENCES "portal_sso_bindings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portal_sso_codes" ADD CONSTRAINT "portal_sso_codes_sessionDigest_fkey" FOREIGN KEY ("sessionDigest") REFERENCES "portal_sessions"("digest") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portal_sso_tokens" ADD CONSTRAINT "portal_sso_tokens_bindingId_fkey" FOREIGN KEY ("bindingId") REFERENCES "portal_sso_bindings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portal_sso_tokens" ADD CONSTRAINT "portal_sso_tokens_sessionDigest_fkey" FOREIGN KEY ("sessionDigest") REFERENCES "portal_sessions"("digest") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portal_account_action_tokens" ADD CONSTRAINT "portal_account_action_tokens_userId_fkey" FOREIGN KEY ("userId") REFERENCES "portal_users"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Fresh isolated portal only. No product accounts, grants or identity bindings.
INSERT INTO portal_applications ("key","name","description","launchPath","enabled") VALUES
('crm','VSPH CRM','Customer management','/crm/v2/login',true),
('lms','VSPH LMS','Learning management','/lms/login',true);
INSERT INTO portal_audit_sequence ("id","lastId") VALUES(1,0);
INSERT INTO portal_organizations ("key","name","enabled","createdAt","updatedAt","brandMark") VALUES
('vsph','VSPH Global',true,CURRENT_TIMESTAMP(3),CURRENT_TIMESTAMP(3),'vsph');
INSERT INTO portal_organization_applications ("organizationId","appKey")
SELECT o.id,a.key FROM portal_organizations o CROSS JOIN portal_applications a WHERE o.key='vsph' AND a.key IN ('crm','lms');
INSERT INTO portal_sso_clients ("clientId","appKey","startPath","callbackPath","enabled") VALUES
('vsph-crm','crm','/crm/v2/portal-sso','/crm/v2/portal-sso/callback',false),
('vsph-lms','lms','/lms/api/auth/portal/start/','/lms/api/auth/portal/callback/',false);
