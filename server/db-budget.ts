import { eq, and, sql, gte, lte } from "drizzle-orm";
import { getDb } from "./db";
import { 
  projects, 
  projectTaskBudgets, 
  tasks, 
  timesheetEntries, 
  timesheets,
  engineers 
} from "../drizzle/schema";

/**
 * Budget Tracking Database Helpers
 * Functions for calculating actual vs budgeted hours and variance analysis
 */

/**
 * Get project task budgets for a specific project
 */
export async function getProjectTaskBudgets(projectId: number) {
  const db = await getDb();
  if (!db) return [];

  const result = await db
    .select({
      id: projectTaskBudgets.id,
      projectId: projectTaskBudgets.projectId,
      taskId: projectTaskBudgets.taskId,
      budgetedHours: projectTaskBudgets.budgetedHours,
      notes: projectTaskBudgets.notes,
      taskName: tasks.taskName,
      taskCode: tasks.taskCode,
      taskCategory: tasks.category,
    })
    .from(projectTaskBudgets)
    .leftJoin(tasks, eq(projectTaskBudgets.taskId, tasks.id))
    .where(eq(projectTaskBudgets.projectId, projectId));

  return result;
}

/**
 * Get actual hours spent on a project, broken down by task
 * Includes all engineer hours (including team leaders)
 */
export async function getProjectActualHoursByTask(
  projectId: number,
  startDate?: Date,
  endDate?: Date
) {
  const db = await getDb();
  if (!db) return [];

  // Build where conditions
  const conditions = [eq(timesheetEntries.projectId, projectId)];
  if (startDate && endDate) {
    conditions.push(gte(timesheetEntries.entryDate, startDate));
    conditions.push(lte(timesheetEntries.entryDate, endDate));
  }

  const result = await db
    .select({
      taskId: timesheetEntries.taskId,
      taskName: tasks.taskName,
      taskCode: tasks.taskCode,
      taskCategory: tasks.category,
      totalHours: sql<number>`SUM(${timesheetEntries.hours})`.as("totalHours"),
      entryCount: sql<number>`COUNT(${timesheetEntries.id})`.as("entryCount"),
    })
    .from(timesheetEntries)
    .leftJoin(tasks, eq(timesheetEntries.taskId, tasks.id))
    .leftJoin(timesheets, eq(timesheetEntries.timesheetId, timesheets.id))
    .where(and(...conditions))
    .groupBy(timesheetEntries.taskId, tasks.taskName, tasks.taskCode, tasks.category);
  return result;
}

/**
 * Get total actual hours for a project
 * Includes all timesheet entries for the project
 */
export async function getProjectTotalActualHours(
  projectId: number,
  startDate?: Date,
  endDate?: Date
) {
  const db = await getDb();
  if (!db) return 0;

  // Build where conditions
  const conditions = [eq(timesheetEntries.projectId, projectId)];
  if (startDate && endDate) {
    conditions.push(gte(timesheetEntries.entryDate, startDate));
    conditions.push(lte(timesheetEntries.entryDate, endDate));
  }

  const result = await db
    .select({
      totalHours: sql<number>`SUM(${timesheetEntries.hours})`.as("totalHours"),
    })
    .from(timesheetEntries)
    .where(and(...conditions));
  return result[0]?.totalHours || 0;
}

/**
 * Get project budget summary with variance analysis
 */
export async function getProjectBudgetSummary(
  projectId: number,
  startDate?: Date,
  endDate?: Date
) {
  const db = await getDb();
  if (!db) return null;

  // Get project details
  const project = await db
    .select()
    .from(projects)
    .where(eq(projects.id, projectId))
    .limit(1);

  if (project.length === 0) return null;

  const projectData = project[0];

  // Get budgeted hours (either from project or sum of task budgets)
  const taskBudgets = await getProjectTaskBudgets(projectId);
  const totalTaskBudget = taskBudgets.reduce((sum, tb) => sum + (tb.budgetedHours || 0), 0);
  const budgetedHours = projectData.budgetedHours || totalTaskBudget || 0;

  // Get actual hours
  const actualHours = await getProjectTotalActualHours(projectId, startDate, endDate);

  // Calculate variance
  const variance = actualHours - budgetedHours;
  const variancePercentage = budgetedHours > 0 ? (variance / budgetedHours) * 100 : 0;

  // Determine budget health status
  let status: "on-track" | "at-risk" | "over-budget";
  if (variancePercentage <= 5) {
    status = "on-track";
  } else if (variancePercentage <= 15) {
    status = "at-risk";
  } else {
    status = "over-budget";
  }

  return {
    projectId,
    projectCode: projectData.projectCode,
    projectName: projectData.projectName,
    budgetedHours,
    actualHours,
    variance,
    variancePercentage,
    status,
    remainingHours: Math.max(0, budgetedHours - actualHours),
    utilizationPercentage: budgetedHours > 0 ? (actualHours / budgetedHours) * 100 : 0,
  };
}

/**
 * Get task-level variance analysis for a project
 * Shows which tasks are over/under budget
 */
export async function getProjectTaskVarianceAnalysis(
  projectId: number,
  startDate?: Date,
  endDate?: Date
) {
  const db = await getDb();
  if (!db) return [];

  // Get budgeted hours by task
  const taskBudgets = await getProjectTaskBudgets(projectId);
  
  // Get actual hours by task
  const actualHours = await getProjectActualHoursByTask(projectId, startDate, endDate);

  // Combine and calculate variance
  const taskVariances = taskBudgets.map((budget) => {
    const actual = actualHours.find((a) => a.taskId === budget.taskId);
    const actualHrs = actual?.totalHours || 0;
    const budgetedHrs = budget.budgetedHours || 0;
    const variance = actualHrs - budgetedHrs;
    const variancePercentage = budgetedHrs > 0 ? (variance / budgetedHrs) * 100 : 0;

    return {
      taskId: budget.taskId,
      taskName: budget.taskName,
      taskCode: budget.taskCode,
      taskCategory: budget.taskCategory,
      budgetedHours: budgetedHrs,
      actualHours: actualHrs,
      variance,
      variancePercentage,
      status: 
        variancePercentage <= 5 ? "on-track" :
        variancePercentage <= 15 ? "at-risk" :
        "over-budget",
      entryCount: actual?.entryCount || 0,
    };
  });

  // Sort by variance percentage (descending) to show worst offenders first
  return taskVariances.sort((a, b) => b.variancePercentage - a.variancePercentage);
}

/**
 * Get all projects with budget summary
 * Useful for dashboard overview
 */
export async function getAllProjectsBudgetSummary(startDate?: Date, endDate?: Date) {
  const db = await getDb();
  if (!db) return [];

  const allProjects = await db.select().from(projects);

  const summaries = await Promise.all(
    allProjects.map((project) => getProjectBudgetSummary(project.id, startDate, endDate))
  );

  return summaries.filter((s) => s !== null);
}

/**
 * Create or update project task budget
 */
export async function upsertProjectTaskBudget(
  projectId: number,
  taskId: number,
  budgetedHours: number,
  notes?: string
) {
  const db = await getDb();
  if (!db) return null;

  // Check if budget already exists
  const existing = await db
    .select()
    .from(projectTaskBudgets)
    .where(
      and(
        eq(projectTaskBudgets.projectId, projectId),
        eq(projectTaskBudgets.taskId, taskId)
      )
    )
    .limit(1);

  if (existing.length > 0) {
    // Update existing
    await db
      .update(projectTaskBudgets)
      .set({ budgetedHours, notes, updatedAt: new Date() })
      .where(eq(projectTaskBudgets.id, existing[0].id));
    
    return existing[0].id;
  } else {
    // Insert new
    const result = await db.insert(projectTaskBudgets).values({
      projectId,
      taskId,
      budgetedHours,
      notes,
    });
    
    return result[0].insertId;
  }
}
