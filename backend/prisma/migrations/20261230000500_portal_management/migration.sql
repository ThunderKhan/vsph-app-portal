-- Additional portal-only records. No existing account, direct grant, visit or session is removed.
ALTER TABLE `portal_users` ADD COLUMN `mustChangePassword` BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE `portal_applications` ADD COLUMN `description` VARCHAR(240) NOT NULL DEFAULT '',
    ADD COLUMN `launchPath` VARCHAR(200) NULL;

-- Only these existing code-owned entries get an initial launch path. Unknown old
-- registry rows remain unlaunchable until explicitly registered by an operator.
UPDATE `portal_applications` SET `description`='Customer management', `launchPath`='/crm/v2/login' WHERE `key`='crm';
UPDATE `portal_applications` SET `description`='Learning management', `launchPath`='/lms/login' WHERE `key`='lms';
UPDATE `portal_applications` SET `enabled`=false WHERE `launchPath` IS NULL;

CREATE TABLE `portal_organizations` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `key` VARCHAR(64) NOT NULL,
    `name` VARCHAR(80) NOT NULL,
    `enabled` BOOLEAN NOT NULL DEFAULT true,
    UNIQUE INDEX `portal_organizations_key_key`(`key`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

CREATE TABLE `portal_organization_memberships` (
    `organizationId` INTEGER NOT NULL,
    `userId` INTEGER NOT NULL,
    INDEX `portal_organization_memberships_userId_idx`(`userId`),
    PRIMARY KEY (`organizationId`,`userId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

CREATE TABLE `portal_organization_applications` (
    `organizationId` INTEGER NOT NULL,
    `appKey` VARCHAR(64) NOT NULL,
    INDEX `portal_organization_applications_appKey_idx`(`appKey`),
    PRIMARY KEY (`organizationId`,`appKey`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

CREATE TABLE `portal_organization_grants` (
    `organizationId` INTEGER NOT NULL,
    `userId` INTEGER NOT NULL,
    `appKey` VARCHAR(64) NOT NULL,
    INDEX `portal_organization_grants_organizationId_appKey_idx`(`organizationId`,`appKey`),
    PRIMARY KEY (`organizationId`,`userId`,`appKey`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

ALTER TABLE `portal_organization_memberships` ADD CONSTRAINT `portal_organization_memberships_organizationId_fkey` FOREIGN KEY (`organizationId`) REFERENCES `portal_organizations`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `portal_organization_memberships` ADD CONSTRAINT `portal_organization_memberships_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `portal_users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `portal_organization_applications` ADD CONSTRAINT `portal_organization_applications_organizationId_fkey` FOREIGN KEY (`organizationId`) REFERENCES `portal_organizations`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `portal_organization_applications` ADD CONSTRAINT `portal_organization_applications_appKey_fkey` FOREIGN KEY (`appKey`) REFERENCES `portal_applications`(`key`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `portal_organization_grants` ADD CONSTRAINT `portal_organization_grants_organizationId_userId_fkey` FOREIGN KEY (`organizationId`,`userId`) REFERENCES `portal_organization_memberships`(`organizationId`,`userId`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `portal_organization_grants` ADD CONSTRAINT `portal_organization_grants_organizationId_appKey_fkey` FOREIGN KEY (`organizationId`,`appKey`) REFERENCES `portal_organization_applications`(`organizationId`,`appKey`) ON DELETE CASCADE ON UPDATE CASCADE;
