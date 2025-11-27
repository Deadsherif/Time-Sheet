import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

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

describe("Waste Time Analysis Dashboard", () => {
  describe("wasteTimeAnalysis procedure", () => {
    it("should return waste time data for admin", async () => {
      const ctx = createMockContext("admin");
      const caller = appRouter.createCaller(ctx);

      const result = await caller.dashboard.wasteTimeAnalysis();

      expect(result).toBeDefined();
      expect(result.kpis).toBeDefined();
      expect(result.kpis.totalWasteHours).toBeGreaterThanOrEqual(0);
      expect(result.kpis.totalWasteCost).toBeGreaterThanOrEqual(0);
      expect(result.kpis.affectedEngineers).toBeGreaterThanOrEqual(0);
      expect(result.kpis.avgWastePerEngineer).toBeGreaterThanOrEqual(0);

      expect(result.categories).toBeDefined();
      expect(Array.isArray(result.categories)).toBe(true);

      expect(result.taskCategories).toBeDefined();
      expect(Array.isArray(result.taskCategories)).toBe(true);

      expect(result.engineers).toBeDefined();
      expect(Array.isArray(result.engineers)).toBe(true);
    });

    it("should return waste time data for executive", async () => {
      const ctx = createMockContext("executive");
      const caller = appRouter.createCaller(ctx);

      const result = await caller.dashboard.wasteTimeAnalysis();

      expect(result).toBeDefined();
      expect(result.kpis).toBeDefined();
      expect(result.categories).toBeDefined();
      expect(result.taskCategories).toBeDefined();
      expect(result.engineers).toBeDefined();
    });

    it("should return waste time data for project manager", async () => {
      const ctx = createMockContext("project_manager");
      const caller = appRouter.createCaller(ctx);

      const result = await caller.dashboard.wasteTimeAnalysis();

      expect(result).toBeDefined();
      expect(result.kpis).toBeDefined();
      expect(result.categories).toBeDefined();
      expect(result.taskCategories).toBeDefined();
      expect(result.engineers).toBeDefined();
    });

    it("should deny access to engineer role", async () => {
      const ctx = createMockContext("engineer");
      const caller = appRouter.createCaller(ctx);

      await expect(
        caller.dashboard.wasteTimeAnalysis()
      ).rejects.toThrow("You don't have permission to view waste time analysis");
    });

    it("should calculate average waste per engineer correctly", async () => {
      const ctx = createMockContext("admin");
      const caller = appRouter.createCaller(ctx);

      const result = await caller.dashboard.wasteTimeAnalysis();

      if (result.kpis.affectedEngineers > 0) {
        const expectedAvg = result.kpis.totalWasteHours / result.kpis.affectedEngineers;
        expect(result.kpis.avgWastePerEngineer).toBeCloseTo(expectedAvg, 2);
      } else {
        expect(result.kpis.avgWastePerEngineer).toBe(0);
      }
    });

    it("should sum category hours to match total waste hours", async () => {
      const ctx = createMockContext("admin");
      const caller = appRouter.createCaller(ctx);

      const result = await caller.dashboard.wasteTimeAnalysis();

      if (result.categories.length > 0) {
        const categoryHoursSum = result.categories.reduce((sum, cat) => sum + cat.hours, 0);
        expect(categoryHoursSum).toBeCloseTo(result.kpis.totalWasteHours, 2);
      }
    });

    it("should sum task category hours to match total waste hours", async () => {
      const ctx = createMockContext("admin");
      const caller = appRouter.createCaller(ctx);

      const result = await caller.dashboard.wasteTimeAnalysis();

      if (result.taskCategories.length > 0) {
        const taskCategoryHoursSum = result.taskCategories.reduce((sum, cat) => sum + cat.hours, 0);
        expect(taskCategoryHoursSum).toBeCloseTo(result.kpis.totalWasteHours, 2);
      }
    });

    it("should sum engineer waste hours to match total waste hours", async () => {
      const ctx = createMockContext("admin");
      const caller = appRouter.createCaller(ctx);

      const result = await caller.dashboard.wasteTimeAnalysis();

      if (result.engineers.length > 0) {
        const engineerHoursSum = result.engineers.reduce((sum, eng) => sum + eng.wasteHours, 0);
        expect(engineerHoursSum).toBeCloseTo(result.kpis.totalWasteHours, 2);
      }
    });

    it("should calculate category percentages correctly", async () => {
      const ctx = createMockContext("admin");
      const caller = appRouter.createCaller(ctx);

      const result = await caller.dashboard.wasteTimeAnalysis();

      if (result.categories.length > 0 && result.kpis.totalWasteHours > 0) {
        result.categories.forEach((cat) => {
          const expectedPercentage = (cat.hours / result.kpis.totalWasteHours) * 100;
          expect(cat.percentage).toBeCloseTo(expectedPercentage, 2);
        });
      }
    });

    it("should calculate task category percentages correctly", async () => {
      const ctx = createMockContext("admin");
      const caller = appRouter.createCaller(ctx);

      const result = await caller.dashboard.wasteTimeAnalysis();

      if (result.taskCategories.length > 0 && result.kpis.totalWasteHours > 0) {
        result.taskCategories.forEach((cat) => {
          const expectedPercentage = (cat.hours / result.kpis.totalWasteHours) * 100;
          expect(cat.percentage).toBeCloseTo(expectedPercentage, 2);
        });
      }
    });

    it("should calculate engineer percentages correctly", async () => {
      const ctx = createMockContext("admin");
      const caller = appRouter.createCaller(ctx);

      const result = await caller.dashboard.wasteTimeAnalysis();

      if (result.engineers.length > 0 && result.kpis.totalWasteHours > 0) {
        result.engineers.forEach((eng) => {
          const expectedPercentage = (eng.wasteHours / result.kpis.totalWasteHours) * 100;
          expect(eng.percentage).toBeCloseTo(expectedPercentage, 2);
        });
      }
    });

    it("should sort categories by hours descending", async () => {
      const ctx = createMockContext("admin");
      const caller = appRouter.createCaller(ctx);

      const result = await caller.dashboard.wasteTimeAnalysis();

      if (result.categories.length > 1) {
        for (let i = 0; i < result.categories.length - 1; i++) {
          expect(result.categories[i].hours).toBeGreaterThanOrEqual(result.categories[i + 1].hours);
        }
      }
    });

    it("should sort task categories by hours descending", async () => {
      const ctx = createMockContext("admin");
      const caller = appRouter.createCaller(ctx);

      const result = await caller.dashboard.wasteTimeAnalysis();

      if (result.taskCategories.length > 1) {
        for (let i = 0; i < result.taskCategories.length - 1; i++) {
          expect(result.taskCategories[i].hours).toBeGreaterThanOrEqual(result.taskCategories[i + 1].hours);
        }
      }
    });

    it("should sort engineers by waste hours descending", async () => {
      const ctx = createMockContext("admin");
      const caller = appRouter.createCaller(ctx);

      const result = await caller.dashboard.wasteTimeAnalysis();

      if (result.engineers.length > 1) {
        for (let i = 0; i < result.engineers.length - 1; i++) {
          expect(result.engineers[i].wasteHours).toBeGreaterThanOrEqual(result.engineers[i + 1].wasteHours);
        }
      }
    });

    it("should only include non-billable task types", async () => {
      const ctx = createMockContext("admin");
      const caller = appRouter.createCaller(ctx);

      const result = await caller.dashboard.wasteTimeAnalysis();

      // Waste categories should only be Leave, Administrative, or Non-Billable
      const validCategories = ["Leave", "Administrative", "Non-Billable"];
      result.categories.forEach((cat) => {
        expect(validCategories).toContain(cat.category);
      });
    });

    it("should calculate waste cost correctly based on hourly rates", async () => {
      const ctx = createMockContext("admin");
      const caller = appRouter.createCaller(ctx);

      const result = await caller.dashboard.wasteTimeAnalysis();

      // Total waste cost should be sum of all category costs
      if (result.categories.length > 0) {
        const categoryCostSum = result.categories.reduce((sum, cat) => sum + cat.cost, 0);
        expect(categoryCostSum).toBeCloseTo(result.kpis.totalWasteCost, 2);
      }

      // Total waste cost should be sum of all engineer costs
      if (result.engineers.length > 0) {
        const engineerCostSum = result.engineers.reduce((sum, eng) => sum + eng.wasteCost, 0);
        expect(engineerCostSum).toBeCloseTo(result.kpis.totalWasteCost, 2);
      }
    });

    it("should match affected engineers count with engineers array length", async () => {
      const ctx = createMockContext("admin");
      const caller = appRouter.createCaller(ctx);

      const result = await caller.dashboard.wasteTimeAnalysis();

      expect(result.kpis.affectedEngineers).toBe(result.engineers.length);
    });
  });
});
