-- DropForeignKey
ALTER TABLE `quotes` DROP FOREIGN KEY `quotes_user_id_fkey`;

-- DropIndex
DROP INDEX `quotes_user_id_quote_text_key` ON `quotes`;

-- AlterTable
ALTER TABLE `quotes` DROP COLUMN `deleted_at`,
    DROP COLUMN `isFavorite`,
    DROP COLUMN `server_updated_at`,
    DROP COLUMN `user_id`,
    ALTER COLUMN `updated_at` DROP DEFAULT;

-- CreateTable
CREATE TABLE `favorite_quotes` (
    `id` CHAR(36) NOT NULL,
    `user_id` CHAR(36) NOT NULL,
    `quote_id` CHAR(36) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `server_updated_at` DATETIME(3) NOT NULL,
    `deleted_at` DATETIME(3) NULL,

    INDEX `favorite_quotes_quote_id_idx`(`quote_id`),
    UNIQUE INDEX `favorite_quotes_user_id_quote_id_key`(`user_id`, `quote_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE UNIQUE INDEX `quotes_quote_text_key` ON `quotes`(`quote_text`);

-- AddForeignKey
ALTER TABLE `favorite_quotes` ADD CONSTRAINT `favorite_quotes_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `favorite_quotes` ADD CONSTRAINT `favorite_quotes_quote_id_fkey` FOREIGN KEY (`quote_id`) REFERENCES `quotes`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

