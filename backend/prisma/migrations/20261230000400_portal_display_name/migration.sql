-- Optional operator-managed account display name. Existing accounts remain null.
ALTER TABLE `portal_users` ADD COLUMN `displayName` VARCHAR(100) NULL;
