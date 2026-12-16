/*
  Warnings:

  - You are about to drop the `favorite_quotes` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[user_id,quote_text]` on the table `quotes` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `isFavorite` to the `quotes` table without a default value. This is not possible if the table is not empty.
  - Added the required column `server_updated_at` to the `quotes` table without a default value. This is not possible if the table is not empty.
  - Added the required column `user_id` to the `quotes` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE `favorite_quotes` DROP FOREIGN KEY `favorite_quotes_user_id_fkey`;

-- DropIndex
DROP INDEX `quotes_quote_text_key` ON `quotes`;

-- AlterTable
ALTER TABLE `quotes` ADD COLUMN `deleted_at` DATETIME(3) NULL,
    ADD COLUMN `isFavorite` BOOLEAN NOT NULL,
    ADD COLUMN `server_updated_at` DATETIME(3) NOT NULL,
    ADD COLUMN `user_id` CHAR(36) NOT NULL,
    MODIFY `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3);

-- DropTable
DROP TABLE `favorite_quotes`;

-- CreateIndex
CREATE UNIQUE INDEX `quotes_user_id_quote_text_key` ON `quotes`(`user_id`, `quote_text`);

-- AddForeignKey
ALTER TABLE `quotes` ADD CONSTRAINT `quotes_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
