import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAdminContext(): TrpcContext {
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

  return {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

function createEngineerContext(): TrpcContext {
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

  return {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

describe("Time Tracking Dashboard", () => {
  it("should return time tracking data for admin with monthly period", async () => {
    const ctx = createAdminContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.dashboard.timeTracking({ period: "month" });

    expect(result).toBeDefined();
    expect(result.period).toBe("month");
    expect(result.currentPeriod).toBeDefined();
    expect(result.previousPeriod).toBeDefined();
    expect(result.trends).toBeDefined();
    expect(result.projectDistribution).toBeDefined();
    expect(result.departmentDistribution).toBeDefined();
  });

  it("should calculate period metrics correctly", async () => {
    const ctx = createAdminContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.dashboard.timeTracking({ period: "week" });

    expect(result.currentPeriod.totalHours).toBeGreaterThanOrEqual(0);
    expect(result.currentPeriod.billableHours).toBeGreaterThanOrEqual(0);
    expect(result.currentPeriod.nonBillableHours).toBeGreaterThanOrEqual(0);
    expect(result.currentPeriod.revenue).toBeGreaterThanOrEqual(0);
    expect(result.currentPeriod.utilizationRate).toBeGreaterThanOrEqual(0);
    expect(result.currentPeriod.utilizationRate).toBeLessThanOrEqual(100);
  });

  it("should calculate trends correctly", async () => {
    const ctx = createAdminContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.dashboard.timeTracking({ period: "month" });

    expect(result.trends.hoursTrend).toBeDefined();
    expect(result.trends.revenueTrend).toBeDefined();
    expect(result.trends.utilizationTrend).toBeDefined();
  });

  it("should return distribution data", async () => {
    const ctx = createAdminContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.dashboard.timeTracking({ period: "year" });

    expect(Array.isArray(result.projectDistribution)).toBe(true);
    expect(Array.isArray(result.departmentDistribution)).toBe(true);
    
    // Check project distribution structure
    if (result.projectDistribution.length > 0) {
      const project = result.projectDistribution[0];
      expect(project.projectId).toBeDefined();
      expect(project.projectCode).toBeDefined();
      expect(project.projectName).toBeDefined();
      expect(project.hours).toBeGreaterThanOrEqual(0);
      expect(project.percentage).toBeGreaterThanOrEqual(0);
      expect(project.percentage).toBeLessThanOrEqual(100);
    }
    
    // Check department distribution structure
    if (result.departmentDistribution.length > 0) {
      const dept = result.departmentDistribution[0];
      expect(dept.department).toBeDefined();
      expect(dept.hours).toBeGreaterThanOrEqual(0);
      expect(dept.percentage).toBeGreaterThanOrEqual(0);
      expect(dept.percentage).toBeLessThanOrEqual(100);
    }
  });

  it("should deny access to engineers without permission", async () => {
    const ctx = createEngineerContext();
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.dashboard.timeTracking({ period: "month" })
    ).rejects.toThrow("You don't have permission to view dashboards");
  });
});
