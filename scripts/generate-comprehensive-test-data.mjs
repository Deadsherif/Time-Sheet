import { drizzle } from "drizzle-orm/mysql2";
import { eq, and } from "drizzle-orm";
import {
  projects,
  engineers,
  tasks,
  timesheets,
  timesheetEntries,
  projectAssignments,
  engineerTaskAllocations,
  variationOrders,
  projectTaskBudgets,
} from "../drizzle/schema.ts";

const db = drizzle(process.env.DATABASE_URL);

// Helper to get random item from array
const random = (arr) => arr[Math.floor(Math.random() * arr.length)];

// Helper to get random number in range
const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

// Shop drawing sheet names
const sheetNames = [
  "SD-A-001 - Foundation Plan",
  "SD-A-002 - Ground Floor Plan",
  "SD-A-003 - First Floor Plan",
  "SD-A-004 - Roof Plan",
  "SD-A-005 - North Elevation",
  "SD-A-006 - South Elevation",
  "SD-A-007 - East Elevation",
  "SD-A-008 - West Elevation",
  "SD-S-001 - Structural Foundation",
  "SD-S-002 - Column Schedule",
  "SD-S-003 - Beam Layout",
  "SD-S-004 - Slab Reinforcement",
  "SD-M-001 - HVAC Layout",
  "SD-M-002 - Plumbing Schematic",
  "SD-M-003 - Fire Protection",
  "SD-E-001 - Power Distribution",
  "SD-E-002 - Lighting Layout",
  "SD-E-003 - Fire Alarm System",
];

async function main() {
  console.log("🚀 Generating comprehensive test data...\n");

  // Get all projects, engineers, and tasks
  const allProjects = await db.select().from(projects);
  const allEngineers = await db.select().from(engineers);
  const allTasks = await db.select().from(tasks);

  if (allProjects.length === 0 || allEngineers.length === 0 || allTasks.length === 0) {
    console.log("❌ Please ensure projects, engineers, and tasks exist first");
    return;
  }

  console.log(`📊 Found ${allProjects.length} projects, ${allEngineers.length} engineers, ${allTasks.length} tasks\n`);

  // Select 5 projects to work with
  const selectedProjects = allProjects.slice(0, 5);
  
  for (const project of selectedProjects) {
    console.log(`\n📁 Processing project: ${project.projectCode}`);

    // 1. Create Project Assignments (3-5 engineers per project)
    const numEngineers = randomInt(3, 5);
    const projectEngineers = [];
    
    for (let i = 0; i < numEngineers; i++) {
      const engineer = allEngineers[i % allEngineers.length];
      const allocatedHours = randomInt(40, 120);
      
      // Check if assignment already exists
      const existing = await db
        .select()
        .from(projectAssignments)
        .where(
          and(
            eq(projectAssignments.projectId, project.id),
            eq(projectAssignments.engineerId, engineer.id)
          )
        );

      if (existing.length === 0) {
        await db.insert(projectAssignments).values({
          projectId: project.id,
          engineerId: engineer.id,
          role: engineer.position,
          allocatedHours,
          status: "Approved",
          approvedBy: 1,
          approvedAt: new Date(),
        });

        projectEngineers.push({ engineer, allocatedHours });
        console.log(`  ✅ Assigned ${engineer.employeeCode} with ${allocatedHours}h`);
      } else {
        projectEngineers.push({ engineer, allocatedHours: existing[0].allocatedHours });
      }
    }

    // 2. Create Task Allocations for each engineer
    for (const { engineer, allocatedHours } of projectEngineers) {
      const numTasks = randomInt(2, 4);
      const hoursPerTask = Math.floor(allocatedHours / numTasks);
      
      for (let i = 0; i < numTasks; i++) {
        const task = allTasks[i % allTasks.length];
        
        const existing = await db
          .select()
          .from(engineerTaskAllocations)
          .where(
            and(
              eq(engineerTaskAllocations.projectId, project.id),
              eq(engineerTaskAllocations.engineerId, engineer.id),
              eq(engineerTaskAllocations.taskId, task.id)
            )
          );

        if (existing.length === 0) {
          await db.insert(engineerTaskAllocations).values({
            projectId: project.id,
            engineerId: engineer.id,
            taskId: task.id,
            allocatedHours: hoursPerTask,
          });
        }
      }
    }

    // 3. Create Timesheets for past 2 weeks
    const today = new Date();
    for (let weekOffset = 0; weekOffset < 2; weekOffset++) {
      const weekStart = new Date(today);
      weekStart.setDate(today.getDate() - (today.getDay() + 7 * weekOffset));
      weekStart.setHours(0, 0, 0, 0);

      for (const { engineer, allocatedHours } of projectEngineers) {
        // Check if timesheet exists
        const existingTimesheet = await db
          .select()
          .from(timesheets)
          .where(
            and(
              eq(timesheets.engineerId, engineer.id),
              eq(timesheets.weekStartDate, weekStart)
            )
          );

        let timesheetId;
        if (existingTimesheet.length === 0) {
          const [result] = await db.insert(timesheets).values({
            engineerId: engineer.id,
            weekStartDate: weekStart,
            status: "Approved",
            submittedAt: new Date(),
            teamLeaderApproval: "Approved",
            teamLeaderApprovedBy: 1,
            teamLeaderApprovedAt: new Date(),
            managementApproval: "Approved",
            managementApprovedBy: 1,
            managementApprovedAt: new Date(),
          });
          timesheetId = result.insertId;
        } else {
          timesheetId = existingTimesheet[0].id;
        }

        // 4. Create Timesheet Entries (5 days, with shop drawing sheets)
        for (let day = 0; day < 5; day++) {
          const entryDate = new Date(weekStart);
          entryDate.setDate(weekStart.getDate() + day);

          // Morning entry - Shop Drawing Production
          const task1 = allTasks.find(t => t.name === "Shop Drawing Production") || allTasks[0];
          const hours1 = randomInt(3, 5);
          const sheetName = random(sheetNames);

          await db.insert(timesheetEntries).values({
            timesheetId,
            projectId: project.id,
            taskId: task1.id,
            entryDate,
            hours: hours1,
            description: `Working on ${sheetName}`,
            sheetName,
            lod: random(["LOD 200", "LOD 300", "LOD 350", "LOD 400"]),
            aim: random(["AIM-Design", "AIM-Build"]),
          });

          // Afternoon entry - Meeting or other task
          const task2 = random(allTasks.filter(t => t.name !== "Shop Drawing Production"));
          const hours2 = randomInt(2, 4);

          await db.insert(timesheetEntries).values({
            timesheetId,
            projectId: project.id,
            taskId: task2.id,
            entryDate,
            hours: hours2,
            description: task2.category === "Non-Billable" 
              ? `${task2.name} - Weekly team sync`
              : `${task2.name} for ${project.projectCode}`,
          });
        }

        console.log(`  📝 Created timesheet for ${engineer.employeeCode} (Week ${weekOffset + 1})`);
      }
    }

    // 5. Create Variation Orders (1-2 per project)
    const numVOs = randomInt(1, 2);
    for (let i = 0; i < numVOs; i++) {
      const existing = await db
        .select()
        .from(variationOrders)
        .where(
          and(
            eq(variationOrders.projectId, project.id),
            eq(variationOrders.voNumber, `VO-${project.projectCode}-${String(i + 1).padStart(3, '0')}`)
          )
        );

      if (existing.length === 0) {
        const budgetImpact = randomInt(-10000, 20000);
        const hoursImpact = randomInt(-20, 40);

        await db.insert(variationOrders).values({
          projectId: project.id,
          voNumber: `VO-${project.projectCode}-${String(i + 1).padStart(3, '0')}`,
          description: i === 0 
            ? "Additional structural reinforcement required per client request"
            : "Scope reduction - Removed basement level from design",
          reason: random(["Scope Change", "Client Request", "Design Change", "Technical"]),
          budgetImpact,
          hoursImpact,
        });

        console.log(`  📄 Created VO-${i + 1} (Budget: $${budgetImpact}, Hours: ${hoursImpact}h)`);
      }
    }

    // 6. Create Task Budgets for project
    const projectBudgetedHours = project.budgetedHours || randomInt(100, 300);
    const tasksForBudget = allTasks.slice(0, 5);
    const hoursPerTask = Math.floor(projectBudgetedHours / tasksForBudget.length);

    for (const task of tasksForBudget) {
      const existing = await db
        .select()
        .from(projectTaskBudgets)
        .where(
          and(
            eq(projectTaskBudgets.projectId, project.id),
            eq(projectTaskBudgets.taskId, task.id)
          )
        );

      if (existing.length === 0) {
        await db.insert(projectTaskBudgets).values({
          projectId: project.id,
          taskId: task.id,
          budgetedHours: hoursPerTask,
        });
      }
    }

    console.log(`  💰 Set task budgets (${hoursPerTask}h per task)`);
  }

  console.log("\n\n✅ Comprehensive test data generation complete!");
  console.log("\n📊 Summary:");
  console.log(`  - Projects processed: ${selectedProjects.length}`);
  console.log(`  - Engineers assigned: ${selectedProjects.length * 4} (avg)`);
  console.log(`  - Timesheets created: ${selectedProjects.length * 4 * 2} (2 weeks)`);
  console.log(`  - Timesheet entries: ${selectedProjects.length * 4 * 2 * 10} (10 per week)`);
  console.log(`  - Variation orders: ${selectedProjects.length * 1.5} (avg)`);
  console.log("\n🎉 You can now test all dashboards with realistic data!");
}

main().catch(console.error);
