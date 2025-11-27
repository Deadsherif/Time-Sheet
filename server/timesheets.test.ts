import { describe, expect, it, beforeAll } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb, createEngineer, createProject, createTask } from "./db";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createTestContext(user: AuthenticatedUser): TrpcContext {
  return {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };
}

describe("Timesheet Management", () => {
  let testEngineerId: number;
  let testProjectId: number;
  let testTaskId: number;
  let testUserId = 999;

  beforeAll(async () => {
    // Create test engineer with unique code
    const uniqueCode = `TEST${Date.now()}`;
    const engineerResult = await createEngineer({
      userId: testUserId,
      employeeCode: uniqueCode,
      department: "Structural",
      position: "Senior",
      hourlyRate: 100,
    });
    testEngineerId = engineerResult[0].insertId;

    // Create test project with unique code
    const uniqueProjectCode = `TEST-PRJ-${Date.now()}`;
    const projectResult = await createProject({
      projectCode: uniqueProjectCode,
      projectName: "Test Project",
      teamLeaderId: testEngineerId,
      department: "Structural",
      originalBudget: 50000,
      currentBudget: 50000,
      status: "Active",
    });
    testProjectId = projectResult[0].insertId;

    // Create test task with unique code
    const uniqueTaskCode = `TEST-TASK-${Date.now()}`;
    const taskResult = await createTask({
      taskCode: uniqueTaskCode,
      taskName: "Test Task",
      category: "Project Work",
      taskType: "Billable",
      description: "Test task for unit testing",
    });
    testTaskId = taskResult[0].insertId;
  });

  it("should create a new timesheet", async () => {
    const user: AuthenticatedUser = {
      id: testUserId,
      openId: "test-user-openid",
      email: "test@example.com",
      name: "Test User",
      loginMethod: "manus",
      role: "user",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    };

    const ctx = createTestContext(user);
    const caller = appRouter.createCaller(ctx);

    const monday = new Date();
    monday.setDate(monday.getDate() - monday.getDay() + 1);
    monday.setHours(0, 0, 0, 0);

    const result = await caller.timesheets.create({ weekStartDate: monday });

    expect(result).toBeDefined();
    expect(result[0].insertId).toBeGreaterThan(0);
  });

  it("should add entry to timesheet", async () => {
    const user: AuthenticatedUser = {
      id: testUserId,
      openId: "test-user-openid",
      email: "test@example.com",
      name: "Test User",
      loginMethod: "manus",
      role: "user",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    };

    const ctx = createTestContext(user);
    const caller = appRouter.createCaller(ctx);

    // Create timesheet first - use a different week
    const monday = new Date();
    monday.setDate(monday.getDate() - monday.getDay() + 1 + 7); // Next week
    monday.setHours(0, 0, 0, 0);

    const timesheetResult = await caller.timesheets.create({ weekStartDate: monday });
    const timesheetId = timesheetResult[0].insertId;

    // Add entry
    const entryResult = await caller.timesheets.addEntry({
      timesheetId,
      entryDate: monday,
      projectId: testProjectId,
      taskId: testTaskId,
      hours: 8,
      sheetName: "TEST-001",
      lod: "LOD 300",
      aim: "AIM-Design",
    });

    expect(entryResult).toBeDefined();
    expect(entryResult[0].insertId).toBeGreaterThan(0);
  });

  it("should retrieve timesheet with entries", async () => {
    const user: AuthenticatedUser = {
      id: testUserId,
      openId: "test-user-openid",
      email: "test@example.com",
      name: "Test User",
      loginMethod: "manus",
      role: "user",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    };

    const ctx = createTestContext(user);
    const caller = appRouter.createCaller(ctx);

    // Create timesheet - use a different week
    const monday = new Date();
    monday.setDate(monday.getDate() - monday.getDay() + 1 + 14); // Two weeks ahead
    monday.setHours(0, 0, 0, 0);

    const timesheetResult = await caller.timesheets.create({ weekStartDate: monday });
    const timesheetId = timesheetResult[0].insertId;

    // Add entry
    await caller.timesheets.addEntry({
      timesheetId,
      entryDate: monday,
      projectId: testProjectId,
      taskId: testTaskId,
      hours: 8,
    });

    // Retrieve timesheet with entries
    const timesheet = await caller.timesheets.getById({ id: timesheetId });

    expect(timesheet).toBeDefined();
    expect(timesheet?.timesheet).toBeDefined();
    expect(timesheet?.entries).toBeDefined();
    expect(timesheet?.entries.length).toBeGreaterThan(0);
  });

  it("should list engineer's timesheets", async () => {
    const user: AuthenticatedUser = {
      id: testUserId,
      openId: "test-user-openid",
      email: "test@example.com",
      name: "Test User",
      loginMethod: "manus",
      role: "user",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    };

    const ctx = createTestContext(user);
    const caller = appRouter.createCaller(ctx);

    const timesheets = await caller.timesheets.myTimesheets({ limit: 10 });

    expect(timesheets).toBeDefined();
    expect(Array.isArray(timesheets)).toBe(true);
  });

  it("should submit timesheet for approval", async () => {
    const user: AuthenticatedUser = {
      id: testUserId,
      openId: "test-user-openid",
      email: "test@example.com",
      name: "Test User",
      loginMethod: "manus",
      role: "user",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    };

    const ctx = createTestContext(user);
    const caller = appRouter.createCaller(ctx);

    // Create timesheet - use a different week
    const monday = new Date();
    monday.setDate(monday.getDate() - monday.getDay() + 1 + 21); // Three weeks ahead
    monday.setHours(0, 0, 0, 0);

    const timesheetResult = await caller.timesheets.create({ weekStartDate: monday });
    const timesheetId = timesheetResult[0].insertId;

    // Add entry
    await caller.timesheets.addEntry({
      timesheetId,
      entryDate: monday,
      taskId: testTaskId,
      hours: 8,
    });

    // Submit
    const result = await caller.timesheets.submit({ id: timesheetId });

    expect(result.success).toBe(true);
  });
});
