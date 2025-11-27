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

describe("dashboard.executive", () => {
  it("returns dashboard data for authorized users", async () => {
    const ctx = createAdminContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.dashboard.executive();

    // Check that all required fields are present
    expect(result).toHaveProperty("kpis");
    expect(result).toHaveProperty("projectsByStatus");
    expect(result).toHaveProperty("projects");

    // Check KPIs structure
    expect(result.kpis).toHaveProperty("totalProjects");
    expect(result.kpis).toHaveProperty("activeProjects");
    expect(result.kpis).toHaveProperty("totalEngineers");
    expect(result.kpis).toHaveProperty("activeEngineers");
    expect(result.kpis).toHaveProperty("totalHours");
    expect(result.kpis).toHaveProperty("totalCost");
    expect(result.kpis).toHaveProperty("totalRevenue");
    expect(result.kpis).toHaveProperty("totalBudget");
    expect(result.kpis).toHaveProperty("utilizationRate");
    expect(result.kpis).toHaveProperty("avgProductivity");
    expect(result.kpis).toHaveProperty("budgetUtilization");
    expect(result.kpis).toHaveProperty("profitMargin");

    // Check project status breakdown
    expect(result.projectsByStatus).toHaveProperty("active");
    expect(result.projectsByStatus).toHaveProperty("completed");
    expect(result.projectsByStatus).toHaveProperty("onHold");
    expect(result.projectsByStatus).toHaveProperty("cancelled");

    // Check projects array
    expect(Array.isArray(result.projects)).toBe(true);
  });

  it("denies access to non-executive users", async () => {
    const engineerUser: AuthenticatedUser = {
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
      user: engineerUser,
      req: {
        protocol: "https",
        headers: {},
      } as TrpcContext["req"],
      res: {} as TrpcContext["res"],
    };

    const caller = appRouter.createCaller(ctx);

    await expect(caller.dashboard.executive()).rejects.toThrow();
  });
});
