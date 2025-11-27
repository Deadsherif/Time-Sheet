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

describe("Tasks Management", () => {
  it("should list all tasks", async () => {
    const ctx = createAdminContext();
    const caller = appRouter.createCaller(ctx);

    const tasks = await caller.tasks.list();

    expect(Array.isArray(tasks)).toBe(true);
    expect(tasks.length).toBeGreaterThan(0);
    
    // Check structure of first task
    if (tasks.length > 0) {
      const task = tasks[0];
      expect(task.id).toBeDefined();
      expect(task.taskCode).toBeDefined();
      expect(task.taskName).toBeDefined();
      expect(task.category).toBeDefined();
      expect(task.taskType).toBeDefined();
      expect(task.isActive).toBeDefined();
    }
  });

  it("should create a new task", async () => {
    const ctx = createAdminContext();
    const caller = appRouter.createCaller(ctx);

    const newTask = {
      taskCode: `TEST-${Date.now()}`,
      taskName: "Test Task",
      category: "Project Work" as const,
      taskType: "Billable" as const,
      description: "Test task description",
    };

    const result = await caller.tasks.create(newTask);

    expect(result).toBeDefined();
  });

  it("should get tasks by category", async () => {
    const ctx = createAdminContext();
    const caller = appRouter.createCaller(ctx);

    const tasks = await caller.tasks.getByCategory({ category: "Project Work" });

    expect(Array.isArray(tasks)).toBe(true);
    
    // All returned tasks should be in the requested category
    tasks.forEach(task => {
      expect(task.category).toBe("Project Work");
    });
  });

  it("should update a task", async () => {
    const ctx = createAdminContext();
    const caller = appRouter.createCaller(ctx);

    // First create a task
    const taskCode = `UPDATE-TEST-${Date.now()}`;
    await caller.tasks.create({
      taskCode,
      taskName: "Original Name",
      category: "Project Work",
      taskType: "Billable",
    });

    // Get the task
    const tasks = await caller.tasks.list();
    const task = tasks.find(t => t.taskCode === taskCode);
    expect(task).toBeDefined();

    if (task) {
      // Update it
      const result = await caller.tasks.update({
        id: task.id,
        taskName: "Updated Name",
        category: "Administrative",
      });

      expect(result).toBeDefined();

      // Verify the update
      const updatedTasks = await caller.tasks.list();
      const updatedTask = updatedTasks.find(t => t.id === task.id);
      expect(updatedTask?.taskName).toBe("Updated Name");
      expect(updatedTask?.category).toBe("Administrative");
    }
  });

  it("should delete a task", async () => {
    const ctx = createAdminContext();
    const caller = appRouter.createCaller(ctx);

    // First create a task
    const taskCode = `DELETE-TEST-${Date.now()}`;
    await caller.tasks.create({
      taskCode,
      taskName: "Task to Delete",
      category: "Project Work",
      taskType: "Billable",
    });

    // Get the task
    const tasks = await caller.tasks.list();
    const task = tasks.find(t => t.taskCode === taskCode);
    expect(task).toBeDefined();

    if (task) {
      const beforeCount = tasks.length;

      // Delete it
      const result = await caller.tasks.delete({ id: task.id });
      expect(result).toBeDefined();

      // Verify deletion
      const afterTasks = await caller.tasks.list();
      expect(afterTasks.length).toBe(beforeCount - 1);
      expect(afterTasks.find(t => t.id === task.id)).toBeUndefined();
    }
  });

  it("should deny task creation to non-admin users", async () => {
    const ctx = createEngineerContext();
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.tasks.create({
        taskCode: "UNAUTHORIZED",
        taskName: "Unauthorized Task",
        category: "Project Work",
        taskType: "Billable",
      })
    ).rejects.toThrow();
  });

  it("should allow engineers to list tasks", async () => {
    const ctx = createEngineerContext();
    const caller = appRouter.createCaller(ctx);

    const tasks = await caller.tasks.list();

    expect(Array.isArray(tasks)).toBe(true);
  });
});
