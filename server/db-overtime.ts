import { getDb } from "./db";
import { timesheetEntries, timesheets, engineers, projects, tasks } from "../drizzle/schema";
import { eq, and, gte, lte, sql } from "drizzle-orm";

/**
 * Get overtime summary for a single engineer
 */
export async function getEngineerOvertimeSummary(
  engineerId: number,
  startDate?: Date,
  endDate?: Date
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  let conditions = [eq(timesheets.engineerId, engineerId)];
  if (startDate) conditions.push(gte(timesheetEntries.entryDate, startDate));
  if (endDate) conditions.push(lte(timesheetEntries.entryDate, endDate));

  const result = await db
    .select({
      totalHours: sql<number>`COALESCE(SUM(${timesheetEntries.hours}), 0)`,
      workingHours: sql<number>`COALESCE(SUM(${timesheetEntries.workingHours}), 0)`,
      overtimeHours: sql<number>`COALESCE(SUM(${timesheetEntries.overtimeHours}), 0)`,
      dailyOvertimeHours: sql<number>`COALESCE(SUM(CASE WHEN ${timesheetEntries.overtimeType} = 'Daily' THEN ${timesheetEntries.overtimeHours} ELSE 0 END), 0)`,
      weekendOvertimeHours: sql<number>`COALESCE(SUM(CASE WHEN ${timesheetEntries.overtimeType} = 'Weekend' THEN ${timesheetEntries.overtimeHours} ELSE 0 END), 0)`,
    })
    .from(timesheetEntries)
    .innerJoin(timesheets, eq(timesheetEntries.timesheetId, timesheets.id))
    .where(and(...conditions));

  return result[0] || {
    totalHours: 0,
    workingHours: 0,
    overtimeHours: 0,
    dailyOvertimeHours: 0,
    weekendOvertimeHours: 0,
  };
}

/**
 * Get overtime summary for all engineers
 */
export async function getAllEngineersOvertimeSummary(
  startDate?: Date,
  endDate?: Date
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  let conditions = [];
  if (startDate) conditions.push(gte(timesheetEntries.entryDate, startDate));
  if (endDate) conditions.push(lte(timesheetEntries.entryDate, endDate));

  const query = db
    .select({
      engineerId: engineers.id,
      employeeCode: engineers.employeeCode,
      department: engineers.department,
      position: engineers.position,
      totalHours: sql<number>`COALESCE(SUM(${timesheetEntries.hours}), 0)`,
      workingHours: sql<number>`COALESCE(SUM(${timesheetEntries.workingHours}), 0)`,
      overtimeHours: sql<number>`COALESCE(SUM(${timesheetEntries.overtimeHours}), 0)`,
      dailyOvertimeHours: sql<number>`COALESCE(SUM(CASE WHEN ${timesheetEntries.overtimeType} = 'Daily' THEN ${timesheetEntries.overtimeHours} ELSE 0 END), 0)`,
      weekendOvertimeHours: sql<number>`COALESCE(SUM(CASE WHEN ${timesheetEntries.overtimeType} = 'Weekend' THEN ${timesheetEntries.overtimeHours} ELSE 0 END), 0)`,
    })
    .from(engineers)
    .leftJoin(timesheets, eq(engineers.id, timesheets.engineerId))
    .leftJoin(timesheetEntries, eq(timesheets.id, timesheetEntries.timesheetId))
    .groupBy(engineers.id);

  if (conditions.length > 0) {
    return await query.where(and(...conditions));
  }

  return await query;
}

/**
 * Get project hours breakdown by department
 */
export async function getProjectHoursByDepartment(
  projectId: number,
  startDate?: Date,
  endDate?: Date
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  let conditions = [eq(timesheetEntries.projectId, projectId)];
  if (startDate) conditions.push(gte(timesheetEntries.entryDate, startDate));
  if (endDate) conditions.push(lte(timesheetEntries.entryDate, endDate));

  const result = await db
    .select({
      department: engineers.department,
      engineerCount: sql<number>`COUNT(DISTINCT ${engineers.id})`,
      totalHours: sql<number>`COALESCE(SUM(${timesheetEntries.hours}), 0)`,
      workingHours: sql<number>`COALESCE(SUM(${timesheetEntries.workingHours}), 0)`,
      overtimeHours: sql<number>`COALESCE(SUM(${timesheetEntries.overtimeHours}), 0)`,
      dailyOvertimeHours: sql<number>`COALESCE(SUM(CASE WHEN ${timesheetEntries.overtimeType} = 'Daily' THEN ${timesheetEntries.overtimeHours} ELSE 0 END), 0)`,
      weekendOvertimeHours: sql<number>`COALESCE(SUM(CASE WHEN ${timesheetEntries.overtimeType} = 'Weekend' THEN ${timesheetEntries.overtimeHours} ELSE 0 END), 0)`,
    })
    .from(timesheetEntries)
    .innerJoin(timesheets, eq(timesheetEntries.timesheetId, timesheets.id))
    .innerJoin(engineers, eq(timesheets.engineerId, engineers.id))
    .where(and(...conditions))
    .groupBy(engineers.department)
    .orderBy(sql`SUM(${timesheetEntries.hours}) DESC`);

  return result;
}

/**
 * Get project hours breakdown by task
 */
export async function getProjectHoursByTask(
  projectId: number,
  startDate?: Date,
  endDate?: Date
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  let conditions = [eq(timesheetEntries.projectId, projectId)];
  if (startDate) conditions.push(gte(timesheetEntries.entryDate, startDate));
  if (endDate) conditions.push(lte(timesheetEntries.entryDate, endDate));

  const result = await db
    .select({
      taskId: tasks.id,
      taskCode: tasks.taskCode,
      taskName: tasks.taskName,
      category: tasks.category,
      taskType: tasks.taskType,
      engineerCount: sql<number>`COUNT(DISTINCT ${timesheets.engineerId})`,
      totalHours: sql<number>`COALESCE(SUM(${timesheetEntries.hours}), 0)`,
      workingHours: sql<number>`COALESCE(SUM(${timesheetEntries.workingHours}), 0)`,
      overtimeHours: sql<number>`COALESCE(SUM(${timesheetEntries.overtimeHours}), 0)`,
      dailyOvertimeHours: sql<number>`COALESCE(SUM(CASE WHEN ${timesheetEntries.overtimeType} = 'Daily' THEN ${timesheetEntries.overtimeHours} ELSE 0 END), 0)`,
      weekendOvertimeHours: sql<number>`COALESCE(SUM(CASE WHEN ${timesheetEntries.overtimeType} = 'Weekend' THEN ${timesheetEntries.overtimeHours} ELSE 0 END), 0)`,
    })
    .from(timesheetEntries)
    .innerJoin(timesheets, eq(timesheetEntries.timesheetId, timesheets.id))
    .innerJoin(tasks, eq(timesheetEntries.taskId, tasks.id))
    .where(and(...conditions))
    .groupBy(tasks.id)
    .orderBy(sql`SUM(${timesheetEntries.hours}) DESC`);

  return result;
}

/**
 * Get total project hours summary
 */
export async function getProjectTotalHours(
  projectId: number,
  startDate?: Date,
  endDate?: Date
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  let conditions = [eq(timesheetEntries.projectId, projectId)];
  if (startDate) conditions.push(gte(timesheetEntries.entryDate, startDate));
  if (endDate) conditions.push(lte(timesheetEntries.entryDate, endDate));

  const result = await db
    .select({
      totalHours: sql<number>`COALESCE(SUM(${timesheetEntries.hours}), 0)`,
      workingHours: sql<number>`COALESCE(SUM(${timesheetEntries.workingHours}), 0)`,
      overtimeHours: sql<number>`COALESCE(SUM(${timesheetEntries.overtimeHours}), 0)`,
      dailyOvertimeHours: sql<number>`COALESCE(SUM(CASE WHEN ${timesheetEntries.overtimeType} = 'Daily' THEN ${timesheetEntries.overtimeHours} ELSE 0 END), 0)`,
      weekendOvertimeHours: sql<number>`COALESCE(SUM(CASE WHEN ${timesheetEntries.overtimeType} = 'Weekend' THEN ${timesheetEntries.overtimeHours} ELSE 0 END), 0)`,
      engineerCount: sql<number>`COUNT(DISTINCT ${timesheets.engineerId})`,
      departmentCount: sql<number>`COUNT(DISTINCT ${engineers.department})`,
    })
    .from(timesheetEntries)
    .innerJoin(timesheets, eq(timesheetEntries.timesheetId, timesheets.id))
    .innerJoin(engineers, eq(timesheets.engineerId, engineers.id))
    .where(and(...conditions));

  return result[0] || {
    totalHours: 0,
    workingHours: 0,
    overtimeHours: 0,
    dailyOvertimeHours: 0,
    weekendOvertimeHours: 0,
    engineerCount: 0,
    departmentCount: 0,
  };
}
