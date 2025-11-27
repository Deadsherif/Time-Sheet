import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, boolean, decimal } from "drizzle-orm/mysql-core";
import { relations } from "drizzle-orm";

/**
 * Core user table backing auth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["admin", "executive", "project_manager", "engineer"]).default("engineer").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Engineers table - extends users with engineering-specific data
 */
export const engineers = mysqlTable("engineers", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(), // Link to users table
  employeeCode: varchar("employeeCode", { length: 50 }).notNull().unique(),
  department: mysqlEnum("department", ["Structural", "Mechanical", "Electrical", "Civil", "Architectural", "Project Management", "Document Control"]).notNull(),
  position: mysqlEnum("position", ["Junior", "Senior", "Junior Engineer", "Engineer", "Senior Engineer", "Team Leader", "Senior Architect", "Architect", "Design Engineer", "Technician", "Site Engineer", "Project Manager", "Assistant PM", "Coordinator", "Document Controller", "Senior DC", "DC Coordinator"]).notNull(),
  hourlyRate: int("hourlyRate").notNull().default(85), // Rate in dollars
  sheetProductionsYTD: int("sheetProductionsYTD").notNull().default(0), // Sheets produced year-to-date
  isActive: boolean("isActive").notNull().default(true),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Engineer = typeof engineers.$inferSelect;
export type InsertEngineer = typeof engineers.$inferInsert;

/**
 * Projects table
 */
export const projects = mysqlTable("projects", {
  id: int("id").autoincrement().primaryKey(),
  projectCode: varchar("projectCode", { length: 50 }).notNull().unique(),
  projectName: varchar("projectName", { length: 255 }).notNull(),
  clientName: varchar("clientName", { length: 255 }),
  teamLeaderId: int("teamLeaderId").notNull(), // Engineer ID of team leader
  department: mysqlEnum("department", ["Structural", "Mechanical", "Electrical", "Civil", "Architectural"]).notNull(),
  originalBudget: int("originalBudget").notNull(), // Budget in dollars
  currentBudget: int("currentBudget").notNull(), // Adjusted budget with VOs
  budgetedHours: int("budgetedHours"), // Total budgeted hours for the project
  status: mysqlEnum("status", ["Active", "On Hold", "Completed", "Cancelled"]).notNull().default("Active"),
  startDate: timestamp("startDate"),
  endDate: timestamp("endDate"),
  finalizationDate: timestamp("finalizationDate"), // When project was finalized
  isFinalized: boolean("isFinalized").notNull().default(false),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Project = typeof projects.$inferSelect;
export type InsertProject = typeof projects.$inferInsert;

/**
 * Tasks master list
 */
export const tasks = mysqlTable("tasks", {
  id: int("id").autoincrement().primaryKey(),
  taskName: varchar("taskName", { length: 255 }).notNull(),
  taskCode: varchar("taskCode", { length: 50 }).notNull().unique(),
  category: mysqlEnum("category", [
    "Project Work",
    "Leave",
    "Permission",
    "Training",
    "Mission",
    "Administrative"
  ]).notNull(),
  taskType: mysqlEnum("taskType", ["Billable", "Non-Billable", "Leave", "Administrative"]).notNull(),
  description: text("description"),
  isActive: boolean("isActive").notNull().default(true),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Task = typeof tasks.$inferSelect;
export type InsertTask = typeof tasks.$inferInsert;

/**
 * Timesheets - weekly time entries
 */
export const timesheets = mysqlTable("timesheets", {
  id: int("id").autoincrement().primaryKey(),
  engineerId: int("engineerId").notNull(),
  weekStartDate: timestamp("weekStartDate").notNull(), // Monday of the week
  status: mysqlEnum("status", ["Draft", "Submitted", "Approved", "Rejected"]).notNull().default("Draft"),
  teamLeaderApproval: mysqlEnum("teamLeaderApproval", ["Pending", "Approved", "Rejected"]).default("Pending"),
  teamLeaderApprovedBy: int("teamLeaderApprovedBy"), // Engineer ID
  teamLeaderApprovedAt: timestamp("teamLeaderApprovedAt"),
  teamLeaderComments: text("teamLeaderComments"),
  managementApproval: mysqlEnum("managementApproval", ["Pending", "Approved", "Rejected"]).default("Pending"),
  managementApprovedBy: int("managementApprovedBy"), // User ID
  managementApprovedAt: timestamp("managementApprovedAt"),
  managementComments: text("managementComments"),
  totalHours: int("totalHours").notNull().default(0), // Total hours for the week
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  submittedAt: timestamp("submittedAt"),
});

export type Timesheet = typeof timesheets.$inferSelect;
export type InsertTimesheet = typeof timesheets.$inferInsert;

/**
 * Timesheet entries - daily task records within a timesheet
 */
export const timesheetEntries = mysqlTable("timesheetEntries", {
  id: int("id").autoincrement().primaryKey(),
  timesheetId: int("timesheetId").notNull(),
  entryDate: timestamp("entryDate").notNull(), // Specific date within the week
  projectId: int("projectId"), // NULL for non-project tasks (leave, admin, etc.)
  taskId: int("taskId").notNull(),
  taskDescription: text("taskDescription"), // Additional description
  hours: int("hours").notNull(), // Total hours spent (0-24)
  workingHours: int("workingHours").notNull().default(0), // Regular working hours
  overtimeHours: int("overtimeHours").notNull().default(0), // Overtime hours
  overtimeType: mysqlEnum("overtimeType", ["None", "Daily", "Weekend"]).notNull().default("None"), // Type of overtime
  sheetName: varchar("sheetName", { length: 100 }), // Drawing/document name
  lod: mysqlEnum("lod", ["LOD 200", "LOD 300", "LOD 350", "LOD 400", "LOD 500"]), // Level of Development
  aim: mysqlEnum("aim", ["AIM-Brief", "AIM-Concept", "AIM-Design", "AIM-Build", "AIM-Handover", "AIM-Operation"]), // Asset Information Model
  isPostFinalization: boolean("isPostFinalization").notNull().default(false), // Flag for work after project finalization
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type TimesheetEntry = typeof timesheetEntries.$inferSelect;
export type InsertTimesheetEntry = typeof timesheetEntries.$inferInsert;

/**
 * Variation Orders (VOs)
 */
export const variationOrders = mysqlTable("variationOrders", {
  id: int("id").autoincrement().primaryKey(),
  projectId: int("projectId").notNull(),
  voNumber: varchar("voNumber", { length: 50 }).notNull(),
  description: text("description").notNull(),
  reason: mysqlEnum("reason", [
    "Scope Change",
    "Technical",
    "Regulatory",
    "Client Request",
    "Design Change",
    "Other"
  ]).notNull(),
  budgetImpact: int("budgetImpact").notNull(), // Additional budget in dollars
  hoursImpact: int("hoursImpact").notNull(), // Additional hours
  status: mysqlEnum("status", ["Pending", "Approved", "Rejected"]).notNull().default("Pending"),
  approvedBy: int("approvedBy"), // User ID
  approvedAt: timestamp("approvedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type VariationOrder = typeof variationOrders.$inferSelect;
export type InsertVariationOrder = typeof variationOrders.$inferInsert;

/**
 * Project assignments - which engineers work on which projects
 */
export const projectAssignments = mysqlTable("projectAssignments", {
  id: int("id").autoincrement().primaryKey(),
  projectId: int("projectId").notNull(),
  engineerId: int("engineerId").notNull(),
  role: varchar("role", { length: 100 }), // Role in the project
  allocatedHours: int("allocatedHours"), // Total hours allocated to this engineer for this project
  approvalStatus: mysqlEnum("approvalStatus", ["pending", "approved", "rejected"]).default("pending").notNull(),
  approvedBy: int("approvedBy"), // User ID who approved/rejected
  approvedAt: timestamp("approvedAt"),
  assignedAt: timestamp("assignedAt").defaultNow().notNull(),
  isActive: boolean("isActive").notNull().default(true),
});

export type ProjectAssignment = typeof projectAssignments.$inferSelect;
export type InsertProjectAssignment = typeof projectAssignments.$inferInsert;

/**
 * LOD & AIM Reference data
 */
export const lodAimReference = mysqlTable("lodAimReference", {
  id: int("id").autoincrement().primaryKey(),
  type: mysqlEnum("type", ["LOD", "AIM"]).notNull(),
  code: varchar("code", { length: 50 }).notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  sortOrder: int("sortOrder").notNull().default(0),
});

export type LodAimReference = typeof lodAimReference.$inferSelect;
export type InsertLodAimReference = typeof lodAimReference.$inferInsert;

/**
 * Project Task Budgets - tracks budgeted hours for each task within a project
 * This allows different projects to have different hour budgets for the same task
 */
export const projectTaskBudgets = mysqlTable("projectTaskBudgets", {
  id: int("id").autoincrement().primaryKey(),
  projectId: int("projectId").notNull(),
  taskId: int("taskId").notNull(),
  budgetedHours: int("budgetedHours").notNull(), // Budgeted hours for this task in this project
  notes: text("notes"), // Optional notes about the budget allocation
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ProjectTaskBudget = typeof projectTaskBudgets.$inferSelect;
export type InsertProjectTaskBudget = typeof projectTaskBudgets.$inferInsert;

/**
 * Engineer Task Allocations - tracks allocated hours for each engineer-task-project combination
 * This allows breaking down an engineer's project allocation into specific tasks
 */
export const engineerTaskAllocations = mysqlTable("engineerTaskAllocations", {
  id: int("id").autoincrement().primaryKey(),
  projectId: int("projectId").notNull(),
  engineerId: int("engineerId").notNull(),
  taskId: int("taskId").notNull(),
  allocatedHours: int("allocatedHours").notNull(), // Hours allocated for this engineer on this task
  notes: text("notes"), // Optional notes about the allocation
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type EngineerTaskAllocation = typeof engineerTaskAllocations.$inferSelect;
export type InsertEngineerTaskAllocation = typeof engineerTaskAllocations.$inferInsert;

/**
 * Assignment Feedback - stores feedback/notes for project assignment approvals/rejections
 */
export const assignmentFeedback = mysqlTable("assignmentFeedback", {
  id: int("id").autoincrement().primaryKey(),
  assignmentId: int("assignmentId").notNull(), // References projectAssignments.id
  userId: int("userId").notNull(), // User who provided the feedback
  feedbackType: mysqlEnum("feedbackType", ["approval", "rejection", "revision_request"]).notNull(),
  notes: text("notes").notNull(), // Feedback content
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type AssignmentFeedback = typeof assignmentFeedback.$inferSelect;
export type InsertAssignmentFeedback = typeof assignmentFeedback.$inferInsert;

// Relations
export const engineersRelations = relations(engineers, ({ one, many }) => ({
  user: one(users, {
    fields: [engineers.userId],
    references: [users.id],
  }),
  timesheets: many(timesheets),
  projectAssignments: many(projectAssignments),
}));

export const projectsRelations = relations(projects, ({ one, many }) => ({
  teamLeader: one(engineers, {
    fields: [projects.teamLeaderId],
    references: [engineers.id],
  }),
  timesheetEntries: many(timesheetEntries),
  variationOrders: many(variationOrders),
  projectAssignments: many(projectAssignments),
}));

export const timesheetsRelations = relations(timesheets, ({ one, many }) => ({
  engineer: one(engineers, {
    fields: [timesheets.engineerId],
    references: [engineers.id],
  }),
  entries: many(timesheetEntries),
}));

export const timesheetEntriesRelations = relations(timesheetEntries, ({ one }) => ({
  timesheet: one(timesheets, {
    fields: [timesheetEntries.timesheetId],
    references: [timesheets.id],
  }),
  project: one(projects, {
    fields: [timesheetEntries.projectId],
    references: [projects.id],
  }),
  task: one(tasks, {
    fields: [timesheetEntries.taskId],
    references: [tasks.id],
  }),
}));

export const variationOrdersRelations = relations(variationOrders, ({ one }) => ({
  project: one(projects, {
    fields: [variationOrders.projectId],
    references: [projects.id],
  }),
}));

export const projectAssignmentsRelations = relations(projectAssignments, ({ one }) => ({
  project: one(projects, {
    fields: [projectAssignments.projectId],
    references: [projects.id],
  }),
  engineer: one(engineers, {
    fields: [projectAssignments.engineerId],
    references: [engineers.id],
  }),
}));
