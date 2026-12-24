CREATE TABLE `Staff` (
  `id` VARCHAR(191) NOT NULL, `email` VARCHAR(191) NOT NULL, `name` VARCHAR(120) NOT NULL,
  `passwordHash` VARCHAR(255) NOT NULL, `isActive` BOOLEAN NOT NULL DEFAULT true,
  `failedLogins` INTEGER NOT NULL DEFAULT 0, `lockedUntil` DATETIME(3) NULL,
  UNIQUE INDEX `Staff_email_key`(`email`), PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `Image` (
  `id` VARCHAR(191) NOT NULL, `data` MEDIUMBLOB NOT NULL, PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `Category` (
  `id` VARCHAR(191) NOT NULL, `slug` VARCHAR(160) NOT NULL, `name` VARCHAR(120) NOT NULL,
  `imageUrl` VARCHAR(255) NULL,
  UNIQUE INDEX `Category_slug_key`(`slug`), UNIQUE INDEX `Category_name_key`(`name`), PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `Product` (
  `id` VARCHAR(191) NOT NULL, `slug` VARCHAR(180) NOT NULL, `name` VARCHAR(160) NOT NULL,
  `description` TEXT NULL, `unit` VARCHAR(50) NULL, `price` INTEGER NULL, `imageUrl` VARCHAR(255) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), `categoryId` VARCHAR(191) NOT NULL,
  UNIQUE INDEX `Product_slug_key`(`slug`), PRIMARY KEY (`id`),
  CONSTRAINT `Product_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `Category`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

INSERT INTO `Category` (`id`,`slug`,`name`,`imageUrl`) VALUES
('cat_amenities','amenities','Amenities','/images/category-amenities.jpg'),
('cat_laundry','laundry-chemicals','Laundry Chemicals','/images/category-laundry.jpg'),
('cat_housekeeping','housekeeping-chemicals','Housekeeping Chemicals','/images/category-housekeeping.jpg'),
('cat_linen','linen-hotel-rumah-sakit','Linen Hotel & Rumah Sakit','/images/category-linen.jpg');
