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

function createEngineerContext(): { ctx: TrpcContext } {
  const user: AuthenticatedUser = {
    id: 2,
    openId: "engineer-test-user",
    email: "engineer@example.com",
    name: "Engineer User",
    loginMethod: "manus",
    role: "engineer",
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

describe("Resource Allocation Dashboard", () => {
  it("should return resource allocation data for admin", async () => {
    const { ctx } = createAdminContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.dashboard.resourceAllocation();

    expect(result).toBeDefined();
    expect(result.summary).toBeDefined();
    expect(result.engineerUtilization).toBeDefined();
    expect(result.allocationMatrix).toBeDefined();
    expect(Array.isArray(result.engineerUtilization)).toBe(true);
    expect(Array.isArray(result.allocationMatrix)).toBe(true);
  });

  it("should calculate summary metrics correctly", async () => {
    const { ctx } = createAdminContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.dashboard.resourceAllocation();

    expect(result.summary.totalEngineers).toBeGreaterThanOrEqual(0);
    expect(result.summary.activeEngineers).toBeGreaterThanOrEqual(0);
    expect(result.summary.totalCapacity).toBeGreaterThanOrEqual(0);
    expect(result.summary.totalAllocated).toBeGreaterThanOrEqual(0);
    expect(result.summary.availableCapacity).toBeGreaterThanOrEqual(0);
    expect(result.summary.avgUtilization).toBeGreaterThanOrEqual(0);
    expect(result.summary.overallocatedEngineers).toBeGreaterThanOrEqual(0);
    expect(result.summary.underutilizedEngineers).toBeGreaterThanOrEqual(0);
  });

  it("should include utilization metrics for each engineer", async () => {
    const { ctx } = createAdminContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.dashboard.resourceAllocation();

    if (result.engineerUtilization.length > 0) {
      const engineer = result.engineerUtilization[0];
      expect(engineer).toHaveProperty("engineerId");
      expect(engineer).toHaveProperty("engineerName");
      expect(engineer).toHaveProperty("employeeCode");
      expect(engineer).toHaveProperty("department");
      expect(engineer).toHaveProperty("position");
      expect(engineer).toHaveProperty("totalHours");
      expect(engineer).toHaveProperty("billableHours");
      expect(engineer).toHaveProperty("utilizationRate");
      expect(engineer).toHaveProperty("availableHours");
      expect(engineer).toHaveProperty("capacityUsed");
      expect(engineer).toHaveProperty("projectCount");
    }
  });

  it("should include allocation details for each project", async () => {
    const { ctx } = createAdminContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.dashboard.resourceAllocation();

    if (result.allocationMatrix.length > 0) {
      const project = result.allocationMatrix[0];
      expect(project).toHaveProperty("projectId");
      expect(project).toHaveProperty("projectCode");
      expect(project).toHaveProperty("projectName");
      expect(project).toHaveProperty("teamLeaderName");
      expect(project).toHaveProperty("status");
      expect(project).toHaveProperty("totalHours");
      expect(project).toHaveProperty("engineerCount");
      expect(project).toHaveProperty("engineers");
      expect(Array.isArray(project.engineers)).toBe(true);
    }
  });

  it("should deny access to engineers without permission", async () => {
    const { ctx } = createEngineerContext();
    const caller = appRouter.createCaller(ctx);

    await expect(caller.dashboard.resourceAllocation()).rejects.toThrow();
  });
});
