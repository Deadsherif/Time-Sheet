import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getPermissions, hasPermission } from "./permissions";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createContext(role: "admin" | "executive" | "project_manager" | "engineer"): { ctx: TrpcContext } {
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

  const ctx: TrpcContext = {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };

  return { ctx };
}

describe("Role-Based Access Control", () => {
  describe("Permission System", () => {
    it("admin should have all permissions", () => {
      const permissions = getPermissions("admin");
      expect(permissions.canManageUsers).toBe(true);
      expect(permissions.canAssignRoles).toBe(true);
      expect(permissions.canViewExecutiveDashboard).toBe(true);
      expect(permissions.canDeleteProjects).toBe(true);
    });

    it("executive should have management permissions but not admin", () => {
      const permissions = getPermissions("executive");
      expect(permissions.canViewExecutiveDashboard).toBe(true);
      expect(permissions.canApproveTimesheetsAsManagement).toBe(true);
      expect(permissions.canManageProjectBudgets).toBe(true);
      expect(permissions.canManageUsers).toBe(false);
      expect(permissions.canAssignRoles).toBe(false);
    });

    it("project_manager should have team management permissions", () => {
      const permissions = getPermissions("project_manager");
      expect(permissions.canApproveTimesheetsAsTeamLeader).toBe(true);
      expect(permissions.canCreateProjects).toBe(true);
      expect(permissions.canAssignEngineersToProjects).toBe(true);
      expect(permissions.canViewExecutiveDashboard).toBe(false);
      expect(permissions.canDeleteProjects).toBe(false);
    });

    it("engineer should have limited permissions", () => {
      const permissions = getPermissions("engineer");
      expect(permissions.canViewOwnTimesheets).toBe(true);
      expect(permissions.canCreateTimesheets).toBe(true);
      expect(permissions.canViewAllTimesheets).toBe(false);
      expect(permissions.canCreateProjects).toBe(false);
      expect(permissions.canApproveTimesheetsAsTeamLeader).toBe(false);
    });
  });

  describe("User Management API", () => {
    it("admin can list users", async () => {
      const { ctx } = createContext("admin");
      const caller = appRouter.createCaller(ctx);

      // This should not throw
      await expect(caller.users.list()).resolves.toBeDefined();
    });

    it("non-admin cannot list users", async () => {
      const { ctx } = createContext("engineer");
      const caller = appRouter.createCaller(ctx);

      await expect(caller.users.list()).rejects.toThrow("Only admins can list users");
    });

    it("admin can get permissions", async () => {
      const { ctx } = createContext("admin");
      const caller = appRouter.createCaller(ctx);

      const permissions = await caller.users.getPermissions();
      expect(permissions).toBeDefined();
      expect(permissions.canManageUsers).toBe(true);
    });

    it("engineer can get their own permissions", async () => {
      const { ctx } = createContext("engineer");
      const caller = appRouter.createCaller(ctx);

      const permissions = await caller.users.getPermissions();
      expect(permissions).toBeDefined();
      expect(permissions.canViewOwnTimesheets).toBe(true);
      expect(permissions.canManageUsers).toBe(false);
    });
  });

  describe("hasPermission helper", () => {
    it("should correctly check admin permissions", () => {
      expect(hasPermission("admin", "canManageUsers")).toBe(true);
      expect(hasPermission("admin", "canViewExecutiveDashboard")).toBe(true);
    });

    it("should correctly check engineer permissions", () => {
      expect(hasPermission("engineer", "canViewOwnTimesheets")).toBe(true);
      expect(hasPermission("engineer", "canManageUsers")).toBe(false);
    });

    it("should correctly check project manager permissions", () => {
      expect(hasPermission("project_manager", "canApproveTimesheetsAsTeamLeader")).toBe(true);
      expect(hasPermission("project_manager", "canViewExecutiveDashboard")).toBe(false);
    });
  });
});
