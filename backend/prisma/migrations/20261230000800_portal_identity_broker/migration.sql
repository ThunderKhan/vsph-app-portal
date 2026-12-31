-- AlterTable
ALTER TABLE `portal_organizations` ADD COLUMN `brandMark` VARCHAR(16) NULL;

-- CreateTable
CREATE TABLE `portal_sso_clients` (
    `clientId` VARCHAR(32) NOT NULL,
    `appKey` VARCHAR(64) NOT NULL,
    `startPath` VARCHAR(160) NOT NULL,
    `callbackPath` VARCHAR(160) NOT NULL,
    `issuerOrigin` VARCHAR(512) NULL,
    `enabled` BOOLEAN NOT NULL DEFAULT false,

    UNIQUE INDEX `portal_sso_clients_appKey_key`(`appKey`),
    PRIMARY KEY (`clientId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

-- CreateTable
CREATE TABLE `portal_sso_subjects` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `userId` INTEGER NOT NULL,
    `clientId` VARCHAR(32) NOT NULL,
    `productSubject` VARCHAR(191) NOT NULL,

    INDEX `portal_sso_subjects_userId_clientId_idx`(`userId`, `clientId`),
    UNIQUE INDEX `portal_sso_subjects_clientId_productSubject_key`(`clientId`, `productSubject`),
    UNIQUE INDEX `portal_sso_subjects_id_userId_clientId_key`(`id`, `userId`, `clientId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

-- CreateTable
CREATE TABLE `portal_sso_bindings` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `subjectId` INTEGER NOT NULL,
    `userId` INTEGER NOT NULL,
    `clientId` VARCHAR(32) NOT NULL,
    `organizationId` INTEGER NOT NULL,
    `productOrganization` VARCHAR(191) NOT NULL,
    `enabled` BOOLEAN NOT NULL DEFAULT true,
    `version` INTEGER NOT NULL DEFAULT 1,

    UNIQUE INDEX `portal_sso_bindings_subjectId_key`(`subjectId`),
    INDEX `portal_sso_bindings_clientId_organizationId_idx`(`clientId`, `organizationId`),
    INDEX `portal_sso_bindings_organizationId_userId_idx`(`organizationId`, `userId`),
    UNIQUE INDEX `portal_sso_bindings_subjectId_userId_clientId_key`(`subjectId`, `userId`, `clientId`),
    UNIQUE INDEX `portal_sso_bindings_userId_clientId_organizationId_key`(`userId`, `clientId`, `organizationId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

-- CreateTable
CREATE TABLE `portal_sso_codes` (
    `digest` CHAR(64) NOT NULL,
    `bindingId` INTEGER NOT NULL,
    `bindingVersion` INTEGER NOT NULL,
    `sessionDigest` CHAR(64) NOT NULL,
    `redirectUri` VARCHAR(512) NOT NULL,
    `challenge` CHAR(43) NOT NULL,
    `expiresAt` DATETIME(3) NOT NULL,

    INDEX `portal_sso_codes_expiresAt_idx`(`expiresAt`),
    PRIMARY KEY (`digest`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

-- CreateTable
CREATE TABLE `portal_sso_tokens` (
    `digest` CHAR(64) NOT NULL,
    `bindingId` INTEGER NOT NULL,
    `bindingVersion` INTEGER NOT NULL,
    `sessionDigest` CHAR(64) NOT NULL,
    `issuerOrigin` VARCHAR(512) NOT NULL,
    `expiresAt` DATETIME(3) NOT NULL,

    INDEX `portal_sso_tokens_expiresAt_idx`(`expiresAt`),
    PRIMARY KEY (`digest`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

-- AddForeignKey
ALTER TABLE `portal_sso_clients` ADD CONSTRAINT `portal_sso_clients_appKey_fkey` FOREIGN KEY (`appKey`) REFERENCES `portal_applications`(`key`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `portal_sso_subjects` ADD CONSTRAINT `portal_sso_subjects_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `portal_users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `portal_sso_subjects` ADD CONSTRAINT `portal_sso_subjects_clientId_fkey` FOREIGN KEY (`clientId`) REFERENCES `portal_sso_clients`(`clientId`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `portal_sso_bindings` ADD CONSTRAINT `portal_sso_bindings_subjectId_userId_clientId_fkey` FOREIGN KEY (`subjectId`, `userId`, `clientId`) REFERENCES `portal_sso_subjects`(`id`, `userId`, `clientId`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `portal_sso_bindings` ADD CONSTRAINT `portal_sso_bindings_organizationId_fkey` FOREIGN KEY (`organizationId`) REFERENCES `portal_organizations`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `portal_sso_codes` ADD CONSTRAINT `portal_sso_codes_bindingId_fkey` FOREIGN KEY (`bindingId`) REFERENCES `portal_sso_bindings`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `portal_sso_codes` ADD CONSTRAINT `portal_sso_codes_sessionDigest_fkey` FOREIGN KEY (`sessionDigest`) REFERENCES `portal_sessions`(`digest`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `portal_sso_tokens` ADD CONSTRAINT `portal_sso_tokens_bindingId_fkey` FOREIGN KEY (`bindingId`) REFERENCES `portal_sso_bindings`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `portal_sso_tokens` ADD CONSTRAINT `portal_sso_tokens_sessionDigest_fkey` FOREIGN KEY (`sessionDigest`) REFERENCES `portal_sessions`(`digest`) ON DELETE CASCADE ON UPDATE CASCADE;


-- One-time idempotent VSPH registry baseline. Never reset a pre-existing org's
-- display name, status, dates, members or grants, and never seed user access.
INSERT INTO `portal_organizations` (`key`,`name`,`enabled`,`createdAt`,`updatedAt`,`brandMark`)
SELECT 'vsph','VSPH Global',true,UTC_TIMESTAMP(3),UTC_TIMESTAMP(3),'vsph'
WHERE NOT EXISTS (SELECT 1 FROM `portal_organizations` WHERE `key`='vsph');
UPDATE `portal_organizations` SET `brandMark`='vsph' WHERE `key`='vsph' AND `brandMark` IS NULL;
INSERT INTO `portal_organization_applications` (`organizationId`,`appKey`)
SELECT o.id,a.`key` FROM `portal_organizations` o CROSS JOIN `portal_applications` a
WHERE o.`key`='vsph' AND a.`key` IN ('crm','lms')
AND NOT EXISTS (SELECT 1 FROM `portal_organization_applications` oa WHERE oa.`organizationId`=o.id AND oa.`appKey`=a.`key`);

-- Explicit registered clients are disabled until private configuration,
-- native product validation and operator enablement. No identity is mapped.
INSERT INTO `portal_sso_clients` (`clientId`,`appKey`,`startPath`,`callbackPath`,`enabled`) VALUES
('vsph-crm','crm','/crm/v2/portal-sso','/crm/v2/portal-sso/callback',false),
('vsph-lms','lms','/lms/api/auth/portal/start/','/lms/api/auth/portal/callback/',false);
