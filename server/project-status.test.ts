import { describe, expect, it, beforeAll } from "vitest";
import { appRouter } from "../server/routers";
import type { TrpcContext } from "../server/_core/context";
import * as db from "../server/db";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createMockContext(role: "admin" | "executive" | "project_manager" | "engineer"): TrpcContext {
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
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };
}

describe("Project Status Dashboard", () => {
  // Use existing project from seed data
  const testProjectId = 1;

  describe("projectStatus procedure", () => {
    it("should return project status data for admin", async () => {
      const ctx = createMockContext("admin");
      const caller = appRouter.createCaller(ctx);

      const result = await caller.dashboard.projectStatus({ projectId: testProjectId });

      expect(result).toBeDefined();
      expect(result.project).toBeDefined();
      expect(result.project.id).toBe(testProjectId);
      expect(result.project.projectCode).toBeDefined();
      expect(result.project.projectName).toBeDefined();
      
      expect(result.kpis).toBeDefined();
      expect(result.kpis.totalHours).toBeGreaterThanOrEqual(0);
      expect(result.kpis.billableHours).toBeGreaterThanOrEqual(0);
      expect(result.kpis.nonBillableHours).toBeGreaterThanOrEqual(0);
      expect(result.kpis.totalCost).toBeGreaterThanOrEqual(0);
      expect(result.kpis.originalBudget).toBeGreaterThanOrEqual(0);
      expect(result.kpis.currentBudget).toBeGreaterThanOrEqual(0);
      expect(result.kpis.budgetVariance).toBeDefined();
      expect(result.kpis.budgetVariancePercent).toBeDefined();
      expect(result.kpis.completionPercent).toBeGreaterThanOrEqual(0);
      expect(result.kpis.engineerCount).toBeGreaterThanOrEqual(0);
      expect(result.kpis.utilizationRate).toBeGreaterThanOrEqual(0);

      expect(result.engineers).toBeDefined();
      expect(Array.isArray(result.engineers)).toBe(true);

      expect(result.tasks).toBeDefined();
      expect(Array.isArray(result.tasks)).toBe(true);
    });

    it("should return project status data for executive", async () => {
      const ctx = createMockContext("executive");
      const caller = appRouter.createCaller(ctx);

      const result = await caller.dashboard.projectStatus({ projectId: testProjectId });

      expect(result).toBeDefined();
      expect(result.project.id).toBe(testProjectId);
      expect(result.kpis).toBeDefined();
      expect(result.engineers).toBeDefined();
      expect(result.tasks).toBeDefined();
    });

    it("should return project status data for project manager", async () => {
      const ctx = createMockContext("project_manager");
      const caller = appRouter.createCaller(ctx);

      const result = await caller.dashboard.projectStatus({ projectId: testProjectId });

      expect(result).toBeDefined();
      expect(result.project.id).toBe(testProjectId);
      expect(result.kpis).toBeDefined();
      expect(result.engineers).toBeDefined();
      expect(result.tasks).toBeDefined();
    });

    it("should deny access to engineer role", async () => {
      const ctx = createMockContext("engineer");
      const caller = appRouter.createCaller(ctx);

      await expect(
        caller.dashboard.projectStatus({ projectId: testProjectId })
      ).rejects.toThrow("You don't have permission to view project status");
    });

    it("should throw error for non-existent project", async () => {
      const ctx = createMockContext("admin");
      const caller = appRouter.createCaller(ctx);

      await expect(
        caller.dashboard.projectStatus({ projectId: 999999 })
      ).rejects.toThrow("Project not found");
    });

    it("should calculate budget variance correctly", async () => {
      const ctx = createMockContext("admin");
      const caller = appRouter.createCaller(ctx);

      const result = await caller.dashboard.projectStatus({ projectId: testProjectId });

      // Budget variance = current budget - total cost
      const expectedVariance = result.kpis.currentBudget - result.kpis.totalCost;
      expect(result.kpis.budgetVariance).toBeCloseTo(expectedVariance, 2);

      // Budget variance percent = ((total cost - current budget) / current budget) * 100
      if (result.kpis.currentBudget > 0) {
        const expectedPercent = ((result.kpis.totalCost - result.kpis.currentBudget) / result.kpis.currentBudget) * 100;
        expect(result.kpis.budgetVariancePercent).toBeCloseTo(expectedPercent, 2);
      }
    });

    it("should calculate completion percentage correctly", async () => {
      const ctx = createMockContext("admin");
      const caller = appRouter.createCaller(ctx);

      const result = await caller.dashboard.projectStatus({ projectId: testProjectId });

      // Completion percent = (total cost / current budget) * 100
      if (result.kpis.currentBudget > 0) {
        const expectedPercent = (result.kpis.totalCost / result.kpis.currentBudget) * 100;
        expect(result.kpis.completionPercent).toBeCloseTo(expectedPercent, 2);
      } else {
        expect(result.kpis.completionPercent).toBe(0);
      }
    });

    it("should calculate utilization rate correctly", async () => {
      const ctx = createMockContext("admin");
      const caller = appRouter.createCaller(ctx);

      const result = await caller.dashboard.projectStatus({ projectId: testProjectId });

      // Utilization rate = (billable hours / total hours) * 100
      if (result.kpis.totalHours > 0) {
        const expectedRate = (result.kpis.billableHours / result.kpis.totalHours) * 100;
        expect(result.kpis.utilizationRate).toBeCloseTo(expectedRate, 2);
      } else {
        expect(result.kpis.utilizationRate).toBe(0);
      }
    });

    it("should sum engineer hours to match total hours", async () => {
      const ctx = createMockContext("admin");
      const caller = appRouter.createCaller(ctx);

      const result = await caller.dashboard.projectStatus({ projectId: testProjectId });

      if (result.engineers.length > 0) {
        const engineerHoursSum = result.engineers.reduce((sum, eng) => sum + eng.hours, 0);
        expect(engineerHoursSum).toBeCloseTo(result.kpis.totalHours, 2);
      }
    });

    it("should sum task hours to match total hours", async () => {
      const ctx = createMockContext("admin");
      const caller = appRouter.createCaller(ctx);

      const result = await caller.dashboard.projectStatus({ projectId: testProjectId });

      if (result.tasks.length > 0) {
        const taskHoursSum = result.tasks.reduce((sum, task) => sum + task.hours, 0);
        expect(taskHoursSum).toBeCloseTo(result.kpis.totalHours, 2);
      }
    });

    it("should calculate engineer allocation percentages correctly", async () => {
      const ctx = createMockContext("admin");
      const caller = appRouter.createCaller(ctx);

      const result = await caller.dashboard.projectStatus({ projectId: testProjectId });

      if (result.engineers.length > 0 && result.kpis.totalHours > 0) {
        result.engineers.forEach((eng) => {
          const expectedAllocation = (eng.hours / result.kpis.totalHours) * 100;
          expect(eng.allocation).toBeCloseTo(expectedAllocation, 2);
        });
      }
    });

    it("should calculate task percentages correctly", async () => {
      const ctx = createMockContext("admin");
      const caller = appRouter.createCaller(ctx);

      const result = await caller.dashboard.projectStatus({ projectId: testProjectId });

      if (result.tasks.length > 0 && result.kpis.totalHours > 0) {
        result.tasks.forEach((task) => {
          const expectedPercentage = (task.hours / result.kpis.totalHours) * 100;
          expect(task.percentage).toBeCloseTo(expectedPercentage, 2);
        });
      }
    });

    it("should sort engineers by hours descending", async () => {
      const ctx = createMockContext("admin");
      const caller = appRouter.createCaller(ctx);

      const result = await caller.dashboard.projectStatus({ projectId: testProjectId });

      if (result.engineers.length > 1) {
        for (let i = 0; i < result.engineers.length - 1; i++) {
          expect(result.engineers[i].hours).toBeGreaterThanOrEqual(result.engineers[i + 1].hours);
        }
      }
    });

    it("should sort tasks by hours descending", async () => {
      const ctx = createMockContext("admin");
      const caller = appRouter.createCaller(ctx);

      const result = await caller.dashboard.projectStatus({ projectId: testProjectId });

      if (result.tasks.length > 1) {
        for (let i = 0; i < result.tasks.length - 1; i++) {
          expect(result.tasks[i].hours).toBeGreaterThanOrEqual(result.tasks[i + 1].hours);
        }
      }
    });
  });
});
