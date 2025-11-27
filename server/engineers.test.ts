import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAdminContext(): { ctx: TrpcContext } {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "admin-test-user",
    email: "admin@example.com",
    name: "Admin User",
    loginMethod: "manus",
    role: "admin",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  const ctx: TrpcContext = {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };

  return { ctx };
}

describe("engineers CRUD", () => {
  it("should list all engineers", async () => {
    const { ctx } = createAdminContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.engineers.list();

    expect(Array.isArray(result)).toBe(true);
  });

  it("should create a new engineer profile", async () => {
    const { ctx } = createAdminContext();
    const caller = appRouter.createCaller(ctx);

    const engineerData = {
      userId: 1,
      employeeCode: `TEST-ENG-${Date.now()}`,
      department: "Structural" as const,
      position: "Junior" as const,
      hourlyRate: 100,
      sheetProductionsYTD: 0,
    };

    const result = await caller.engineers.createProfile(engineerData);

    expect(result).toBeDefined();
  });

  it("should update an engineer profile", async () => {
    const { ctx } = createAdminContext();
    const caller = appRouter.createCaller(ctx);

    // First create an engineer
    const engineerData = {
      userId: 1,
      employeeCode: `UPDATE-TEST-${Date.now()}`,
      department: "Mechanical" as const,
      position: "Junior" as const,
      hourlyRate: 80,
      sheetProductionsYTD: 10,
    };

    await caller.engineers.createProfile(engineerData);

    // Get all engineers and find the one we just created
    const engineers = await caller.engineers.list();
    const createdEngineer = engineers.find(e => e.engineer.employeeCode === engineerData.employeeCode);

    if (!createdEngineer) {
      throw new Error("Engineer not found after creation");
    }

    // Update it
    const updateResult = await caller.engineers.update({
      id: createdEngineer.engineer.id,
      data: {
        position: "Senior" as const,
        hourlyRate: 120,
        sheetProductionsYTD: 25,
      },
    });

    expect(updateResult.success).toBe(true);

    // Verify the update
    const updated = await caller.engineers.getById({ id: createdEngineer.engineer.id });
    expect(updated?.engineer.position).toBe("Senior");
    expect(updated?.engineer.hourlyRate).toBe(120);
    expect(updated?.engineer.sheetProductionsYTD).toBe(25);
  });

  it("should delete an engineer profile", async () => {
    const { ctx } = createAdminContext();
    const caller = appRouter.createCaller(ctx);

    // First create an engineer
    const engineerData = {
      userId: 1,
      employeeCode: `DELETE-TEST-${Date.now()}`,
      department: "Electrical" as const,
      position: "Team Leader" as const,
      hourlyRate: 150,
      sheetProductionsYTD: 50,
    };

    await caller.engineers.createProfile(engineerData);

    // Get all engineers and find the one we just created
    const engineers = await caller.engineers.list();
    const createdEngineer = engineers.find(e => e.engineer.employeeCode === engineerData.employeeCode);

    if (!createdEngineer) {
      throw new Error("Engineer not found after creation");
    }

    // Delete it
    const deleteResult = await caller.engineers.delete({ id: createdEngineer.engineer.id });

    expect(deleteResult.success).toBe(true);

    // Verify deletion
    const deleted = await caller.engineers.getById({ id: createdEngineer.engineer.id });
    expect(deleted).toBeNull();
  });
});
