CREATE TABLE `engineers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`employeeCode` varchar(50) NOT NULL,
	`department` enum('Structural','Mechanical','Electrical','Civil','Architectural') NOT NULL,
	`position` enum('Junior','Senior','Team Leader') NOT NULL,
	`hourlyRate` int NOT NULL DEFAULT 85,
	`sheetProductionsYTD` int NOT NULL DEFAULT 0,
	`isActive` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `engineers_id` PRIMARY KEY(`id`),
	CONSTRAINT `engineers_employeeCode_unique` UNIQUE(`employeeCode`)
);
--> statement-breakpoint
CREATE TABLE `lodAimReference` (
	`id` int AUTO_INCREMENT NOT NULL,
	`type` enum('LOD','AIM') NOT NULL,
	`code` varchar(50) NOT NULL,
	`name` varchar(255) NOT NULL,
	`description` text,
	`sortOrder` int NOT NULL DEFAULT 0,
	CONSTRAINT `lodAimReference_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `projectAssignments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`projectId` int NOT NULL,
	`engineerId` int NOT NULL,
	`role` varchar(100),
	`assignedAt` timestamp NOT NULL DEFAULT (now()),
	`isActive` boolean NOT NULL DEFAULT true,
	CONSTRAINT `projectAssignments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `projects` (
	`id` int AUTO_INCREMENT NOT NULL,
	`projectCode` varchar(50) NOT NULL,
	`projectName` varchar(255) NOT NULL,
	`clientName` varchar(255),
	`teamLeaderId` int NOT NULL,
	`department` enum('Structural','Mechanical','Electrical','Civil','Architectural') NOT NULL,
	`originalBudget` int NOT NULL,
	`currentBudget` int NOT NULL,
	`status` enum('Active','On Hold','Completed','Cancelled') NOT NULL DEFAULT 'Active',
	`startDate` timestamp,
	`endDate` timestamp,
	`finalizationDate` timestamp,
	`isFinalized` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `projects_id` PRIMARY KEY(`id`),
	CONSTRAINT `projects_projectCode_unique` UNIQUE(`projectCode`)
);
--> statement-breakpoint
CREATE TABLE `tasks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`taskName` varchar(255) NOT NULL,
	`taskCode` varchar(50) NOT NULL,
	`category` enum('Project Work','Leave','Permission','Training','Mission','Administrative') NOT NULL,
	`taskType` enum('Billable','Non-Billable','Leave','Administrative') NOT NULL,
	`description` text,
	`isActive` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `tasks_id` PRIMARY KEY(`id`),
	CONSTRAINT `tasks_taskCode_unique` UNIQUE(`taskCode`)
);
--> statement-breakpoint
CREATE TABLE `timesheetEntries` (
	`id` int AUTO_INCREMENT NOT NULL,
	`timesheetId` int NOT NULL,
	`entryDate` timestamp NOT NULL,
	`projectId` int,
	`taskId` int NOT NULL,
	`taskDescription` text,
	`hours` int NOT NULL,
	`sheetName` varchar(100),
	`lod` enum('LOD 200','LOD 300','LOD 350','LOD 400','LOD 500'),
	`aim` enum('AIM-Brief','AIM-Concept','AIM-Design','AIM-Build','AIM-Handover','AIM-Operation'),
	`isPostFinalization` boolean NOT NULL DEFAULT false,
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `timesheetEntries_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `timesheets` (
	`id` int AUTO_INCREMENT NOT NULL,
	`engineerId` int NOT NULL,
	`weekStartDate` timestamp NOT NULL,
	`status` enum('Draft','Submitted','Approved','Rejected') NOT NULL DEFAULT 'Draft',
	`teamLeaderApproval` enum('Pending','Approved','Rejected') DEFAULT 'Pending',
	`teamLeaderApprovedBy` int,
	`teamLeaderApprovedAt` timestamp,
	`teamLeaderComments` text,
	`managementApproval` enum('Pending','Approved','Rejected') DEFAULT 'Pending',
	`managementApprovedBy` int,
	`managementApprovedAt` timestamp,
	`managementComments` text,
	`totalHours` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`submittedAt` timestamp,
	CONSTRAINT `timesheets_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `variationOrders` (
	`id` int AUTO_INCREMENT NOT NULL,
	`projectId` int NOT NULL,
	`voNumber` varchar(50) NOT NULL,
	`description` text NOT NULL,
	`reason` enum('Scope Change','Technical','Regulatory','Client Request','Design Change','Other') NOT NULL,
	`budgetImpact` int NOT NULL,
	`hoursImpact` int NOT NULL,
	`status` enum('Pending','Approved','Rejected') NOT NULL DEFAULT 'Pending',
	`approvedBy` int,
	`approvedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `variationOrders_id` PRIMARY KEY(`id`)
);
