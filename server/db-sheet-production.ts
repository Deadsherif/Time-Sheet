import { eq, and, gte, lte, like, sql, desc } from "drizzle-orm";
import { getDb } from "./db";
import { timesheetEntries, timesheets, engineers, users, projects, tasks } from "../drizzle/schema";

export interface SheetProductionFilter {
  projectId?: number;
  engineerId?: number;
  startDate?: Date;
  endDate?: Date;
  sheetName?: string;
}

export interface SheetProductionSummary {
  sheetName: string;
  projectId: number;
  projectName: string;
  projectCode: string;
  totalHours: number;
  entryCount: number;
  engineers: Array<{
    id: number;
    name: string;
    hours: number;
  }>;
  averageHoursPerEntry: number;
  firstEntry: Date;
  lastEntry: Date;
}

/**
 * Get sheet production summary with filtering
 */
export async function getSheetProductionSummary(
  filters: SheetProductionFilter = {}
): Promise<SheetProductionSummary[]> {
  const db = await getDb();
  if (!db) return [];

  // Build the WHERE conditions
  const conditions = [];
  
  if (filters.projectId) {
    conditions.push(eq(timesheetEntries.projectId, filters.projectId));
  }
  
  if (filters.engineerId) {
    conditions.push(
      eq(
        timesheets.engineerId,
        filters.engineerId
      )
    );
  }
  
  if (filters.startDate) {
    conditions.push(gte(timesheets.weekStartDate, filters.startDate));
  }
  
  if (filters.endDate) {
    conditions.push(lte(timesheets.weekStartDate, filters.endDate));
  }
  
  if (filters.sheetName) {
    conditions.push(like(timesheetEntries.sheetName, `%${filters.sheetName}%`));
  }

  // Only include entries with sheet names (shop drawing production)
  conditions.push(sql`${timesheetEntries.sheetName} IS NOT NULL`);
  conditions.push(sql`${timesheetEntries.sheetName} != ''`);

  // Get all matching entries
  const entries = await db
    .select({
      entry: timesheetEntries,
      timesheet: timesheets,
      engineer: engineers,
      user: users,
      project: projects,
      task: tasks,
    })
    .from(timesheetEntries)
    .leftJoin(timesheets, eq(timesheetEntries.timesheetId, timesheets.id))
    .leftJoin(engineers, eq(timesheets.engineerId, engineers.id))
    .leftJoin(users, eq(engineers.userId, users.id))
    .leftJoin(projects, eq(timesheetEntries.projectId, projects.id))
    .leftJoin(tasks, eq(timesheetEntries.taskId, tasks.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(timesheetEntries.entryDate));

  // Group by sheet name and project
  const sheetMap = new Map<string, SheetProductionSummary>();

  for (const row of entries) {
    if (!row.entry.sheetName || !row.project) continue;

    const key = `${row.entry.projectId}-${row.entry.sheetName}`;
    
    if (!sheetMap.has(key)) {
      sheetMap.set(key, {
        sheetName: row.entry.sheetName,
        projectId: row.entry.projectId!,
        projectName: row.project.projectName,
        projectCode: row.project.projectCode,
        totalHours: 0,
        entryCount: 0,
        engineers: [],
        averageHoursPerEntry: 0,
        firstEntry: row.entry.entryDate,
        lastEntry: row.entry.entryDate,
      });
    }

    const summary = sheetMap.get(key)!;
    summary.totalHours += row.entry.hours;
    summary.entryCount += 1;

    // Update date range
    if (row.entry.entryDate < summary.firstEntry) {
      summary.firstEntry = row.entry.entryDate;
    }
    if (row.entry.entryDate > summary.lastEntry) {
      summary.lastEntry = row.entry.entryDate;
    }

    // Track engineer contributions
    if (row.user) {
      const existingEngineer = summary.engineers.find(e => e.id === row.engineer!.id);
      if (existingEngineer) {
        existingEngineer.hours += row.entry.hours;
      } else {
        summary.engineers.push({
          id: row.engineer!.id,
          name: row.user.name || "Unknown",
          hours: row.entry.hours,
        });
      }
    }
  }

  // Calculate averages
  const results = Array.from(sheetMap.values()).map(summary => ({
    ...summary,
    averageHoursPerEntry: summary.entryCount > 0 
      ? summary.totalHours / summary.entryCount 
      : 0,
  }));

  // Sort by total hours descending
  return results.sort((a, b) => b.totalHours - a.totalHours);
}

/**
 * Get sheet production statistics
 */
export async function getSheetProductionStats(filters: SheetProductionFilter = {}) {
  const db = await getDb();
  if (!db) return null;

  const sheets = await getSheetProductionSummary(filters);

  if (sheets.length === 0) {
    return {
      totalSheets: 0,
      totalHours: 0,
      averageHoursPerSheet: 0,
      totalEngineers: 0,
      mostProductiveEngineer: null,
      leastProductiveEngineer: null,
    };
  }

  const totalSheets = sheets.length;
  const totalHours = sheets.reduce((sum, s) => sum + s.totalHours, 0);
  const averageHoursPerSheet = totalHours / totalSheets;

  // Get engineer productivity
  const engineerHours = new Map<number, { name: string; hours: number }>();
  
  for (const sheet of sheets) {
    for (const eng of sheet.engineers) {
      if (engineerHours.has(eng.id)) {
        engineerHours.get(eng.id)!.hours += eng.hours;
      } else {
        engineerHours.set(eng.id, { name: eng.name, hours: eng.hours });
      }
    }
  }

  const engineerArray = Array.from(engineerHours.values());
  engineerArray.sort((a, b) => b.hours - a.hours);

  return {
    totalSheets,
    totalHours,
    averageHoursPerSheet,
    totalEngineers: engineerArray.length,
    mostProductiveEngineer: engineerArray[0] || null,
    leastProductiveEngineer: engineerArray[engineerArray.length - 1] || null,
  };
}

/**
 * Get sheet production trends over time
 */
export async function getSheetProductionTrends(
  filters: SheetProductionFilter = {},
  groupBy: "day" | "week" | "month" = "week"
) {
  const db = await getDb();
  if (!db) return [];

  const conditions = [];
  
  if (filters.projectId) {
    conditions.push(eq(timesheetEntries.projectId, filters.projectId));
  }
  
  if (filters.engineerId) {
    conditions.push(eq(timesheets.engineerId, filters.engineerId));
  }
  
  if (filters.startDate) {
    conditions.push(gte(timesheets.weekStartDate, filters.startDate));
  }
  
  if (filters.endDate) {
    conditions.push(lte(timesheets.weekStartDate, filters.endDate));
  }

  conditions.push(sql`${timesheetEntries.sheetName} IS NOT NULL`);
  conditions.push(sql`${timesheetEntries.sheetName} != ''`);

  const entries = await db
    .select({
      date: timesheetEntries.entryDate,
      hours: timesheetEntries.hours,
      sheetName: timesheetEntries.sheetName,
    })
    .from(timesheetEntries)
    .leftJoin(timesheets, eq(timesheetEntries.timesheetId, timesheets.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(timesheetEntries.entryDate);

  // Group by time period
  const trendMap = new Map<string, { period: string; sheets: Set<string>; hours: number }>();

  for (const entry of entries) {
    let periodKey: string;
    const date = new Date(entry.date);

    if (groupBy === "day") {
      periodKey = date.toISOString().split("T")[0];
    } else if (groupBy === "week") {
      const weekStart = new Date(date);
      weekStart.setDate(date.getDate() - date.getDay());
      periodKey = weekStart.toISOString().split("T")[0];
    } else {
      periodKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    }

    if (!trendMap.has(periodKey)) {
      trendMap.set(periodKey, {
        period: periodKey,
        sheets: new Set(),
        hours: 0,
      });
    }

    const trend = trendMap.get(periodKey)!;
    trend.hours += entry.hours;
    if (entry.sheetName) {
      trend.sheets.add(entry.sheetName);
    }
  }

  return Array.from(trendMap.values()).map(t => ({
    period: t.period,
    sheetCount: t.sheets.size,
    totalHours: t.hours,
    averageHoursPerSheet: t.sheets.size > 0 ? t.hours / t.sheets.size : 0,
  }));
}
