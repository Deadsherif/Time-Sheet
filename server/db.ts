import { eq, and, gte, lte, desc, sql, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertUser,
  users,
  engineers,
  projects,
  tasks,
  timesheets,
  timesheetEntries,
  variationOrders,
  projectAssignments,
  lodAimReference,
  type Engineer,
  type Project,
  type Task,
  type Timesheet,
  type TimesheetEntry,
  type VariationOrder,
  type ProjectAssignment,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ===== User Management =====

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    } else {
      // Default new users to engineer role
      values.role = 'engineer';
      // Don't update role on subsequent logins if not specified
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// ===== Engineer Management =====

export async function getAllEngineers() {
  const db = await getDb();
  if (!db) return [];
  
  return await db
    .select({
      engineer: engineers,
      user: users,
    })
    .from(engineers)
    .leftJoin(users, eq(engineers.userId, users.id))
    .where(eq(engineers.isActive, true))
    .orderBy(engineers.department, engineers.position);
}

export async function getEngineerById(id: number) {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db
    .select({
      engineer: engineers,
      user: users,
    })
    .from(engineers)
    .leftJoin(users, eq(engineers.userId, users.id))
    .where(eq(engineers.id, id))
    .limit(1);
  
  return result[0] || null;
}

export async function getEngineerByUserId(userId: number) {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db
    .select()
    .from(engineers)
    .where(eq(engineers.userId, userId))
    .limit(1);
  
  return result[0] || null;
}

export async function createEngineer(data: typeof engineers.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(engineers).values(data);
  return result;
}

export async function updateEngineer(id: number, data: Partial<typeof engineers.$inferInsert>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(engineers).set(data).where(eq(engineers.id, id));
}

export async function deleteEngineer(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(engineers).where(eq(engineers.id, id));
}

// ===== Project Management =====

export async function getAllProjects() {
  const db = await getDb();
  if (!db) return [];
  
  return await db
    .select({
      project: projects,
      teamLeader: engineers,
      teamLeaderUser: users,
    })
    .from(projects)
    .leftJoin(engineers, eq(projects.teamLeaderId, engineers.id))
    .leftJoin(users, eq(engineers.userId, users.id))
    .orderBy(desc(projects.createdAt));
}

export async function getProjectById(id: number) {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db
    .select({
      project: projects,
      teamLeader: engineers,
      teamLeaderUser: users,
    })
    .from(projects)
    .leftJoin(engineers, eq(projects.teamLeaderId, engineers.id))
    .leftJoin(users, eq(engineers.userId, users.id))
    .where(eq(projects.id, id))
    .limit(1);
  
  return result[0] || null;
}

export async function getProjectByCode(code: string) {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db
    .select()
    .from(projects)
    .where(eq(projects.projectCode, code))
    .limit(1);
  
  return result[0] || null;
}

export async function createProject(data: typeof projects.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(projects).values(data);
  return result;
}

export async function updateProject(id: number, data: Partial<typeof projects.$inferInsert>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(projects).set(data).where(eq(projects.id, id));
}

export async function deleteProject(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(projects).where(eq(projects.id, id));
}

// ===== Task Management =====

export async function getAllTasks() {
  const db = await getDb();
  if (!db) return [];
  
  return await db
    .select()
    .from(tasks)
    .where(eq(tasks.isActive, true))
    .orderBy(tasks.category, tasks.taskName);
}

export async function getTasksByCategory(category: string) {
  const db = await getDb();
  if (!db) return [];
  
  return await db
    .select()
    .from(tasks)
    .where(and(eq(tasks.isActive, true), eq(tasks.category, category as any)))
    .orderBy(tasks.taskName);
}

export async function createTask(data: typeof tasks.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(tasks).values(data);
  return result;
}

export async function updateTask(id: number, data: Partial<typeof tasks.$inferInsert>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db
    .update(tasks)
    .set(data)
    .where(eq(tasks.id, id));
  return result;
}

export async function deleteTask(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db
    .delete(tasks)
    .where(eq(tasks.id, id));
  return result;
}

// ===== Timesheet Management =====

export async function getAllTimesheets() {
  const db = await getDb();
  if (!db) return [];
  
  return await db
    .select({
      timesheet: timesheets,
      engineer: engineers,
      user: users,
    })
    .from(timesheets)
    .leftJoin(engineers, eq(timesheets.engineerId, engineers.id))
    .leftJoin(users, eq(engineers.userId, users.id))
    .orderBy(desc(timesheets.weekStartDate));
}

export async function getTimesheetsByEngineer(engineerId: number, limit = 10) {
  const db = await getDb();
  if (!db) return [];
  
  return await db
    .select()
    .from(timesheets)
    .where(eq(timesheets.engineerId, engineerId))
    .orderBy(desc(timesheets.weekStartDate))
    .limit(limit);
}

export async function getTimesheetById(id: number) {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db
    .select()
    .from(timesheets)
    .where(eq(timesheets.id, id))
    .limit(1);
  
  return result[0] || null;
}

export async function getTimesheetWithEntries(id: number) {
  const db = await getDb();
  if (!db) return null;
  
  const timesheet = await getTimesheetById(id);
  if (!timesheet) return null;
  
  const entries = await db
    .select({
      entry: timesheetEntries,
      project: projects,
      task: tasks,
    })
    .from(timesheetEntries)
    .leftJoin(projects, eq(timesheetEntries.projectId, projects.id))
    .leftJoin(tasks, eq(timesheetEntries.taskId, tasks.id))
    .where(eq(timesheetEntries.timesheetId, id))
    .orderBy(timesheetEntries.entryDate);
  
  return {
    timesheet,
    entries,
  };
}

export async function getTimesheetByEngineerAndWeek(engineerId: number, weekStartDate: Date) {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db
    .select()
    .from(timesheets)
    .where(
      and(
        eq(timesheets.engineerId, engineerId),
        eq(timesheets.weekStartDate, weekStartDate)
      )
    )
    .limit(1);
  
  return result[0] || null;
}

export async function createTimesheet(data: typeof timesheets.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(timesheets).values(data);
  return result;
}

export async function updateTimesheet(id: number, data: Partial<typeof timesheets.$inferInsert>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(timesheets).set(data).where(eq(timesheets.id, id));
}

export async function createTimesheetEntry(data: typeof timesheetEntries.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(timesheetEntries).values(data);
  return result;
}

export async function updateTimesheetEntry(id: number, data: Partial<typeof timesheetEntries.$inferInsert>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(timesheetEntries).set(data).where(eq(timesheetEntries.id, id));
}

export async function deleteTimesheetEntry(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(timesheetEntries).where(eq(timesheetEntries.id, id));
}

/**
 * Optimized aggregation for resource allocation dashboard
 * Fetches all timesheet entries with engineer, project, and task data in a single JOIN query
 * Filters by date range for performance
 */
export async function getTimesheetEntriesAggregated(startDate: Date, endDate: Date) {
  const db = await getDb();
  if (!db) return [];
  
  const result = await db
    .select({
      entryId: timesheetEntries.id,
      entryHours: timesheetEntries.hours,
      entryProjectId: timesheetEntries.projectId,
      timesheetId: timesheets.id,
      timesheetEngineerId: timesheets.engineerId,
      timesheetWeekStart: timesheets.weekStartDate,
      engineerId: engineers.id,
      engineerCode: engineers.employeeCode,
      engineerDepartment: engineers.department,
      engineerPosition: engineers.position,
      engineerRate: engineers.hourlyRate,
      engineerActive: engineers.isActive,
      userId: users.id,
      userName: users.name,
      projectId: projects.id,
      projectCode: projects.projectCode,
      projectName: projects.projectName,
      taskId: tasks.id,
      taskType: tasks.taskType,
      taskCategory: tasks.category,
    })
    .from(timesheetEntries)
    .innerJoin(timesheets, eq(timesheetEntries.timesheetId, timesheets.id))
    .innerJoin(engineers, eq(timesheets.engineerId, engineers.id))
    .leftJoin(users, eq(engineers.userId, users.id))
    .leftJoin(projects, eq(timesheetEntries.projectId, projects.id))
    .leftJoin(tasks, eq(timesheetEntries.taskId, tasks.id))
    .where(
      and(
        gte(timesheets.weekStartDate, startDate),
        lte(timesheets.weekStartDate, endDate)
      )
    );
  
  return result;
}

// ===== Timesheet Approval =====

export async function getPendingTimesheetsForTeamLeader(teamLeaderId: number) {
  const db = await getDb();
  if (!db) return [];
  
  // Get all engineers under this team leader
  const teamProjects = await db
    .select({ id: projects.id })
    .from(projects)
    .where(eq(projects.teamLeaderId, teamLeaderId));
  
  const projectIds = teamProjects.map(p => p.id);
  
  if (projectIds.length === 0) return [];
  
  // Get timesheets for engineers working on these projects
  const result = await db
    .select({
      timesheet: timesheets,
      engineer: engineers,
      user: users,
    })
    .from(timesheets)
    .leftJoin(engineers, eq(timesheets.engineerId, engineers.id))
    .leftJoin(users, eq(engineers.userId, users.id))
    .where(
      and(
        eq(timesheets.status, "Submitted"),
        eq(timesheets.teamLeaderApproval, "Pending")
      )
    )
    .orderBy(desc(timesheets.submittedAt));
  
  return result;
}

export async function getPendingTimesheetsForManagement() {
  const db = await getDb();
  if (!db) return [];
  
  const result = await db
    .select({
      timesheet: timesheets,
      engineer: engineers,
      user: users,
    })
    .from(timesheets)
    .leftJoin(engineers, eq(timesheets.engineerId, engineers.id))
    .leftJoin(users, eq(engineers.userId, users.id))
    .where(
      and(
        eq(timesheets.status, "Submitted"),
        eq(timesheets.teamLeaderApproval, "Approved"),
        eq(timesheets.managementApproval, "Pending")
      )
    )
    .orderBy(desc(timesheets.submittedAt));
  
  return result;
}

// ===== Dashboard Queries =====

export async function getProjectStats(projectId?: number) {
  const db = await getDb();
  if (!db) return null;
  
  const whereClause = projectId ? eq(timesheetEntries.projectId, projectId) : undefined;
  
  const result = await db
    .select({
      totalHours: sql<number>`SUM(${timesheetEntries.hours})`,
      totalSheets: sql<number>`COUNT(DISTINCT ${timesheetEntries.sheetName})`,
      engineerCount: sql<number>`COUNT(DISTINCT ${timesheetEntries.timesheetId})`,
    })
    .from(timesheetEntries)
    .where(whereClause);
  
  return result[0] || null;
}

export async function getEngineerPerformance(engineerId: number, startDate?: Date, endDate?: Date) {
  const db = await getDb();
  if (!db) return null;
  
  let whereConditions = [eq(timesheets.engineerId, engineerId)];
  
  if (startDate) {
    whereConditions.push(gte(timesheets.weekStartDate, startDate));
  }
  if (endDate) {
    whereConditions.push(lte(timesheets.weekStartDate, endDate));
  }
  
  const result = await db
    .select({
      totalHours: sql<number>`SUM(${timesheets.totalHours})`,
      approvedTimesheets: sql<number>`COUNT(CASE WHEN ${timesheets.status} = 'Approved' THEN 1 END)`,
    })
    .from(timesheets)
    .where(and(...whereConditions));
  
  return result[0] || null;
}

export async function getDepartmentStats() {
  const db = await getDb();
  if (!db) return [];
  
  const result = await db
    .select({
      department: engineers.department,
      engineerCount: sql<number>`COUNT(DISTINCT ${engineers.id})`,
      activeProjects: sql<number>`COUNT(DISTINCT ${projects.id})`,
    })
    .from(engineers)
    .leftJoin(projects, eq(engineers.department, projects.department))
    .where(and(eq(engineers.isActive, true), eq(projects.status, "Active")))
    .groupBy(engineers.department);
  
  return result;
}

// ===== Variation Orders =====

export async function getVariationOrdersByProject(projectId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return await db
    .select()
    .from(variationOrders)
    .where(eq(variationOrders.projectId, projectId))
    .orderBy(desc(variationOrders.createdAt));
}

export async function createVariationOrder(data: typeof variationOrders.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(variationOrders).values(data);
  return result;
}

// ===== Project Assignments =====

export async function getProjectAssignments(projectId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return await db
    .select({
      assignment: projectAssignments,
      engineer: engineers,
      user: users,
    })
    .from(projectAssignments)
    .leftJoin(engineers, eq(projectAssignments.engineerId, engineers.id))
    .leftJoin(users, eq(engineers.userId, users.id))
    .where(and(eq(projectAssignments.projectId, projectId), eq(projectAssignments.isActive, true)));
}

export async function assignEngineerToProject(projectId: number, engineerId: number, role?: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(projectAssignments).values({
    projectId,
    engineerId,
    role,
  });
  
  return result;
}

// ===== LOD/AIM Reference =====

export async function getLodAimReference() {
  const db = await getDb();
  if (!db) return [];
  
  return await db
    .select()
    .from(lodAimReference)
    .orderBy(lodAimReference.type, lodAimReference.sortOrder);
}
