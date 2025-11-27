CREATE TABLE `assignmentFeedback` (
	`id` int AUTO_INCREMENT NOT NULL,
	`assignmentId` int NOT NULL,
	`userId` int NOT NULL,
	`feedbackType` enum('approval','rejection','revision_request') NOT NULL,
	`notes` text NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `assignmentFeedback_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `engineerTaskAllocations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`projectId` int NOT NULL,
	`engineerId` int NOT NULL,
	`taskId` int NOT NULL,
	`allocatedHours` int NOT NULL,
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `engineerTaskAllocations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `projectAssignments` ADD `allocatedHours` int;--> statement-breakpoint
ALTER TABLE `projectAssignments` ADD `approvalStatus` enum('pending','approved','rejected') DEFAULT 'pending' NOT NULL;--> statement-breakpoint
ALTER TABLE `projectAssignments` ADD `approvedBy` int;--> statement-breakpoint
ALTER TABLE `projectAssignments` ADD `approvedAt` timestamp;