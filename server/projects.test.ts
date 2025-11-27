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

describe("projects CRUD", () => {
  it("should list all projects", async () => {
    const { ctx } = createAdminContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.projects.list();

    expect(Array.isArray(result)).toBe(true);
  });

  it("should create a new project", async () => {
    const { ctx } = createAdminContext();
    const caller = appRouter.createCaller(ctx);

    const projectData = {
      projectCode: `TEST-${Date.now()}`,
      projectName: "Test Project",
      clientName: "Test Client",
      department: "Structural" as const,
      teamLeaderId: 1,
      originalBudget: 100000,
      currentBudget: 100000,
    };

    const result = await caller.projects.create(projectData);

    expect(result).toBeDefined();
  });

  it("should update a project", async () => {
    const { ctx } = createAdminContext();
    const caller = appRouter.createCaller(ctx);

    // First create a project
    const projectData = {
      projectCode: `UPDATE-TEST-${Date.now()}`,
      projectName: "Project to Update",
      department: "Mechanical" as const,
      teamLeaderId: 1,
      originalBudget: 50000,
      currentBudget: 50000,
    };

    await caller.projects.create(projectData);

    // Get the project by code
    const project = await caller.projects.getByCode({ code: projectData.projectCode });

    if (!project) {
      throw new Error("Project not found after creation");
    }

    // Update it
    const updateResult = await caller.projects.update({
      id: project.id,
      data: {
        projectName: "Updated Project Name",
        currentBudget: 60000,
        status: "On Hold" as const,
      },
    });

    expect(updateResult.success).toBe(true);

    // Verify the update
    const updated = await caller.projects.getById({ id: project.id });
    expect(updated?.project.projectName).toBe("Updated Project Name");
    expect(updated?.project.currentBudget).toBe(60000);
    expect(updated?.project.status).toBe("On Hold");
  });

  it("should delete a project", async () => {
    const { ctx } = createAdminContext();
    const caller = appRouter.createCaller(ctx);

    // First create a project
    const projectData = {
      projectCode: `DELETE-TEST-${Date.now()}`,
      projectName: "Project to Delete",
      department: "Electrical" as const,
      teamLeaderId: 1,
      originalBudget: 30000,
      currentBudget: 30000,
    };

    await caller.projects.create(projectData);

    // Get the project by code
    const project = await caller.projects.getByCode({ code: projectData.projectCode });

    if (!project) {
      throw new Error("Project not found after creation");
    }

    // Delete it
    const deleteResult = await caller.projects.delete({ id: project.id });

    expect(deleteResult.success).toBe(true);

    // Verify deletion
    const deleted = await caller.projects.getById({ id: project.id });
    expect(deleted).toBeNull();
  });
});
