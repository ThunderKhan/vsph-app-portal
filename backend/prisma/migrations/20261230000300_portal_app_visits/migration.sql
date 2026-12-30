-- Add isolated, per-user accepted portal launch history.
CREATE TABLE `portal_app_visits` (
    `userId` INTEGER NOT NULL,
    `appKey` VARCHAR(64) NOT NULL,
    `visitCount` INTEGER NOT NULL DEFAULT 1,
    `lastVisitedAt` DATETIME(3) NOT NULL,

    INDEX `portal_app_visits_appKey_idx`(`appKey`),
    PRIMARY KEY (`userId`, `appKey`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

ALTER TABLE `portal_app_visits` ADD CONSTRAINT `portal_app_visits_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `portal_users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `portal_app_visits` ADD CONSTRAINT `portal_app_visits_appKey_fkey` FOREIGN KEY (`appKey`) REFERENCES `portal_applications`(`key`) ON DELETE CASCADE ON UPDATE CASCADE;
