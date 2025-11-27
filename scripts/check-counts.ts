import { getDb } from "../server/db";
import { engineers, projects, timesheets, timesheetEntries } from "../drizzle/schema";
import { sql } from "drizzle-orm";

async function checkCounts() {
  const db = await getDb();
  if (!db) return;

  const engineersCount = await db.select({ count: sql<number>`COUNT(*)` }).from(engineers);
  const projectsCount = await db.select({ count: sql<number>`COUNT(*)` }).from(projects);
  const timesheetsCount = await db.select({ count: sql<number>`COUNT(*)` }).from(timesheets);
  const entriesCount = await db.select({ count: sql<number>`COUNT(*)` }).from(timesheetEntries);

  console.log("\n📊 Database counts:");
  console.log(`  Engineers: ${engineersCount[0].count}`);
  console.log(`  Projects: ${projectsCount[0].count}`);
  console.log(`  Timesheets: ${timesheetsCount[0].count}`);
  console.log(`  Timesheet Entries: ${entriesCount[0].count}\n`);
}

checkCounts().then(() => process.exit(0)).catch(console.error);
