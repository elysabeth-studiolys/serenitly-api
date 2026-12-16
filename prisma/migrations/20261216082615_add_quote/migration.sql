-- CreateTable
CREATE TABLE `quotes` (
    `id` CHAR(36) NOT NULL,
    `quote_text` VARCHAR(500) NOT NULL,
    `author` VARCHAR(100) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `quotes_quote_text_key`(`quote_text`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
