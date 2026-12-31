-- Add-only, no backfill and no plaintext credential links.
CREATE TABLE `portal_account_action_tokens` (
  `digest` CHAR(64) NOT NULL,
  `userId` INTEGER NOT NULL,
  `purpose` ENUM('invite','reset','email_change') NOT NULL,
  `userVersion` INTEGER NOT NULL,
  `currentEmail` VARCHAR(254) NOT NULL,
  `recipientEmail` VARCHAR(254) NOT NULL,
  `expiresAt` DATETIME(3) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL,
  UNIQUE INDEX `portal_account_action_tokens_userId_purpose_key`(`userId`, `purpose`),
  INDEX `portal_account_action_tokens_expiresAt_idx`(`expiresAt`),
  PRIMARY KEY (`digest`),
  CONSTRAINT `portal_account_action_tokens_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `portal_users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;
