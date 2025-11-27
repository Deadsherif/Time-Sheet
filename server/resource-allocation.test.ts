import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(role: "admin" | "executive" | "project_manager" | "engineer" = "admin"): TrpcContext {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "test-user",
    email: "test@example.com",
    name: "Test User",
    loginMethod: "manus",
    role,
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  return {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

describe("dashboard.resourceAllocation", () => {
  it("should return resource allocation data with summary for admin", async () => {
    const ctx = createAuthContext("admin");
    const caller = appRouter.createCaller(ctx);

    const result = await caller.dashboard.resourceAllocation();

    expect(result).toBeDefined();
    expect(result.summary).toBeDefined();
    expect(result.engineerUtilization).toBeDefined();
    expect(result.allocationMatrix).toBeDefined();
  });

  it("should return summary with correct KPIs", async () => {
    const ctx = createAuthContext("admin");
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

  it("should return engineer utilization array", async () => {
    const ctx = createAuthContext("admin");
    const caller = appRouter.createCaller(ctx);

    const result = await caller.dashboard.resourceAllocation();

    expect(Array.isArray(result.engineerUtilization)).toBe(true);
    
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
      expect(engineer).toHaveProperty("capacityUsed");
      expect(engineer).toHaveProperty("availableHours");
      expect(engineer).toHaveProperty("projectCount");
      expect(engineer).toHaveProperty("isActive");
    }
  });

  it("should return allocation matrix array", async () => {
    const ctx = createAuthContext("admin");
    const caller = appRouter.createCaller(ctx);

    const result = await caller.dashboard.resourceAllocation();

    expect(Array.isArray(result.allocationMatrix)).toBe(true);
    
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

  it("should calculate utilization rates correctly", async () => {
    const ctx = createAuthContext("admin");
    const caller = appRouter.createCaller(ctx);

    const result = await caller.dashboard.resourceAllocation();

    for (const engineer of result.engineerUtilization) {
      // Utilization rate should be between 0 and 100 (percentage of billable hours)
      expect(engineer.utilizationRate).toBeGreaterThanOrEqual(0);
      expect(engineer.utilizationRate).toBeLessThanOrEqual(100);
      
      // Capacity used can exceed 100% if overallocated
      expect(engineer.capacityUsed).toBeGreaterThanOrEqual(0);
      
      // Available hours should not be negative
      expect(engineer.availableHours).toBeGreaterThanOrEqual(0);
      
      // Total hours should be sum of billable and non-billable
      expect(engineer.totalHours).toBeGreaterThanOrEqual(engineer.billableHours);
    }
  });

  it("should sort engineers by capacity used (descending)", async () => {
    const ctx = createAuthContext("admin");
    const caller = appRouter.createCaller(ctx);

    const result = await caller.dashboard.resourceAllocation();

    if (result.engineerUtilization.length > 1) {
      for (let i = 0; i < result.engineerUtilization.length - 1; i++) {
        expect(result.engineerUtilization[i].capacityUsed).toBeGreaterThanOrEqual(
          result.engineerUtilization[i + 1].capacityUsed
        );
      }
    }
  });

  it("should sort projects by total hours (descending)", async () => {
    const ctx = createAuthContext("admin");
    const caller = appRouter.createCaller(ctx);

    const result = await caller.dashboard.resourceAllocation();

    if (result.allocationMatrix.length > 1) {
      for (let i = 0; i < result.allocationMatrix.length - 1; i++) {
        expect(result.allocationMatrix[i].totalHours).toBeGreaterThanOrEqual(
          result.allocationMatrix[i + 1].totalHours
        );
      }
    }
  });

  it("should allow executive to view resource allocation", async () => {
    const ctx = createAuthContext("executive");
    const caller = appRouter.createCaller(ctx);

    const result = await caller.dashboard.resourceAllocation();

    expect(result).toBeDefined();
    expect(result.summary).toBeDefined();
  });

  it("should allow project manager to view resource allocation", async () => {
    const ctx = createAuthContext("project_manager");
    const caller = appRouter.createCaller(ctx);

    const result = await caller.dashboard.resourceAllocation();

    expect(result).toBeDefined();
    expect(result.summary).toBeDefined();
  });

  it("should deny engineer access to resource allocation", async () => {
    const ctx = createAuthContext("engineer");
    const caller = appRouter.createCaller(ctx);

    await expect(caller.dashboard.resourceAllocation()).rejects.toThrow();
  });

  it("should calculate total capacity correctly", async () => {
    const ctx = createAuthContext("admin");
    const caller = appRouter.createCaller(ctx);

    const result = await caller.dashboard.resourceAllocation();

    // Total capacity should be activeEngineers * 160 hours/month
    const expectedCapacity = result.summary.activeEngineers * 160;
    expect(result.summary.totalCapacity).toBe(expectedCapacity);
  });

  it("should calculate available capacity correctly", async () => {
    const ctx = createAuthContext("admin");
    const caller = appRouter.createCaller(ctx);

    const result = await caller.dashboard.resourceAllocation();

    // Available capacity = Total capacity - Total allocated
    const expectedAvailable = result.summary.totalCapacity - result.summary.totalAllocated;
    expect(result.summary.availableCapacity).toBe(expectedAvailable);
  });

  it("should identify overallocated engineers correctly", async () => {
    const ctx = createAuthContext("admin");
    const caller = appRouter.createCaller(ctx);

    const result = await caller.dashboard.resourceAllocation();

    const overallocatedCount = result.engineerUtilization.filter(
      e => e.capacityUsed > 100
    ).length;
    
    expect(result.summary.overallocatedEngineers).toBe(overallocatedCount);
  });

  it("should identify underutilized engineers correctly", async () => {
    const ctx = createAuthContext("admin");
    const caller = appRouter.createCaller(ctx);

    const result = await caller.dashboard.resourceAllocation();

    const underutilizedCount = result.engineerUtilization.filter(
      e => e.utilizationRate < 70
    ).length;
    
    expect(result.summary.underutilizedEngineers).toBe(underutilizedCount);
  });

  it("should include engineer details in allocation matrix", async () => {
    const ctx = createAuthContext("admin");
    const caller = appRouter.createCaller(ctx);

    const result = await caller.dashboard.resourceAllocation();

    for (const project of result.allocationMatrix) {
      for (const engineer of project.engineers) {
        expect(engineer).toHaveProperty("engineerId");
        expect(engineer).toHaveProperty("engineerName");
        expect(engineer).toHaveProperty("hours");
        expect(engineer.hours).toBeGreaterThan(0);
      }
    }
  });

  it("should calculate project engineer count correctly", async () => {
    const ctx = createAuthContext("admin");
    const caller = appRouter.createCaller(ctx);

    const result = await caller.dashboard.resourceAllocation();

    for (const project of result.allocationMatrix) {
      expect(project.engineerCount).toBe(project.engineers.length);
    }
  });
});
