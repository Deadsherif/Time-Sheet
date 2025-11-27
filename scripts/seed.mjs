import { drizzle } from "drizzle-orm/mysql2";
import {
  engineers,
  projects,
  tasks,
  timesheets,
  timesheetEntries,
  projectAssignments,
  lodAimReference,
  variationOrders,
} from "../drizzle/schema.js";

const db = drizzle(process.env.DATABASE_URL);

async function seed() {
  console.log("🌱 Seeding database...");

  try {
    // Seed LOD/AIM Reference Data
    console.log("Adding LOD/AIM reference data...");
    await db.insert(lodAimReference).values([
      // LOD levels
      {
        type: "LOD",
        code: "LOD 200",
        name: "Approximate Geometry",
        description: "Schematic Design - General placeholders for building elements",
        sortOrder: 1,
      },
      {
        type: "LOD",
        code: "LOD 300",
        name: "Precise Geometry",
        description: "Design Development - Specific assemblies with accurate quantities",
        sortOrder: 2,
      },
      {
        type: "LOD",
        code: "LOD 350",
        name: "Precise with Connections",
        description: "Construction Documents - Detailed elements with connections",
        sortOrder: 3,
      },
      {
        type: "LOD",
        code: "LOD 400",
        name: "Fabrication Ready",
        description: "Fabrication & Assembly - Detailed for manufacturing",
        sortOrder: 4,
      },
      {
        type: "LOD",
        code: "LOD 500",
        name: "As-Built Verification",
        description: "As-Built Documentation - Field verified representation",
        sortOrder: 5,
      },
      // AIM stages
      {
        type: "AIM",
        code: "AIM-Brief",
        name: "Strategic Brief",
        description: "Initial project requirements and strategic definition",
        sortOrder: 1,
      },
      {
        type: "AIM",
        code: "AIM-Concept",
        name: "Concept Design",
        description: "Preliminary design concepts and feasibility",
        sortOrder: 2,
      },
      {
        type: "AIM",
        code: "AIM-Design",
        name: "Developed Design",
        description: "Detailed design development and coordination",
        sortOrder: 3,
      },
      {
        type: "AIM",
        code: "AIM-Build",
        name: "Technical Design & Construction",
        description: "Construction information and site activities",
        sortOrder: 4,
      },
      {
        type: "AIM",
        code: "AIM-Handover",
        name: "Handover & Closeout",
        description: "Project handover and closeout documentation",
        sortOrder: 5,
      },
      {
        type: "AIM",
        code: "AIM-Operation",
        name: "In Use & Operation",
        description: "Operational phase and facility management",
        sortOrder: 6,
      },
    ]);

    // Seed Tasks
    console.log("Adding tasks...");
    await db.insert(tasks).values([
      // Project Work Tasks
      {
        taskCode: "PRJ-CALC",
        taskName: "Structural Calculations",
        category: "Project Work",
        taskType: "Billable",
        description: "Structural analysis and calculations",
      },
      {
        taskCode: "PRJ-MECH",
        taskName: "Mechanical Design",
        category: "Project Work",
        taskType: "Billable",
        description: "HVAC and mechanical systems design",
      },
      {
        taskCode: "PRJ-ELEC",
        taskName: "Electrical Design",
        category: "Project Work",
        taskType: "Billable",
        description: "Electrical systems and power distribution design",
      },
      {
        taskCode: "PRJ-DWG",
        taskName: "Drawing Preparation",
        category: "Project Work",
        taskType: "Billable",
        description: "Preparation of technical drawings and documentation",
      },
      {
        taskCode: "PRJ-SITE",
        taskName: "Site Inspection",
        category: "Project Work",
        taskType: "Billable",
        description: "On-site inspection and verification",
      },
      {
        taskCode: "PRJ-MEET",
        taskName: "Client Meeting",
        category: "Project Work",
        taskType: "Billable",
        description: "Client meetings and presentations",
      },
      {
        taskCode: "PRJ-REV",
        taskName: "Design Review",
        category: "Project Work",
        taskType: "Billable",
        description: "Design review and quality check",
      },
      {
        taskCode: "PRJ-DOC",
        taskName: "Technical Documentation",
        category: "Project Work",
        taskType: "Billable",
        description: "Preparation of technical specifications and reports",
      },
      {
        taskCode: "PRJ-QA",
        taskName: "Quality Check",
        category: "Project Work",
        taskType: "Billable",
        description: "Quality assurance and verification",
      },
      {
        taskCode: "PRJ-COORD",
        taskName: "Coordination Meeting",
        category: "Project Work",
        taskType: "Billable",
        description: "Inter-discipline coordination meetings",
      },
      // Leave Tasks
      {
        taskCode: "LEAVE-ANN",
        taskName: "Annual Leave",
        category: "Leave",
        taskType: "Leave",
        description: "Paid annual vacation leave",
      },
      {
        taskCode: "LEAVE-SICK",
        taskName: "Sick Leave",
        category: "Leave",
        taskType: "Leave",
        description: "Medical sick leave",
      },
      {
        taskCode: "LEAVE-EMG",
        taskName: "Emergency Leave",
        category: "Leave",
        taskType: "Leave",
        description: "Emergency or compassionate leave",
      },
      {
        taskCode: "LEAVE-MAT",
        taskName: "Maternity/Paternity Leave",
        category: "Leave",
        taskType: "Leave",
        description: "Parental leave",
      },
      {
        taskCode: "LEAVE-UNP",
        taskName: "Unpaid Leave",
        category: "Leave",
        taskType: "Leave",
        description: "Unpaid time off",
      },
      // Permission Tasks
      {
        taskCode: "PERM-LATE",
        taskName: "Late Arrival Permission",
        category: "Permission",
        taskType: "Non-Billable",
        description: "Permission for late arrival",
      },
      {
        taskCode: "PERM-EARLY",
        taskName: "Early Leave Permission",
        category: "Permission",
        taskType: "Non-Billable",
        description: "Permission to leave early",
      },
      {
        taskCode: "PERM-PERS",
        taskName: "Personal Permission",
        category: "Permission",
        taskType: "Non-Billable",
        description: "Personal time off permission",
      },
      {
        taskCode: "PERM-MED",
        taskName: "Medical Appointment",
        category: "Permission",
        taskType: "Non-Billable",
        description: "Medical appointment during work hours",
      },
      // Training Tasks
      {
        taskCode: "TRN-INT",
        taskName: "Internal Training",
        category: "Training",
        taskType: "Non-Billable",
        description: "Company internal training sessions",
      },
      {
        taskCode: "TRN-EXT",
        taskName: "External Training",
        category: "Training",
        taskType: "Non-Billable",
        description: "External courses and workshops",
      },
      {
        taskCode: "TRN-ONL",
        taskName: "Online Course",
        category: "Training",
        taskType: "Non-Billable",
        description: "Online learning and certification",
      },
      {
        taskCode: "TRN-WORK",
        taskName: "Workshop",
        category: "Training",
        taskType: "Non-Billable",
        description: "Technical workshops and seminars",
      },
      {
        taskCode: "TRN-CONF",
        taskName: "Conference",
        category: "Training",
        taskType: "Non-Billable",
        description: "Industry conferences and events",
      },
      // Mission Tasks
      {
        taskCode: "MSN-SITE",
        taskName: "Client Site Visit",
        category: "Mission",
        taskType: "Billable",
        description: "Travel to client site",
      },
      {
        taskCode: "MSN-PROJ",
        taskName: "Project Site Mission",
        category: "Mission",
        taskType: "Billable",
        description: "Project site visit and inspection",
      },
      {
        taskCode: "MSN-BIZ",
        taskName: "Business Development Trip",
        category: "Mission",
        taskType: "Non-Billable",
        description: "Business development and client acquisition",
      },
      {
        taskCode: "MSN-TECH",
        taskName: "Technical Support",
        category: "Mission",
        taskType: "Billable",
        description: "On-site technical support mission",
      },
      // Administrative Tasks
      {
        taskCode: "ADM-MEET",
        taskName: "Internal Meeting",
        category: "Administrative",
        taskType: "Administrative",
        description: "Internal company meetings",
      },
      {
        taskCode: "ADM-DEPT",
        taskName: "Department Meeting",
        category: "Administrative",
        taskType: "Administrative",
        description: "Department-level meetings",
      },
      {
        taskCode: "ADM-WORK",
        taskName: "Admin Work",
        category: "Administrative",
        taskType: "Administrative",
        description: "General administrative tasks",
      },
      {
        taskCode: "ADM-PROP",
        taskName: "Proposal Preparation",
        category: "Administrative",
        taskType: "Non-Billable",
        description: "Preparation of project proposals",
      },
      {
        taskCode: "ADM-BIZ",
        taskName: "Business Development",
        category: "Administrative",
        taskType: "Non-Billable",
        description: "Business development activities",
      },
    ]);

    console.log("✅ Database seeded successfully!");
  } catch (error) {
    console.error("❌ Error seeding database:", error);
    throw error;
  }
}

seed()
  .then(() => {
    console.log("Seed completed");
    process.exit(0);
  })
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  });
