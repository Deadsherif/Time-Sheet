import { getDb } from "../server/db";
import { engineers, projects, timesheets, timesheetEntries, tasks, users, projectAssignments } from "../drizzle/schema";
import { eq, sql } from "drizzle-orm";

/**
 * Generate comprehensive test data with multiple departments and realistic overtime scenarios
 * 
 * Departments: Structural, Architectural, Mechanical, Electrical, Project Management, Document Control, R&D
 * Overtime scenarios: >9h days (daily overtime), weekend work (Fri/Sat), break entries
 */

// Helper to calculate overtime
function calculateOvertime(date: Date, hours: number, isBreak: boolean = false) {
  const dayOfWeek = date.getDay(); // 0 = Sunday, 6 = Saturday
  const isFriday = dayOfWeek === 5;
  const isSaturday = dayOfWeek === 6;
  const isWeekend = isFriday || isSaturday;

  if (isBreak) {
    return {
      workingHours: 0,
      overtimeHours: 0,
      overtimeType: "None" as const,
    };
  }

  if (isWeekend) {
    // All weekend hours are overtime
    return {
      workingHours: 0,
      overtimeHours: hours,
      overtimeType: "Weekend" as const,
    };
  }

  // Weekday: first 9 hours are regular, rest is daily overtime
  if (hours <= 9) {
    return {
      workingHours: hours,
      overtimeHours: 0,
      overtimeType: "None" as const,
    };
  } else {
    return {
      workingHours: 9,
      overtimeHours: hours - 9,
      overtimeType: "Daily" as const,
    };
  }
}

// Helper to get date for specific day of week
function getDateForDay(weekStart: Date, dayOffset: number): Date {
  const date = new Date(weekStart);
  date.setDate(date.getDate() + dayOffset);
  return date;
}

async function generateOvertimeTestData() {
  const db = await getDb();
  if (!db) {
    console.error("Database not available");
    return;
  }

  console.log("🚀 Starting test data generation with multiple departments and overtime scenarios...\n");

  // Clear existing test data (engineers with codes ENG001-ENG999)
  console.log("🧹 Clearing existing test data (keeping tasks)...");
  
  // Get IDs of test engineers
  const testEngineers = await db.select({ id: engineers.id }).from(engineers).where(sql`employeeCode LIKE 'ENG%'`);
  const testEngineerIds = testEngineers.map(e => e.id);
  
  // Get IDs of test projects
  const testProjects = await db.select({ id: projects.id }).from(projects).where(sql`projectCode LIKE 'PRJ-2024-%'`);
  const testProjectIds = testProjects.map(p => p.id);
  
  // Delete related data first
  if (testEngineerIds.length > 0) {
    await db.delete(timesheets).where(sql`engineerId IN (${sql.join(testEngineerIds.map(id => sql`${id}`), sql`, `)})`);
    await db.delete(projectAssignments).where(sql`engineerId IN (${sql.join(testEngineerIds.map(id => sql`${id}`), sql`, `)})`);
  }
  
  // Delete test engineers and projects
  await db.delete(engineers).where(sql`employeeCode LIKE 'ENG%'`);
  await db.delete(projects).where(sql`projectCode LIKE 'PRJ-2024-%'`);
  
  console.log("✅ Cleared existing test data (tasks preserved)\n");

  // Get owner user
  const ownerUsers = await db.select().from(users).where(eq(users.role, "admin")).limit(1);
  if (ownerUsers.length === 0) {
    console.error("No admin user found. Please log in first.");
    return;
  }
  const ownerUser = ownerUsers[0];

  // Department configurations with work patterns
  const departments = [
    { 
      name: "Structural", 
      positions: ["Senior Engineer", "Engineer", "Junior Engineer"],
      overtimePattern: "moderate", // Some overtime during deadlines
      hourlyRates: [180, 150, 120]
    },
    { 
      name: "Architectural", 
      positions: ["Senior Architect", "Architect", "Design Engineer"],
      overtimePattern: "high", // Frequent overtime for design iterations
      hourlyRates: [200, 170, 140]
    },
    { 
      name: "Mechanical", 
      positions: ["Senior Engineer", "Engineer", "Technician"],
      overtimePattern: "moderate",
      hourlyRates: [175, 145, 115]
    },
    { 
      name: "Electrical", 
      positions: ["Senior Engineer", "Engineer", "Junior Engineer"],
      overtimePattern: "moderate",
      hourlyRates: [175, 145, 115]
    },
    { 
      name: "Civil", 
      positions: ["Senior Engineer", "Engineer", "Site Engineer"],
      overtimePattern: "low", // More consistent hours
      hourlyRates: [170, 140, 110]
    },
    { 
      name: "Project Management", 
      positions: ["Project Manager", "Assistant PM", "Coordinator"],
      overtimePattern: "consistent", // Regular hours, occasional overtime
      hourlyRates: [220, 180, 130]
    },
    { 
      name: "Document Control", 
      positions: ["Document Controller", "Senior DC", "DC Coordinator"],
      overtimePattern: "low",
      hourlyRates: [120, 100, 85]
    },
  ];

  // Create engineers across all departments
  console.log("📋 Creating engineers across 7 departments...");
  const engineersList = [];
  let engineerCounter = 1;

  for (const dept of departments) {
    for (let i = 0; i < dept.positions.length; i++) {
      const position = dept.positions[i];
      const hourlyRate = dept.hourlyRates[i];
      
      // Create 1-2 engineers per position (reduced for faster generation)
      const count = i === 0 ? 2 : 1; // Fewer engineers for speed
      for (let j = 0; j < count; j++) {
        const employeeCode = `ENG${String(engineerCounter).padStart(3, "0")}`;
        
        const [engineer] = await db.insert(engineers).values({
          userId: ownerUser.id,
          employeeCode,
          department: dept.name as any,
          position,
          hourlyRate,
          isActive: true,
        }).$returningId();

        engineersList.push({
          id: engineer.id,
          employeeCode,
          department: dept.name,
          position,
          hourlyRate,
          overtimePattern: dept.overtimePattern,
        });

        engineerCounter++;
      }
    }
  }

  console.log(`✅ Created ${engineersList.length} engineers across ${departments.length} departments\n`);

  // Create projects spanning multiple departments
  console.log("🏗️  Creating multi-department projects...");
  
  const projectsData = [
    {
      code: "PRJ-2024-001",
      name: "Downtown Office Tower",
      departments: ["Structural", "Architectural", "Mechanical", "Electrical"],
      budget: 50000,
    },
    {
      code: "PRJ-2024-002",
      name: "Industrial Warehouse Complex",
      departments: ["Structural", "Civil", "Mechanical"],
      budget: 35000,
    },
    {
      code: "PRJ-2024-003",
      name: "Residential High-Rise",
      departments: ["Structural", "Architectural", "Electrical", "Mechanical"],
      budget: 60000,
    },
    {
      code: "PRJ-2024-004",
      name: "Hospital Expansion",
      departments: ["Structural", "Architectural", "Mechanical", "Electrical", "Civil"],
      budget: 75000,
    },
    {
      code: "PRJ-2024-005",
      name: "Shopping Mall Renovation",
      departments: ["Architectural", "Mechanical", "Electrical"],
      budget: 40000,
    },
  ];

  const projectsList = [];
  for (const proj of projectsData) {
    // Find a team leader from one of the project departments
    const teamLeader = engineersList.find(
      e => proj.departments.includes(e.department) && e.position.includes("Senior")
    );

    const [project] = await db.insert(projects).values({
      projectCode: proj.code,
      projectName: proj.name,
      clientName: `Client for ${proj.name}`,
      teamLeaderId: teamLeader?.id || engineersList[0].id,
      department: proj.departments[0] as any,
      originalBudget: proj.budget * 100, // Budget in dollars
      currentBudget: proj.budget * 100, // Budget in dollars
      budgetedHours: proj.budget,
      status: "Active",
      isFinalized: false,
    }).$returningId();

    projectsList.push({
      id: project.id,
      code: proj.code,
      name: proj.name,
      departments: proj.departments,
    });
  }

  console.log(`✅ Created ${projectsList.length} multi-department projects\n`);

  // Get tasks
  const allTasks = await db.select().from(tasks);
  const shopDrawingTask = allTasks.find(t => t.taskCode === "SD");
  const meetingTask = allTasks.find(t => t.taskCode === "MTG");
  const breakTask = allTasks.find(t => t.taskCode === "BRK");
  const reviewTask = allTasks.find(t => t.taskCode === "REV");
  const coordinationTask = allTasks.find(t => t.taskCode === "COORD");

  if (!shopDrawingTask) {
    console.error("Shop Drawing task (SD) not found");
    return;
  }
  if (!meetingTask) {
    console.error("Meeting task (MTG) not found");
    return;
  }
  if (!breakTask) {
    console.error("Break task (BRK) not found. Available tasks:", allTasks.map(t => ({ code: t.taskCode, name: t.taskName })));
    return;
  }

  // Generate timesheet data for 2 weeks with overtime scenarios (reduced for speed)
  console.log("⏰ Generating 2 weeks of timesheet data with overtime scenarios...");
  
  const today = new Date();
  const weeksToGenerate = 2;
  let totalEntries = 0;
  let overtimeEntries = 0;
  let weekendEntries = 0;
  let breakEntries = 0;

  for (let weekOffset = 0; weekOffset < weeksToGenerate; weekOffset++) {
    const weekStart = new Date(today);
    weekStart.setDate(today.getDate() - (today.getDay() || 7) + 1 - (weekOffset * 7)); // Monday
    weekStart.setHours(0, 0, 0, 0);

    console.log(`  Week ${weekOffset + 1}: ${weekStart.toISOString().split('T')[0]}`);

    for (const engineer of engineersList) {
      // Create timesheet for the week
      const [timesheet] = await db.insert(timesheets).values({
        engineerId: engineer.id,
        weekStartDate: weekStart,
        status: "Approved",
        teamLeaderApproval: "Approved",
        managementApproval: "Approved",
        totalHours: 0, // Will be updated
      }).$returningId();

      let weekTotalHours = 0;

      // Find projects for this engineer's department
      const relevantProjects = projectsList.filter(p => 
        p.departments.includes(engineer.department)
      );

      if (relevantProjects.length === 0) continue;

      // Generate daily entries based on overtime pattern
      const pattern = engineer.overtimePattern;
      
      // Sunday to Thursday (working days)
      for (let day = 0; day < 5; day++) {
        const entryDate = getDateForDay(weekStart, day);
        const selectedProject = relevantProjects[Math.floor(Math.random() * relevantProjects.length)];

        // Determine hours based on pattern and randomness
        let dailyHours = 8; // Base hours
        
        if (pattern === "high") {
          // Architectural: frequent overtime
          dailyHours = day < 3 ? (9 + Math.floor(Math.random() * 3)) : 8; // 9-11h first 3 days
        } else if (pattern === "moderate") {
          // Structural, Mechanical, Electrical: some overtime
          dailyHours = Math.random() > 0.6 ? (9 + Math.floor(Math.random() * 2)) : 8; // Occasionally 9-10h
        } else if (pattern === "consistent") {
          // PM: regular hours with occasional overtime
          dailyHours = Math.random() > 0.8 ? 10 : 8; // Rarely 10h
        } else {
          // Low overtime departments
          dailyHours = Math.random() > 0.9 ? 9 : 8; // Very rarely 9h
        }

        // Add break time (30 min to 1 hour)
        const breakHours = Math.random() > 0.5 ? 1 : 0.5;
        const breakOT = calculateOvertime(entryDate, breakHours, true);
        
        await db.insert(timesheetEntries).values({
          timesheetId: timesheet.id,
          entryDate,
          projectId: null, // Break is not project-specific
          taskId: breakTask.id,
          hours: breakHours,
          workingHours: breakOT.workingHours,
          overtimeHours: breakOT.overtimeHours,
          overtimeType: breakOT.overtimeType,
        });
        
        weekTotalHours += breakHours;
        totalEntries++;
        breakEntries++;

        // Main work entry
        const mainOT = calculateOvertime(entryDate, dailyHours);
        
        await db.insert(timesheetEntries).values({
          timesheetId: timesheet.id,
          entryDate,
          projectId: selectedProject.id,
          taskId: shopDrawingTask.id,
          hours: dailyHours,
          workingHours: mainOT.workingHours,
          overtimeHours: mainOT.overtimeHours,
          overtimeType: mainOT.overtimeType,
          sheetName: `Sheet-${Math.floor(Math.random() * 1000)}`,
        });

        weekTotalHours += dailyHours;
        totalEntries++;
        if (mainOT.overtimeType === "Daily") overtimeEntries++;

        // Add meetings (1-2h, no overtime)
        if (day === 1 || day === 3) { // Monday and Wednesday
          const meetingHours = Math.random() > 0.5 ? 2 : 1;
          const meetingOT = calculateOvertime(entryDate, meetingHours);
          
          await db.insert(timesheetEntries).values({
            timesheetId: timesheet.id,
            entryDate,
            projectId: selectedProject.id,
            taskId: meetingTask.id,
            hours: meetingHours,
            workingHours: meetingOT.workingHours,
            overtimeHours: meetingOT.overtimeHours,
            overtimeType: meetingOT.overtimeType,
          });

          weekTotalHours += meetingHours;
          totalEntries++;
        }
      }

      // Weekend work (Friday and Saturday) - only for high overtime patterns
      if (pattern === "high" && Math.random() > 0.5) {
        // Friday work
        const fridayDate = getDateForDay(weekStart, 4); // Friday
        const fridayHours = 4 + Math.floor(Math.random() * 4); // 4-7 hours
        const fridayOT = calculateOvertime(fridayDate, fridayHours);
        
        const fridayProject = relevantProjects[Math.floor(Math.random() * relevantProjects.length)];
        
        await db.insert(timesheetEntries).values({
          timesheetId: timesheet.id,
          entryDate: fridayDate,
          projectId: fridayProject.id,
          taskId: shopDrawingTask.id,
          hours: fridayHours,
          workingHours: fridayOT.workingHours,
          overtimeHours: fridayOT.overtimeHours,
          overtimeType: fridayOT.overtimeType,
          sheetName: `Sheet-${Math.floor(Math.random() * 1000)}`,
        });

        weekTotalHours += fridayHours;
        totalEntries++;
        weekendEntries++;
      }

      // Occasional Saturday work for urgent deadlines
      if (pattern === "high" && Math.random() > 0.7) {
        const saturdayDate = getDateForDay(weekStart, 5); // Saturday
        const saturdayHours = 3 + Math.floor(Math.random() * 3); // 3-5 hours
        const saturdayOT = calculateOvertime(saturdayDate, saturdayHours);
        
        const saturdayProject = relevantProjects[Math.floor(Math.random() * relevantProjects.length)];
        
        await db.insert(timesheetEntries).values({
          timesheetId: timesheet.id,
          entryDate: saturdayDate,
          projectId: saturdayProject.id,
          taskId: shopDrawingTask.id,
          hours: saturdayHours,
          workingHours: saturdayOT.workingHours,
          overtimeHours: saturdayOT.overtimeHours,
          overtimeType: saturdayOT.overtimeType,
          sheetName: `Sheet-${Math.floor(Math.random() * 1000)}`,
        });

        weekTotalHours += saturdayHours;
        totalEntries++;
        weekendEntries++;
      }

      // Update timesheet total hours
      await db.update(timesheets)
        .set({ totalHours: weekTotalHours })
        .where(eq(timesheets.id, timesheet.id));
    }
  }

  console.log(`✅ Generated ${totalEntries} timesheet entries\n`);
  console.log("📊 Overtime Statistics:");
  console.log(`   - Daily overtime entries (>9h): ${overtimeEntries}`);
  console.log(`   - Weekend work entries: ${weekendEntries}`);
  console.log(`   - Break entries: ${breakEntries}`);
  console.log(`   - Regular entries: ${totalEntries - overtimeEntries - weekendEntries - breakEntries}\n`);

  console.log("✨ Test data generation complete!");
  console.log(`\n📈 Summary:`);
  console.log(`   - ${engineersList.length} engineers across 7 departments`);
  console.log(`   - ${projectsList.length} multi-department projects`);
  console.log(`   - ${weeksToGenerate} weeks of timesheet data`);
  console.log(`   - ${totalEntries} total timesheet entries`);
  console.log(`   - Realistic overtime patterns by department`);
}

// Run the script
generateOvertimeTestData()
  .then(() => {
    console.log("\n✅ Script completed successfully");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n❌ Error generating test data:", error);
    process.exit(1);
  });
