import { drizzle } from "drizzle-orm/mysql2";
import { eq, and } from "drizzle-orm";
import { 
  projects, 
  projectTaskBudgets,
  tasks,
  timesheetEntries,
  timesheets 
} from "../drizzle/schema.ts";

const db = drizzle(process.env.DATABASE_URL);

console.log("🚀 Generating comprehensive budget test data...\n");

// Get all projects
const allProjects = await db.select().from(projects);
const allTasks = await db.select().from(tasks).where(eq(tasks.category, "Project Work"));

console.log(`📁 Found ${allProjects.length} projects and ${allTasks.length} billable tasks\n`);

// Budget scenarios for different project types
const budgetScenarios = [
  { type: "on-track", budgetMultiplier: 1.0, actualMultiplier: 0.95 }, // 95% utilized
  { type: "at-risk", budgetMultiplier: 1.0, actualMultiplier: 1.08 }, // 108% utilized
  { type: "over-budget", budgetMultiplier: 1.0, actualMultiplier: 1.25 }, // 125% utilized
];

let projectIndex = 0;

for (const project of allProjects) {
  const scenario = budgetScenarios[projectIndex % budgetScenarios.length];
  projectIndex++;

  // Calculate total actual hours from timesheets
  const actualHoursResult = await db
    .select()
    .from(timesheetEntries)
    .where(eq(timesheetEntries.projectId, project.id));
  
  const totalActualHours = actualHoursResult.reduce((sum, entry) => sum + entry.hours, 0);

  if (totalActualHours === 0) {
    console.log(`  ⏭️  Skipping ${project.projectCode} (no timesheet data)`);
    continue;
  }

  // Set project budget based on scenario
  const budgetedHours = Math.ceil(totalActualHours / scenario.actualMultiplier);
  
  await db
    .update(projects)
    .set({ budgetedHours })
    .where(eq(projects.id, project.id));

  console.log(`  ✓ ${project.projectCode}: ${budgetedHours}h budget, ${totalActualHours}h actual (${scenario.type})`);

  // Allocate budget to tasks proportionally
  const taskHours = {};
  for (const entry of actualHoursResult) {
    if (!taskHours[entry.taskId]) {
      taskHours[entry.taskId] = 0;
    }
    taskHours[entry.taskId] += entry.hours;
  }

  // Create task budgets
  for (const [taskIdStr, actualHours] of Object.entries(taskHours)) {
    const taskId = parseInt(taskIdStr);
    const taskBudget = Math.ceil(actualHours / scenario.actualMultiplier);
    
    // Check if budget already exists
    const existing = await db
      .select()
      .from(projectTaskBudgets)
      .where(
        and(
          eq(projectTaskBudgets.projectId, project.id),
          eq(projectTaskBudgets.taskId, taskId)
        )
      );

    if (existing.length === 0) {
      await db.insert(projectTaskBudgets).values({
        projectId: project.id,
        taskId,
        budgetedHours: taskBudget,
        notes: `Auto-generated budget for ${scenario.type} scenario`,
      });
    }
  }
}

console.log("\n✅ Budget test data generation complete!");
console.log("📊 Budget scenarios:");
console.log("  - On-track projects: ~95% budget utilized");
console.log("  - At-risk projects: ~108% budget utilized");
console.log("  - Over-budget projects: ~125% budget utilized");
