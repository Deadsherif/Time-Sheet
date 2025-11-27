import { appRouter } from "../server/routers.ts";
import { getUserByOpenId } from "../server/db.ts";

console.log("🔍 Testing Resource Allocation Query...\n");

try {
  // Get the admin user
  const user = await getUserByOpenId(process.env.OWNER_OPEN_ID);
  
  if (!user) {
    console.error("❌ Admin user not found!");
    process.exit(1);
  }
  
  console.log(`✅ Found user: ${user.name} (${user.role})\n`);
  
  // Create a mock context
  const ctx = {
    user,
    req: { protocol: "https", headers: {} },
    res: { clearCookie: () => {} },
  };
  
  // Create caller
  const caller = appRouter.createCaller(ctx);
  
  console.log("📊 Calling resourceAllocation query...\n");
  
  const startTime = Date.now();
  const result = await caller.dashboard.resourceAllocation({});
  const endTime = Date.now();
  
  console.log(`✅ Query completed in ${endTime - startTime}ms\n`);
  console.log("📈 Full result structure:");
  console.log(JSON.stringify(result, null, 2));
  
  console.log("\n✅ Query executed successfully!");
  
} catch (error) {
  console.error("\n❌ Error occurred:");
  console.error(error);
  process.exit(1);
}

process.exit(0);
