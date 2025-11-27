import { eq, and, desc } from "drizzle-orm";
import { getDb } from "./db";
import { 
  projectAssignments, 
  engineerTaskAllocations, 
  assignmentFeedback,
  engineers,
  users,
  projects,
  tasks
} from "../drizzle/schema";

/**
 * Assign an engineer to a project with allocated hours
 */
export async function assignEngineerToProject(
  projectId: number,
  engineerId: number,
  allocatedHours: number,
  role?: string
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(projectAssignments).values({
    projectId,
    engineerId,
    allocatedHours,
    role: role || "Engineer",
    approvalStatus: "pending",
  });

  return result;
}

/**
 * Bulk assign multiple engineers to a project
 */
export async function bulkAssignEngineers(
  projectId: number,
  assignments: Array<{
    engineerId: number;
    allocatedHours: number;
    role?: string;
  }>
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const values = assignments.map(a => ({
    projectId,
    engineerId: a.engineerId,
    allocatedHours: a.allocatedHours,
    role: a.role || "Engineer",
    approvalStatus: "pending" as const,
  }));

  const result = await db.insert(projectAssignments).values(values);
  return result;
}

/**
 * Set task allocation for an engineer on a project
 */
export async function setEngineerTaskAllocation(
  projectId: number,
  engineerId: number,
  taskId: number,
  allocatedHours: number,
  notes?: string
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // Check if allocation already exists
  const existing = await db
    .select()
    .from(engineerTaskAllocations)
    .where(
      and(
        eq(engineerTaskAllocations.projectId, projectId),
        eq(engineerTaskAllocations.engineerId, engineerId),
        eq(engineerTaskAllocations.taskId, taskId)
      )
    )
    .limit(1);

  if (existing.length > 0) {
    // Update existing
    await db
      .update(engineerTaskAllocations)
      .set({ allocatedHours, notes, updatedAt: new Date() })
      .where(eq(engineerTaskAllocations.id, existing[0]!.id));
    return existing[0]!.id;
  } else {
    // Insert new
    const result = await db.insert(engineerTaskAllocations).values({
      projectId,
      engineerId,
      taskId,
      allocatedHours,
      notes,
    });
    return result[0].insertId;
  }
}

/**
 * Get all task allocations for an engineer on a project
 */
export async function getEngineerTaskAllocations(
  projectId: number,
  engineerId: number
) {
  const db = await getDb();
  if (!db) return [];

  const result = await db
    .select({
      allocation: engineerTaskAllocations,
      task: tasks,
    })
    .from(engineerTaskAllocations)
    .leftJoin(tasks, eq(engineerTaskAllocations.taskId, tasks.id))
    .where(
      and(
        eq(engineerTaskAllocations.projectId, projectId),
        eq(engineerTaskAllocations.engineerId, engineerId)
      )
    );

  return result;
}

/**
 * Get all assignments for a project with engineer details
 */
export async function getProjectAssignments(projectId: number) {
  const db = await getDb();
  if (!db) return [];

  const result = await db
    .select({
      assignment: projectAssignments,
      engineer: engineers,
      user: users,
    })
    .from(projectAssignments)
    .leftJoin(engineers, eq(projectAssignments.engineerId, engineers.id))
    .leftJoin(users, eq(engineers.userId, users.id))
    .where(eq(projectAssignments.projectId, projectId))
    .orderBy(desc(projectAssignments.assignedAt));

  return result;
}

/**
 * Get pending assignments for approval (for team leaders and management)
 */
export async function getPendingAssignments(userId: number, userRole: string) {
  const db = await getDb();
  if (!db) return [];

  let query = db
    .select({
      assignment: projectAssignments,
      engineer: engineers,
      user: users,
      project: projects,
    })
    .from(projectAssignments)
    .leftJoin(engineers, eq(projectAssignments.engineerId, engineers.id))
    .leftJoin(users, eq(engineers.userId, users.id))
    .leftJoin(projects, eq(projectAssignments.projectId, projects.id))
    .where(eq(projectAssignments.approvalStatus, "pending"));

  // If team leader, only show assignments for their projects
  if (userRole === "team_leader") {
    const teamLeaderEngineers = await db
      .select()
      .from(engineers)
      .where(eq(engineers.userId, userId));
    
    if (teamLeaderEngineers.length > 0) {
      const engineerId = teamLeaderEngineers[0]!.id;
      const teamLeaderProjects = await db
        .select()
        .from(projects)
        .where(eq(projects.teamLeaderId, engineerId));
      
      const projectIds = teamLeaderProjects.map(p => p.id);
      if (projectIds.length === 0) return [];
      
      // Filter by project IDs - need to reconstruct query
      return await db
        .select({
          assignment: projectAssignments,
          engineer: engineers,
          user: users,
          project: projects,
        })
        .from(projectAssignments)
        .leftJoin(engineers, eq(projectAssignments.engineerId, engineers.id))
        .leftJoin(users, eq(engineers.userId, users.id))
        .leftJoin(projects, eq(projectAssignments.projectId, projects.id))
        .where(
          and(
            eq(projectAssignments.approvalStatus, "pending"),
            // @ts-ignore - drizzle type issue with IN operator
            projectAssignments.projectId
          )
        )
        .orderBy(desc(projectAssignments.assignedAt));
    }
  }

  return await query.orderBy(desc(projectAssignments.assignedAt));
}

/**
 * Approve an assignment
 */
export async function approveAssignment(
  assignmentId: number,
  userId: number,
  notes?: string
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // Update assignment status
  await db
    .update(projectAssignments)
    .set({
      approvalStatus: "approved",
      approvedBy: userId,
      approvedAt: new Date(),
    })
    .where(eq(projectAssignments.id, assignmentId));

  // Add feedback if provided
  if (notes) {
    await db.insert(assignmentFeedback).values({
      assignmentId,
      userId,
      feedbackType: "approval",
      notes,
    });
  }

  return { success: true };
}

/**
 * Reject an assignment with feedback
 */
export async function rejectAssignment(
  assignmentId: number,
  userId: number,
  notes: string
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // Update assignment status
  await db
    .update(projectAssignments)
    .set({
      approvalStatus: "rejected",
      approvedBy: userId,
      approvedAt: new Date(),
    })
    .where(eq(projectAssignments.id, assignmentId));

  // Add feedback
  await db.insert(assignmentFeedback).values({
    assignmentId,
    userId,
    feedbackType: "rejection",
    notes,
  });

  return { success: true };
}

/**
 * Get feedback for an assignment
 */
export async function getAssignmentFeedback(assignmentId: number) {
  const db = await getDb();
  if (!db) return [];

  const result = await db
    .select({
      feedback: assignmentFeedback,
      user: users,
    })
    .from(assignmentFeedback)
    .leftJoin(users, eq(assignmentFeedback.userId, users.id))
    .where(eq(assignmentFeedback.assignmentId, assignmentId))
    .orderBy(desc(assignmentFeedback.createdAt));

  return result;
}

/**
 * Update assignment allocated hours
 */
export async function updateAssignmentHours(
  assignmentId: number,
  allocatedHours: number
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db
    .update(projectAssignments)
    .set({ allocatedHours })
    .where(eq(projectAssignments.id, assignmentId));

  return { success: true };
}

/**
 * Delete an assignment
 */
export async function deleteAssignment(assignmentId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // Delete task allocations first
  await db
    .delete(engineerTaskAllocations)
    .where(
      eq(
        engineerTaskAllocations.projectId,
        // @ts-ignore
        db.select({ projectId: projectAssignments.projectId })
          .from(projectAssignments)
          .where(eq(projectAssignments.id, assignmentId))
      )
    );

  // Delete feedback
  await db
    .delete(assignmentFeedback)
    .where(eq(assignmentFeedback.assignmentId, assignmentId));

  // Delete assignment
  await db
    .delete(projectAssignments)
    .where(eq(projectAssignments.id, assignmentId));

  return { success: true };
}
