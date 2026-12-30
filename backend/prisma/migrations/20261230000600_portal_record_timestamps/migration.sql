-- Legacy creation/update dates were not recorded. Leave their values NULL;
-- do not backfill them with deployment time or infer them from IDs.
ALTER TABLE `portal_users` ADD COLUMN `createdAt` DATETIME(3) NULL,
    ADD COLUMN `updatedAt` DATETIME(3) NULL;
ALTER TABLE `portal_applications` ADD COLUMN `createdAt` DATETIME(3) NULL,
    ADD COLUMN `updatedAt` DATETIME(3) NULL;
ALTER TABLE `portal_organizations` ADD COLUMN `createdAt` DATETIME(3) NULL,
    ADD COLUMN `updatedAt` DATETIME(3) NULL;
