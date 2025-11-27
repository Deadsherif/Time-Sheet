ALTER TABLE `timesheetEntries` ADD `workingHours` int DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `timesheetEntries` ADD `overtimeHours` int DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `timesheetEntries` ADD `overtimeType` enum('None','Daily','Weekend') DEFAULT 'None' NOT NULL;