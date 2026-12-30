-- Audit recording starts with this release; no invented legacy history.
CREATE TABLE `portal_audit_sequence` (
  `id` INTEGER NOT NULL,
  `lastId` INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;

INSERT INTO `portal_audit_sequence` (`id`, `lastId`) VALUES (1, 0);

CREATE TABLE `portal_audit_events` (
  `id` INTEGER NOT NULL,
  `occurredAt` DATETIME(3) NOT NULL,
  `actorKind` VARCHAR(16) NOT NULL,
  `actorId` INTEGER NULL,
  `actorEmail` VARCHAR(254) NULL,
  `actorDisplayName` VARCHAR(100) NULL,
  `action` VARCHAR(48) NOT NULL,
  `operation` VARCHAR(128) NOT NULL,
  `targetType` VARCHAR(32) NOT NULL,
  `targetId` VARCHAR(160) NULL,
  `targetLabel` VARCHAR(400) NOT NULL,
  `targetUserId` INTEGER NULL,
  `targetOrganizationId` INTEGER NULL,
  `targetAppKey` VARCHAR(64) NULL,
  `changes` JSON NOT NULL,
  `statusKind` VARCHAR(8) NOT NULL,
  `statusCode` INTEGER NOT NULL,
  `outcome` VARCHAR(8) NOT NULL,
  `reasonCode` VARCHAR(32) NULL,

  INDEX `portal_audit_events_action_id_idx` (`action`, `id`),
  INDEX `portal_audit_events_targetType_id_idx` (`targetType`, `id`),
  INDEX `portal_audit_events_actorId_id_idx` (`actorId`, `id`),
  INDEX `portal_audit_events_statusKind_statusCode_id_idx` (`statusKind`, `statusCode`, `id`),
  INDEX `portal_audit_events_outcome_id_idx` (`outcome`, `id`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;
