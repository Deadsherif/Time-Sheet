import { getDb } from "../server/db";
import { tasks } from "../drizzle/schema";

/**
 * Seed essential tasks for the system
 */
async function seedTasks() {
  const db = await getDb();
  if (!db) {
    console.error("Database not available");
    return;
  }

  console.log("🌱 Seeding tasks...\n");

  const taskList = [
    {
      taskCode: "SD",
      taskName: "Shop Drawing",
      category: "Project Work",
      taskType: "Billable",
      description: "Creating shop drawings for projects",
    },
    {
      taskCode: "MTG",
      taskName: "Meeting",
      category: "Administrative",
      taskType: "Non-Billable",
      description: "Team meetings and client discussions",
    },
    {
      taskCode: "BRK",
      taskName: "Break",
      category: "Administrative",
      taskType: "Non-Billable",
      description: "Break time during working hours",
    },
    {
      taskCode: "REV",
      taskName: "Review",
      category: "Project Work",
      taskType: "Billable",
      description: "Reviewing drawings and documents",
    },
    {
      taskCode: "COORD",
      taskName: "Coordination",
      category: "Project Work",
      taskType: "Billable",
      description: "Coordination with other disciplines",
    },
    {
      taskCode: "TRAIN",
      taskName: "Training",
      category: "Training",
      taskType: "Non-Billable",
      description: "Professional development and training",
    },
    {
      taskCode: "LEAVE",
      taskName: "Annual Leave",
      category: "Leave",
      taskType: "Leave",
      description: "Annual leave",
    },
  ];

  for (const task of taskList) {
    await db.insert(tasks).values({
      ...task,
      isActive: true,
    }).onDuplicateKeyUpdate({ 
      set: { 
        taskName: task.taskName,
        description: task.description,
      } 
    });
    console.log(`  ✅ ${task.taskCode}: ${task.taskName}`);
  }

  console.log(`\n✨ Seeded ${taskList.length} tasks successfully`);
}

seedTasks()
  .then(() => {
    console.log("\n✅ Script completed successfully");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n❌ Error seeding tasks:", error);
    process.exit(1);
  });
