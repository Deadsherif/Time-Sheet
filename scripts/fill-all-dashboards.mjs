import { drizzle } from "drizzle-orm/mysql2";
import { 
  projects, timesheets, timesheetEntries, engineers, tasks,
  projectAssignments, variationOrders, projectTaskBudgets
} from "../drizzle/schema.ts";
import { sql } from "drizzle-orm";

const db = drizzle(process.env.DATABASE_URL);

console.log("🔍 Checking existing data...");

// Check current data
const counts = await db.execute(sql`
  SELECT 
    (SELECT COUNT(*) FROM projects) as projects,
    (SELECT COUNT(*) FROM timesheets) as timesheets,
    (SELECT COUNT(*) FROM timesheetEntries) as entries,
    (SELECT COUNT(*) FROM engineers) as engineers
`);

console.log("Current data:", counts[0][0]);

// Get all engineers
const allEngineers = await db.select().from(engineers);
console.log(`\n📊 Found ${allEngineers.length} engineers`);

// Get all projects
const allProjects = await db.select().from(projects);
console.log(`📊 Found ${allProjects.length} projects`);

// Get all tasks
const allTasks = await db.select().from(tasks);
console.log(`📊 Found ${allTasks.length} tasks`);

if (allEngineers.length === 0 || allProjects.length === 0 || allTasks.length === 0) {
  console.log("\n❌ Missing base data (engineers, projects, or tasks). Please run seed-db.mjs first.");
  process.exit(1);
}

console.log("\n🚀 Generating comprehensive timesheet data for 2 weeks...\n");

// Get current date and calculate 2 weeks of data
const today = new Date();
const twoWeeksAgo = new Date(today);
twoWeeksAgo.setDate(today.getDate() - 14);

// Helper to get week start (Monday)
function getWeekStart(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(d.setDate(diff));
}

// Helper to format date as YYYY-MM-DD
function formatDate(date) {
  return date.toISOString().split('T')[0];
}

// Generate timesheets for each engineer for the past 2 weeks
let totalEntries = 0;

for (const engineer of allEngineers) {
  console.log(`\n👤 Generating data for ${engineer.employeeCode}...`);
  
  // Create timesheets for 2 weeks
  for (let weekOffset = 0; weekOffset < 2; weekOffset++) {
    const weekStart = getWeekStart(new Date(today.getTime() - (weekOffset * 7 * 24 * 60 * 60 * 1000)));
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);
    
    // Check if timesheet already exists
    const existing = await db.select().from(timesheets)
      .where(sql`${timesheets.engineerId} = ${engineer.id} AND ${timesheets.weekStartDate} = ${weekStart}`);
    
    if (existing.length > 0) {
      console.log(`  ⏭️  Timesheet for week ${formatDate(weekStart)} already exists, skipping...`);
      continue;
    }
    
    // Create timesheet
    const [timesheet] = await db.insert(timesheets).values({
      engineerId: engineer.id,
      weekStartDate: weekStart,
      status: weekOffset === 0 ? "Draft" : "Approved",
      totalHours: 0, // Will update after adding entries
      submittedAt: weekOffset === 0 ? null : new Date(),
    });
    
    const timesheetId = timesheet.insertId;
    
    // Generate entries for each day of the week (Monday-Friday)
    let weekTotalHours = 0;
    
    for (let dayOffset = 0; dayOffset < 5; dayOffset++) {
      const entryDate = new Date(weekStart);
      entryDate.setDate(weekStart.getDate() + dayOffset);
      
      // Randomly assign 1-3 projects per day
      const numProjects = Math.floor(Math.random() * 3) + 1;
      const selectedProjects = [];
      
      for (let i = 0; i < numProjects; i++) {
        const project = allProjects[Math.floor(Math.random() * allProjects.length)];
        if (!selectedProjects.find(p => p.id === project.id)) {
          selectedProjects.push(project);
        }
      }
      
      // Distribute 8 hours across selected projects
      let remainingHours = 8;
      
      for (let i = 0; i < selectedProjects.length; i++) {
        const project = selectedProjects[i];
        const isLast = i === selectedProjects.length - 1;
        const hours = isLast ? remainingHours : Math.floor(Math.random() * (remainingHours - (selectedProjects.length - i - 1))) + 1;
        
        // Pick a random task
        const task = allTasks[Math.floor(Math.random() * allTasks.length)];
        
        // For shop drawing tasks, add sheet reference
        let sheetReference = null;
        if (task.taskName.includes("Shop Drawing") || task.taskName.includes("Production")) {
          const sheetTypes = ["SD-A", "SD-S", "SD-M", "SD-E", "SD-C"];
          const sheetType = sheetTypes[Math.floor(Math.random() * sheetTypes.length)];
          const sheetNum = Math.floor(Math.random() * 100) + 1;
          sheetReference = `${sheetType}-${String(sheetNum).padStart(3, '0')}`;
        }
        
        await db.insert(timesheetEntries).values({
          timesheetId,
          entryDate,
          projectId: project.id,
          taskId: task.id,
          hours,
          description: sheetReference ? `Working on ${sheetReference}` : `${task.taskName} for ${project.projectName}`,
          sheetReference,
        });
        
        weekTotalHours += hours;
        remainingHours -= hours;
        totalEntries++;
      }
    }
    
    // Update timesheet total hours
    await db.update(timesheets)
      .set({ totalHours: weekTotalHours })
      .where(sql`${timesheets.id} = ${timesheetId}`);
    
    console.log(`  ✅ Created timesheet for week ${formatDate(weekStart)} with ${weekTotalHours} hours`);
  }
}

console.log(`\n✨ Generated ${totalEntries} timesheet entries!`);
console.log("\n🎉 All dashboards should now have data!");
process.exit(0);
