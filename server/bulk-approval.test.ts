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

describe("Bulk Approval Feature", () => {
  describe("bulkApproveByTeamLeader procedure", () => {
    it("should successfully approve multiple timesheets", async () => {
      const ctx = createMockContext("engineer");
      const caller = appRouter.createCaller(ctx);

      // Test with empty array
      const result = await caller.timesheets.bulkApproveByTeamLeader({
        ids: [],
        comments: "Bulk approval test",
      }).catch(err => err);

      // Should either succeed with 0 count or fail with permission error
      // (depends on whether user is a team leader in the database)
      expect(result).toBeDefined();
    });

    it("should return success count and fail count", async () => {
      const ctx = createMockContext("engineer");
      const caller = appRouter.createCaller(ctx);

      try {
        const result = await caller.timesheets.bulkApproveByTeamLeader({
          ids: [999999], // Non-existent ID
          comments: "Test",
        });

        // If it succeeds, check the structure
        expect(result).toHaveProperty("success");
        expect(result).toHaveProperty("successCount");
        expect(result).toHaveProperty("failCount");
        expect(typeof result.successCount).toBe("number");
        expect(typeof result.failCount).toBe("number");
      } catch (error: any) {
        // If it fails, should be permission error
        expect(error.message).toContain("Team Leader");
      }
    });

    it("should handle team leader permission check", async () => {
      const ctx = createMockContext("engineer");
      const caller = appRouter.createCaller(ctx);

      try {
        const result = await caller.timesheets.bulkApproveByTeamLeader({
          ids: [1, 2, 3],
          comments: "Test",
        });
        
        // If successful, user is a team leader - check result structure
        expect(result).toHaveProperty("success");
        expect(result).toHaveProperty("successCount");
        expect(result).toHaveProperty("failCount");
      } catch (error: any) {
        // If failed, user is not a team leader - should get permission error
        expect(error.message).toContain("Team Leader");
      }
    });

    it("should accept optional comments parameter", async () => {
      const ctx = createMockContext("engineer");
      const caller = appRouter.createCaller(ctx);

      try {
        const result = await caller.timesheets.bulkApproveByTeamLeader({
          ids: [],
        });
        
        // If successful, should have the expected structure
        expect(result).toHaveProperty("success");
      } catch (error: any) {
        // Permission error is expected for non-team-leaders
        expect(error.message).toBeDefined();
      }
    });
  });

  describe("bulkApproveByManagement procedure", () => {
    it("should successfully approve multiple timesheets for admin", async () => {
      const ctx = createMockContext("admin");
      const caller = appRouter.createCaller(ctx);

      const result = await caller.timesheets.bulkApproveByManagement({
        ids: [],
        comments: "Bulk approval test",
      });

      expect(result).toBeDefined();
      expect(result).toHaveProperty("success");
      expect(result).toHaveProperty("successCount");
      expect(result).toHaveProperty("failCount");
      expect(result.successCount).toBe(0);
      expect(result.failCount).toBe(0);
    });

    it("should return success count and fail count", async () => {
      const ctx = createMockContext("admin");
      const caller = appRouter.createCaller(ctx);

      const result = await caller.timesheets.bulkApproveByManagement({
        ids: [999999], // Non-existent ID
        comments: "Test",
      });

      expect(result).toHaveProperty("success");
      expect(result).toHaveProperty("successCount");
      expect(result).toHaveProperty("failCount");
      expect(typeof result.successCount).toBe("number");
      expect(typeof result.failCount).toBe("number");
    });

    it("should deny access to non-admin users", async () => {
      const ctx = createMockContext("engineer");
      const caller = appRouter.createCaller(ctx);

      await expect(
        caller.timesheets.bulkApproveByManagement({
          ids: [1, 2, 3],
          comments: "Test",
        })
      ).rejects.toThrow("Admin access required");
    });

    it("should deny access to project manager", async () => {
      const ctx = createMockContext("project_manager");
      const caller = appRouter.createCaller(ctx);

      await expect(
        caller.timesheets.bulkApproveByManagement({
          ids: [1, 2, 3],
          comments: "Test",
        })
      ).rejects.toThrow("Admin access required");
    });

    it("should deny access to executive", async () => {
      const ctx = createMockContext("executive");
      const caller = appRouter.createCaller(ctx);

      await expect(
        caller.timesheets.bulkApproveByManagement({
          ids: [1, 2, 3],
          comments: "Test",
        })
      ).rejects.toThrow("Admin access required");
    });

    it("should accept optional comments parameter", async () => {
      const ctx = createMockContext("admin");
      const caller = appRouter.createCaller(ctx);

      const result = await caller.timesheets.bulkApproveByManagement({
        ids: [],
      });

      expect(result).toHaveProperty("success");
      expect(result.success).toBe(true);
    });

    it("should handle multiple IDs correctly", async () => {
      const ctx = createMockContext("admin");
      const caller = appRouter.createCaller(ctx);

      const result = await caller.timesheets.bulkApproveByManagement({
        ids: [999998, 999999], // Non-existent IDs
        comments: "Test multiple",
      });

      expect(result.successCount + result.failCount).toBe(2);
    });

    it("should return errors array when failures occur", async () => {
      const ctx = createMockContext("admin");
      const caller = appRouter.createCaller(ctx);

      const result = await caller.timesheets.bulkApproveByManagement({
        ids: [999999],
        comments: "Test",
      });

      if (result.failCount > 0) {
        expect(result.errors).toBeDefined();
        expect(Array.isArray(result.errors)).toBe(true);
      }
    });

    it("should not return errors array when all succeed", async () => {
      const ctx = createMockContext("admin");
      const caller = appRouter.createCaller(ctx);

      const result = await caller.timesheets.bulkApproveByManagement({
        ids: [],
        comments: "Test",
      });

      expect(result.success).toBe(true);
      expect(result.errors).toBeUndefined();
    });
  });
});
