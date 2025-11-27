import { drizzle } from "drizzle-orm/mysql2";
import { eq, and } from "drizzle-orm";
import mysql from "mysql2/promise";
import { users, engineers, projects, projectAssignments, tasks, timesheets, timesheetEntries } from "../drizzle/schema.ts";

const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.error("DATABASE_URL environment variable is required");
  process.exit(1);
}

const connection = await mysql.createConnection(DATABASE_URL);
const db = drizzle(connection);

console.log("🚀 Starting comprehensive test data generation...\n");

// Helper functions
const random = (arr) => arr[Math.floor(Math.random() * arr.length)];
const randomDate = (daysAgo) => {
  const date = new Date();
  date.setDate(date.getDate() - Math.floor(Math.random() * daysAgo));
  return date;
};
const getMonday = (date) => {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(d.setDate(diff));
};

// Realistic shop drawing sheet names by discipline
const sheetNamesByDiscipline = {
  "Structural": [
    "S-101-Foundation Plan",
    "S-102-Ground Floor Framing",
    "S-103-Typical Floor Framing",
    "S-104-Roof Framing Plan",
    "S-201-Column Schedule",
    "S-202-Beam Schedule",
    "S-203-Foundation Details",
    "S-301-Stair Details",
    "S-302-Connection Details",
  ],
  "Mechanical": [
    "M-101-HVAC Layout Ground Floor",
    "M-102-HVAC Layout Typical Floor",
    "M-103-HVAC Roof Equipment",
    "M-201-Plumbing Riser Diagram",
    "M-202-Fire Protection Layout",
    "M-203-Domestic Water Layout",
    "M-301-Equipment Schedule",
    "M-302-Ductwork Details",
  ],
  "Electrical": [
    "E-101-Power Distribution Ground",
    "E-102-Lighting Layout Ground",
    "E-103-Fire Alarm Layout",
    "E-104-Data Network Layout",
    "E-201-Single Line Diagram",
    "E-202-Panel Schedule",
    "E-203-Lighting Control Details",
    "E-301-Cable Tray Layout",
  ],
  "Civil": [
    "C-101-Site Grading Plan",
    "C-102-Utility Layout",
    "C-103-Drainage Plan",
    "C-104-Paving Plan",
    "C-201-Road Profile",
    "C-202-Retaining Wall Details",
    "C-301-Storm Water Details",
  ],
  "Architectural": [
    "A-101-Floor Plans Ground",
    "A-102-Floor Plans Typical",
    "A-103-Roof Plan",
    "A-201-Elevations North",
    "A-202-Elevations South",
    "A-203-Elevations East West",
    "A-301-Building Sections",
    "A-401-Wall Sections",
    "A-501-Interior Elevations",
    "A-601-Door Schedule",
    "A-602-Window Schedule",
  ],
};

// Meeting types
const meetingTypes = [
  "Project Coordination Meeting",
  "Client Review Meeting",
  "Design Review Meeting",
  "Team Standup",
  "Consultant Coordination",
  "Site Visit Meeting",
  "RFI Discussion",
  "Submittal Review",
];

// LOD and AIM values
const lodValues = ["LOD 200", "LOD 300", "LOD 350", "LOD 400", "LOD 500"];
const aimValues = ["AIM-Brief", "AIM-Concept", "AIM-Design", "AIM-Build", "AIM-Handover"];

try {
  // 1. Create additional engineers with diverse profiles
  console.log("📝 Creating additional engineers...");
  
  const engineerProfiles = [
    { name: "Ahmed Hassan", email: "ahmed.hassan@company.com", role: "engineer", department: "Structural", position: "Senior", rate: 120 },
    { name: "Sarah Johnson", email: "sarah.johnson@company.com", role: "engineer", department: "Architectural", position: "Junior", rate: 85 },
    { name: "Mohamed Ali", email: "mohamed.ali@company.com", role: "engineer", department: "Mechanical", position: "Senior", rate: 115 },
    { name: "Lisa Chen", email: "lisa.chen@company.com", role: "engineer", department: "Structural", position: "Team Leader", rate: 150 },
    { name: "Omar Khalil", email: "omar.khalil@company.com", role: "engineer", department: "Civil", position: "Junior", rate: 80 },
    { name: "Emma Wilson", email: "emma.wilson@company.com", role: "project_manager", department: "Structural", position: "Team Leader", rate: 160 },
    { name: "Youssef Ibrahim", email: "youssef.ibrahim@company.com", role: "engineer", department: "Architectural", position: "Senior", rate: 110 },
    { name: "Maria Garcia", email: "maria.garcia@company.com", role: "engineer", department: "Electrical", position: "Team Leader", rate: 145 },
  ];

  const createdEngineers = [];
  for (const profile of engineerProfiles) {
    try {
      const userResult = await db.insert(users).values({
        openId: `test-${profile.email}`,
        name: profile.name,
        email: profile.email,
        loginMethod: "test",
        role: profile.role,
        lastSignedIn: new Date(),
      });
      const userId = userResult[0].insertId;

      const engineerResult = await db.insert(engineers).values({
        userId: userId,
        employeeCode: `ENG${String(userId).padStart(3, '0')}`,
        department: profile.department,
        position: profile.position,
        hourlyRate: profile.rate,
        isActive: true,
      });

      createdEngineers.push({ 
        id: userId, 
        engineerId: engineerResult[0].insertId, 
        ...profile 
      });
      console.log(`  ✓ Created ${profile.name} (${profile.department}, ${profile.position})`);
    } catch (error) {
      if (error.cause?.code === 'ER_DUP_ENTRY') {
        const existingUsers = await db.select().from(users).where(eq(users.openId, `test-${profile.email}`));
        if (existingUsers.length > 0) {
          const userId = existingUsers[0].id;
          const existingEngineers = await db.select().from(engineers).where(eq(engineers.userId, userId));
          if (existingEngineers.length > 0) {
            createdEngineers.push({ 
              id: userId, 
              engineerId: existingEngineers[0].id, 
              ...profile 
            });
            console.log(`  ✓ Using existing ${profile.name}`);
          }
        }
      } else {
        throw error;
      }
    }
  }

  // Get existing projects and tasks
  const existingProjects = await db.select().from(projects);
  const existingTasks = await db.select().from(tasks);
  
  console.log(`\n📁 Found ${existingProjects.length} projects and ${existingTasks.length} tasks`);

  // Categorize tasks
  const tasksByCategory = {
    projectWork: existingTasks.filter(t => t.taskType === "Billable"),
    leave: existingTasks.filter(t => t.category === "Leave"),
    training: existingTasks.filter(t => t.category === "Training"),
    permission: existingTasks.filter(t => t.category === "Permission"),
    administrative: existingTasks.filter(t => t.category === "Administrative"),
    meeting: existingTasks.filter(t => t.taskName.toLowerCase().includes("meeting")),
  };

  // 2. Create project assignments
  console.log("\n🔗 Creating project assignments...");
  
  for (const engineer of createdEngineers) {
    const numProjects = 2 + Math.floor(Math.random() * 3);
    const assignedProjects = [];
    
    for (let i = 0; i < numProjects && i < existingProjects.length; i++) {
      const project = existingProjects[Math.floor(Math.random() * existingProjects.length)];
      if (!assignedProjects.includes(project.id)) {
        try {
          await db.insert(projectAssignments).values({
            projectId: project.id,
            engineerId: engineer.engineerId,
            assignedAt: randomDate(60),
          });
          assignedProjects.push(project.id);
        } catch (error) {
          // Skip if already assigned
        }
      }
    }
    console.log(`  ✓ ${engineer.name}: ${assignedProjects.length} projects`);
  }

  // 3. Generate timesheets for the past 2 weeks
  console.log("\n⏰ Generating detailed timesheet entries for past 2 weeks...");
  
  let totalEntries = 0;
  let totalTimesheets = 0;

  for (const engineer of createdEngineers) {
    // Get engineer's assigned projects
    const assignments = await db.select().from(projectAssignments).where(eq(projectAssignments.engineerId, engineer.engineerId));
    const engineerProjects = assignments.map(a => existingProjects.find(p => p.id === a.projectId)).filter(Boolean);

    // Generate for past 2 weeks
    for (let weekOffset = 0; weekOffset < 2; weekOffset++) {
      const weekStart = getMonday(new Date());
      weekStart.setDate(weekStart.getDate() - (weekOffset * 7));

      // Check if timesheet already exists
      const existing = await db.select().from(timesheets).where(
        and(
          eq(timesheets.engineerId, engineer.engineerId),
          eq(timesheets.weekStartDate, weekStart)
        )
      );

      if (existing.length > 0) {
        console.log(`  ⚠️  Timesheet exists for ${engineer.name} week ${weekOffset + 1}`);
        continue;
      }

      // Create timesheet
      const timesheetResult = await db.insert(timesheets).values({
        engineerId: engineer.engineerId,
        weekStartDate: weekStart,
        status: weekOffset === 0 ? "Submitted" : "Approved",
        teamLeaderApproval: weekOffset === 0 ? "Pending" : "Approved",
        managementApproval: weekOffset === 0 ? "Pending" : "Approved",
        totalHours: 0,
        submittedAt: new Date(),
      });

      const timesheetId = timesheetResult[0].insertId;
      totalTimesheets++;
      let weekTotalHours = 0;
      const entries = [];

      // Generate entries for Mon-Fri
      for (let dayOffset = 0; dayOffset < 5; dayOffset++) {
        const entryDate = new Date(weekStart);
        entryDate.setDate(entryDate.getDate() + dayOffset);
        const dayName = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"][dayOffset];

        // Special cases for specific days/engineers
        if (dayOffset === 2 && engineer.name === "Mohamed Ali" && weekOffset === 1) {
          // Sick leave on Wednesday last week
          const sickLeaveTask = tasksByCategory.leave.find(t => t.taskName.toLowerCase().includes("sick"));
          if (sickLeaveTask) {
            entries.push({
              timesheetId,
              entryDate,
              projectId: null,
              taskId: sickLeaveTask.id,
              taskDescription: "Sick leave - Medical certificate provided",
              hours: 8,
              sheetName: null,
              lod: null,
              aim: null,
              isPostFinalization: false,
              notes: "Doctor's appointment and recovery",
            });
            weekTotalHours += 8;
            continue;
          }
        }

        if (dayOffset === 4 && weekOffset === 1) {
          // Official holiday on Friday last week
          const holidayTask = tasksByCategory.leave.find(t => 
            t.taskName.toLowerCase().includes("public") || 
            t.taskName.toLowerCase().includes("holiday")
          );
          if (holidayTask) {
            entries.push({
              timesheetId,
              entryDate,
              projectId: null,
              taskId: holidayTask.id,
              taskDescription: "National Holiday",
              hours: 8,
              sheetName: null,
              lod: null,
              aim: null,
              isPostFinalization: false,
              notes: "Public holiday - Office closed",
            });
            weekTotalHours += 8;
            continue;
          }
        }

        // Regular work day
        let dailyHours = 0;

        // Morning: Shop drawing production (4-6 hours)
        if (engineerProjects.length > 0 && tasksByCategory.projectWork.length > 0) {
          const project = random(engineerProjects);
          const task = random(tasksByCategory.projectWork);
          const sheetNames = sheetNamesByDiscipline[engineer.department] || sheetNamesByDiscipline["Structural"];
          const sheetName = random(sheetNames);
          const hours = 4 + Math.floor(Math.random() * 3); // 4-6 hours

          entries.push({
            timesheetId,
            entryDate,
            projectId: project.id,
            taskId: task.id,
            taskDescription: `Shop drawing production - ${sheetName}`,
            hours,
            sheetName,
            lod: random(lodValues),
            aim: random(aimValues),
            isPostFinalization: Math.random() > 0.85, // 15% post-finalization
            notes: `Detailed ${engineer.department.toLowerCase()} design work`,
          });
          dailyHours += hours;
          weekTotalHours += hours;
        }

        // Meetings (1-2 hours, not every day)
        if (Math.random() > 0.4 && dailyHours < 8) {
          const meetingTask = tasksByCategory.meeting.length > 0 
            ? random(tasksByCategory.meeting)
            : tasksByCategory.administrative.length > 0 
              ? random(tasksByCategory.administrative)
              : null;

          if (meetingTask && engineerProjects.length > 0) {
            const hours = Math.min(2, 8 - dailyHours);
            entries.push({
              timesheetId,
              entryDate,
              projectId: random(engineerProjects).id,
              taskId: meetingTask.id,
              taskDescription: random(meetingTypes),
              hours,
              sheetName: null,
              lod: null,
              aim: null,
              isPostFinalization: false,
              notes: "Meeting minutes documented",
            });
            dailyHours += hours;
            weekTotalHours += hours;
          }
        }

        // Training (Tuesday, occasionally)
        if (dayOffset === 1 && Math.random() > 0.5 && tasksByCategory.training.length > 0 && dailyHours < 8) {
          const trainingTask = random(tasksByCategory.training);
          const hours = Math.min(2, 8 - dailyHours);
          entries.push({
            timesheetId,
            entryDate,
            projectId: null,
            taskId: trainingTask.id,
            taskDescription: "BIM Software Training - Revit/Navisworks",
            hours,
            sheetName: null,
            lod: null,
            aim: null,
            isPostFinalization: false,
            notes: "Online training session completed",
          });
          dailyHours += hours;
          weekTotalHours += hours;
        }

        // Permission hours (occasional)
        if (Math.random() > 0.85 && tasksByCategory.permission.length > 0 && dailyHours < 8) {
          const permissionTask = random(tasksByCategory.permission);
          const hours = Math.min(2, 8 - dailyHours);
          entries.push({
            timesheetId,
            entryDate,
            projectId: null,
            taskId: permissionTask.id,
            taskDescription: "Personal appointment",
            hours,
            sheetName: null,
            lod: null,
            aim: null,
            isPostFinalization: false,
            notes: "Permission approved by manager",
          });
          dailyHours += hours;
          weekTotalHours += hours;
        }

        // Fill remaining hours with more project work
        if (dailyHours < 8 && engineerProjects.length > 0 && tasksByCategory.projectWork.length > 0) {
          const project = random(engineerProjects);
          const task = random(tasksByCategory.projectWork);
          const sheetNames = sheetNamesByDiscipline[engineer.department] || sheetNamesByDiscipline["Structural"];
          const sheetName = random(sheetNames);
          const hours = 8 - dailyHours;

          entries.push({
            timesheetId,
            entryDate,
            projectId: project.id,
            taskId: task.id,
            taskDescription: `Design coordination - ${sheetName}`,
            hours,
            sheetName,
            lod: random(lodValues),
            aim: random(aimValues),
            isPostFinalization: false,
            notes: "Coordination and revisions",
          });
          weekTotalHours += hours;
        }
      }

      // Insert all entries
      if (entries.length > 0) {
        await db.insert(timesheetEntries).values(entries);
        totalEntries += entries.length;

        // Update timesheet total hours
        await db.update(timesheets)
          .set({ totalHours: weekTotalHours })
          .where(eq(timesheets.id, timesheetId));

        console.log(`  ✓ ${engineer.name} Week ${weekOffset + 1}: ${entries.length} entries, ${weekTotalHours}h`);
      }
    }
  }

  console.log(`\n✅ Test data generation complete!`);
  console.log(`\n📊 Summary:`);
  console.log(`  - Engineers: ${createdEngineers.length}`);
  console.log(`  - Timesheets: ${totalTimesheets} new`);
  console.log(`  - Entries: ${totalEntries}`);
  console.log(`  - Weeks: 2`);
  console.log(`\n🎉 All dashboards now have realistic test data!`);
  console.log(`\n💡 Includes:`);
  console.log(`  ✓ Shop drawing production with realistic sheet names`);
  console.log(`  ✓ Project coordination meetings`);
  console.log(`  ✓ Sick leave (Mohamed Ali, Wed)`);
  console.log(`  ✓ Official holiday (Friday last week)`);
  console.log(`  ✓ Training sessions`);
  console.log(`  ✓ Permission hours`);
  console.log(`  ✓ LOD and AIM tracking`);
  console.log(`  ✓ Post-finalization flags`);

} catch (error) {
  console.error("\n❌ Error generating test data:", error);
  process.exit(1);
} finally {
  await connection.end();
}
