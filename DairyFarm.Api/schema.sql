-- =======================================================
-- Dairy Farm Management System - Full MySQL Schema & Seed
-- =======================================================

CREATE DATABASE IF NOT EXISTS `dairyfarm` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `dairyfarm`;

-- 1. Farms Table
CREATE TABLE IF NOT EXISTS `farms` (
  `Id` INT NOT NULL AUTO_INCREMENT,
  `Name` VARCHAR(150) NOT NULL,
  `Location` VARCHAR(250) NOT NULL,
  `TotalCapacity` INT NOT NULL DEFAULT 100,
  `ActiveCows` INT NOT NULL DEFAULT 0,
  `ManagerName` VARCHAR(100) NOT NULL,
  `ContactPhone` VARCHAR(50) NOT NULL,
  `IsPrimary` TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`Id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 2. Roles Table
CREATE TABLE IF NOT EXISTS `roles` (
  `Id` INT NOT NULL AUTO_INCREMENT,
  `Name` VARCHAR(100) NOT NULL,
  `Code` VARCHAR(50) NOT NULL,
  `Description` VARCHAR(255) NULL,
  `IsSystem` TINYINT(1) NOT NULL DEFAULT 0,
  `PermissionsJson` LONGTEXT NULL,
  PRIMARY KEY (`Id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 3. Users Table
CREATE TABLE IF NOT EXISTS `users` (
  `Id` INT NOT NULL AUTO_INCREMENT,
  `Name` VARCHAR(100) NOT NULL,
  `Email` VARCHAR(150) NOT NULL UNIQUE,
  `PasswordHash` VARCHAR(255) NOT NULL,
  `RoleId` INT NOT NULL DEFAULT 1,
  `RoleName` VARCHAR(100) NOT NULL DEFAULT 'Worker',
  `Phone` VARCHAR(50) NULL,
  `FarmId` INT NOT NULL DEFAULT 1,
  `IsActive` TINYINT(1) NOT NULL DEFAULT 1,
  `CreatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`Id`),
  INDEX `IX_users_Email` (`Email`),
  INDEX `IX_users_FarmId` (`FarmId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 4. Animals / Cows Table
CREATE TABLE IF NOT EXISTS `animals` (
  `Id` INT NOT NULL AUTO_INCREMENT,
  `TagNumber` VARCHAR(50) NOT NULL UNIQUE,
  `Name` VARCHAR(100) NOT NULL,
  `Breed` VARCHAR(100) NOT NULL DEFAULT 'Holstein Friesian',
  `Category` VARCHAR(50) NOT NULL DEFAULT 'Cow',
  `Status` VARCHAR(50) NOT NULL DEFAULT 'Lactating',
  `Gender` VARCHAR(20) NOT NULL DEFAULT 'Female',
  `DateOfBirth` VARCHAR(20) NOT NULL,
  `WeightKg` DECIMAL(10,2) NOT NULL DEFAULT 500.00,
  `SireTag` VARCHAR(50) NULL,
  `DamTag` VARCHAR(50) NULL,
  `FarmId` INT NOT NULL DEFAULT 1,
  `GroupName` VARCHAR(100) NOT NULL DEFAULT 'High Yield',
  `CurrentLactation` INT NOT NULL DEFAULT 1,
  `PhotoUrl` LONGTEXT NULL,
  `Notes` LONGTEXT NULL,
  `CreatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`Id`),
  INDEX `IX_animals_TagNumber` (`TagNumber`),
  INDEX `IX_animals_Status` (`Status`),
  INDEX `IX_animals_FarmId` (`FarmId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 5. Milk Records Table
CREATE TABLE IF NOT EXISTS `milk_records` (
  `Id` INT NOT NULL AUTO_INCREMENT,
  `AnimalId` INT NOT NULL,
  `AnimalTag` VARCHAR(50) NOT NULL,
  `Date` VARCHAR(20) NOT NULL,
  `MorningLitres` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `EveningLitres` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `TotalLitres` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `FatPercentage` DECIMAL(5,2) NOT NULL DEFAULT 3.80,
  `ProteinPercentage` DECIMAL(5,2) NOT NULL DEFAULT 3.20,
  `SnfPercentage` DECIMAL(5,2) NOT NULL DEFAULT 8.50,
  `QualityGrade` VARCHAR(10) NOT NULL DEFAULT 'Grade A',
  `Shift` VARCHAR(50) NOT NULL DEFAULT 'Both',
  `MilkerName` VARCHAR(100) NULL,
  `Notes` LONGTEXT NULL,
  `FarmId` INT NOT NULL DEFAULT 1,
  PRIMARY KEY (`Id`),
  INDEX `IX_milk_AnimalId_Date` (`AnimalId`, `Date`),
  INDEX `IX_milk_Date` (`Date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 6. Customers Table
CREATE TABLE IF NOT EXISTS `customers` (
  `Id` INT NOT NULL AUTO_INCREMENT,
  `Name` VARCHAR(150) NOT NULL,
  `Phone` VARCHAR(50) NULL,
  `Email` VARCHAR(150) NULL,
  `Address` LONGTEXT NULL,
  `CustomerType` VARCHAR(50) NOT NULL DEFAULT 'Wholesale',
  `DailyQuotaLitres` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `RatePerLitre` DECIMAL(10,2) NOT NULL DEFAULT 150.00,
  `Balance` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `PaymentTerms` VARCHAR(50) NOT NULL DEFAULT 'Weekly',
  `Status` VARCHAR(50) NOT NULL DEFAULT 'Active',
  `FarmId` INT NOT NULL DEFAULT 1,
  PRIMARY KEY (`Id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 7. Financial Transactions Table
CREATE TABLE IF NOT EXISTS `financial_transactions` (
  `Id` INT NOT NULL AUTO_INCREMENT,
  `Date` VARCHAR(20) NOT NULL,
  `Type` VARCHAR(50) NOT NULL,
  `Category` VARCHAR(100) NOT NULL,
  `Amount` DECIMAL(14,2) NOT NULL,
  `ReferenceNumber` VARCHAR(100) NULL,
  `Description` LONGTEXT NULL,
  `EntityType` VARCHAR(50) NULL,
  `EntityId` VARCHAR(50) NULL,
  `EntityName` VARCHAR(150) NULL,
  `PaymentMethod` VARCHAR(50) NOT NULL DEFAULT 'Bank Transfer',
  `Status` VARCHAR(50) NOT NULL DEFAULT 'Completed',
  `ReceiptUrl` LONGTEXT NULL,
  `FarmId` INT NOT NULL DEFAULT 1,
  PRIMARY KEY (`Id`),
  INDEX `IX_finance_Date` (`Date`),
  INDEX `IX_finance_Type` (`Type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 8. Feed Items & Inventory Table
CREATE TABLE IF NOT EXISTS `feed_items` (
  `Id` INT NOT NULL AUTO_INCREMENT,
  `Name` VARCHAR(150) NOT NULL,
  `Category` VARCHAR(100) NOT NULL,
  `StockQuantity` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `Unit` VARCHAR(50) NOT NULL DEFAULT 'kg',
  `CostPerKg` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `DryMatterPercentage` DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  `ProteinPercentage` DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  `EnergyMcal` DECIMAL(8,2) NOT NULL DEFAULT 0.00,
  `ReorderThreshold` DECIMAL(10,2) NOT NULL DEFAULT 500.00,
  `Supplier` VARCHAR(150) NULL,
  `FarmId` INT NOT NULL DEFAULT 1,
  PRIMARY KEY (`Id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 9. Health Records Table
CREATE TABLE IF NOT EXISTS `health_records` (
  `Id` INT NOT NULL AUTO_INCREMENT,
  `AnimalId` INT NOT NULL,
  `AnimalTag` VARCHAR(50) NOT NULL,
  `DiagnosisDate` VARCHAR(20) NOT NULL,
  `DiseaseName` VARCHAR(150) NOT NULL,
  `Severity` VARCHAR(50) NOT NULL DEFAULT 'Moderate',
  `Symptoms` LONGTEXT NULL,
  `TreatmentPlan` LONGTEXT NULL,
  `Veterinarian` VARCHAR(150) NULL,
  `MedicationGiven` VARCHAR(150) NULL,
  `Dosage` VARCHAR(100) NULL,
  `WithdrawalDays` INT NOT NULL DEFAULT 0,
  `MilkWithholdingUntil` VARCHAR(20) NULL,
  `Cost` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `FollowUpDate` VARCHAR(20) NULL,
  `Status` VARCHAR(50) NOT NULL DEFAULT 'Active',
  `FarmId` INT NOT NULL DEFAULT 1,
  PRIMARY KEY (`Id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 10. Breeding Events Table
CREATE TABLE IF NOT EXISTS `breeding_events` (
  `Id` INT NOT NULL AUTO_INCREMENT,
  `AnimalId` INT NOT NULL,
  `AnimalTag` VARCHAR(50) NOT NULL,
  `EventType` VARCHAR(50) NOT NULL,
  `EventDate` VARCHAR(20) NOT NULL,
  `BullTag` VARCHAR(50) NULL,
  `SemenBatch` VARCHAR(100) NULL,
  `Inseminator` VARCHAR(100) NULL,
  `Method` VARCHAR(50) NOT NULL DEFAULT 'Artificial Insemination',
  `Result` VARCHAR(50) NULL,
  `Cost` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `Notes` LONGTEXT NULL,
  `FarmId` INT NOT NULL DEFAULT 1,
  PRIMARY KEY (`Id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 11. Tasks Table
CREATE TABLE IF NOT EXISTS `tasks` (
  `Id` INT NOT NULL AUTO_INCREMENT,
  `Title` VARCHAR(200) NOT NULL,
  `Description` LONGTEXT NULL,
  `Category` VARCHAR(100) NOT NULL DEFAULT 'General',
  `Priority` VARCHAR(50) NOT NULL DEFAULT 'Medium',
  `DueDate` VARCHAR(20) NOT NULL,
  `AssignedTo` VARCHAR(100) NULL,
  `Status` VARCHAR(50) NOT NULL DEFAULT 'Pending',
  `AnimalId` INT NULL,
  `CompletedAt` DATETIME NULL,
  `FarmId` INT NOT NULL DEFAULT 1,
  PRIMARY KEY (`Id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- =======================================================
-- Initial Seed Data
-- =======================================================
INSERT INTO `farms` (`Id`, `Name`, `Location`, `TotalCapacity`, `ActiveCows`, `ManagerName`, `ContactPhone`, `IsPrimary`)
VALUES (1, 'Main Dairy Farm', 'Plot 42, Dairy Sector, Punjab', 100, 32, 'Muhammad Ali', '+92 300 1234567', 1)
ON DUPLICATE KEY UPDATE `Name`=VALUES(`Name`);

INSERT INTO `roles` (`Id`, `Name`, `Code`, `Description`, `IsSystem`)
VALUES 
(1, 'System Administrator', 'ADMIN', 'Full control and configuration.', 1),
(2, 'Farm Manager', 'MANAGER', 'Day-to-day operations and inventory.', 1),
(3, 'Veterinarian', 'VETERINARIAN', 'Clinical exams and treatments.', 1),
(4, 'Accountant', 'ACCOUNTANT', 'Financial records and billing.', 1),
(5, 'Worker', 'WORKER', 'Milking entries and field tasks.', 1)
ON DUPLICATE KEY UPDATE `Name`=VALUES(`Name`);

-- Default Admin User (Password: Admin@123456)
INSERT INTO `users` (`Id`, `Name`, `Email`, `PasswordHash`, `RoleId`, `RoleName`, `Phone`, `FarmId`, `IsActive`)
VALUES (1, 'Admin User', 'admin@dairyfarm.com', '$2a$11$Wq1lUvLsqqfHq0bZz9w.re3Y1m34t.6g99WqTklD1oB76P3q1Bfuy', 1, 'System Administrator', '+92 300 1234567', 1, 1)
ON DUPLICATE KEY UPDATE `Email`=VALUES(`Email`);
