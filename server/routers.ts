import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { timesheets, timesheetEntries } from "../drizzle/schema";
import * as db from "./db";
import { getDb } from "./db";
import { users } from "../drizzle/schema";
import { eq } from "drizzle-orm";
import { getPermissions, type UserRole } from "./permissions";

// Admin-only procedure
const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== "admin") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Admin access required" });
  }
  return next({ ctx });
});

export const appRouter = router({
  system: systemRouter,

  // User Management (Admin only)
  users: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      if (ctx.user.role !== "admin") {
        throw new TRPCError({ code: "FORBIDDEN", message: "Only admins can list users" });
      }
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database not available" });
      return await db.select().from(users);
    }),

    updateRole: protectedProcedure
      .input(
        z.object({
          userId: z.number(),
          role: z.enum(["admin", "executive", "project_manager", "engineer"]),
        })
      )
      .mutation(async ({ ctx, input }) => {
        if (ctx.user.role !== "admin") {
          throw new TRPCError({ code: "FORBIDDEN", message: "Only admins can update user roles" });
        }
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database not available" });
        
        await db.update(users)
          .set({ role: input.role })
          .where(eq(users.id, input.userId));
        
        return { success: true };
      }),

    getPermissions: protectedProcedure.query(({ ctx }) => {
      return getPermissions(ctx.user.role as UserRole);
    }),
  }),
  
  // Executive Dashboard
  dashboard: router({
    timeTracking: protectedProcedure
      .input(z.object({
        period: z.enum(["week", "month", "year"]).default("month"),
        startDate: z.string().optional(),
        endDate: z.string().optional(),
      }).optional())
      .query(async ({ ctx, input }) => {
        // Check permissions
        const permissions = getPermissions(ctx.user.role as UserRole);
        if (!permissions.canViewExecutiveDashboard) {
          throw new TRPCError({ 
            code: "FORBIDDEN", 
            message: "You don't have permission to view dashboards" 
          });
        }

        const dbConn = await getDb();
        if (!dbConn) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database not available" });

        const period = input?.period || "month";
        const now = new Date();
        
        // Calculate date ranges based on period
        let currentStart: Date, currentEnd: Date, previousStart: Date, previousEnd: Date;
        
        if (period === "week") {
          // Current week (Monday to Sunday)
          currentEnd = new Date(now);
          currentStart = new Date(now);
          currentStart.setDate(now.getDate() - now.getDay() + 1); // Monday
          
          // Previous week
          previousEnd = new Date(currentStart);
          previousEnd.setDate(previousEnd.getDate() - 1);
          previousStart = new Date(previousEnd);
          previousStart.setDate(previousEnd.getDate() - 6);
        } else if (period === "month") {
          // Current month
          currentStart = new Date(now.getFullYear(), now.getMonth(), 1);
          currentEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
          
          // Previous month
          previousStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
          previousEnd = new Date(now.getFullYear(), now.getMonth(), 0);
        } else { // year
          // Current year
          currentStart = new Date(now.getFullYear(), 0, 1);
          currentEnd = new Date(now.getFullYear(), 11, 31);
          
          // Previous year
          previousStart = new Date(now.getFullYear() - 1, 0, 1);
          previousEnd = new Date(now.getFullYear() - 1, 11, 31);
        }

        // Get all data
        const [allProjects, allEngineers, allTimesheets, allTasks] = await Promise.all([
          db.getAllProjects(),
          db.getAllEngineers(),
          db.getAllTimesheets(),
          db.getAllTasks(),
        ]);

        // Helper to check if date is in range
        const isInRange = (date: Date, start: Date, end: Date) => {
          return date >= start && date <= end;
        };

        // Calculate current period metrics
        let currentTotalHours = 0;
        let currentBillableHours = 0;
        let currentRevenue = 0;
        const currentProjectHours = new Map<number, number>();
        const currentDepartmentHours = new Map<string, number>();
        const currentWeeklyData: { week: string; hours: number; billable: number }[] = [];
        
        // Calculate previous period metrics for comparison
        let previousTotalHours = 0;
        let previousBillableHours = 0;
        let previousRevenue = 0;

        for (const ts of allTimesheets) {
          const weekStart = new Date(ts.timesheet.weekStartDate);
          const timesheetData = await db.getTimesheetWithEntries(ts.timesheet.id);
          if (!timesheetData) continue;
          
          const engineer = allEngineers.find(e => e.engineer.id === ts.timesheet.engineerId);
          const hourlyRate = engineer?.engineer.hourlyRate || 0;
          
          for (const entryData of timesheetData.entries) {
            const entry = entryData.entry;
            const isBillable = entryData.task?.taskType === "Billable";
            const revenue = isBillable ? entry.hours * hourlyRate : 0;
            
            // Current period
            if (isInRange(weekStart, currentStart, currentEnd)) {
              currentTotalHours += entry.hours;
              if (isBillable) currentBillableHours += entry.hours;
              currentRevenue += revenue;
              
              // By project
              if (entry.projectId) {
                const current = currentProjectHours.get(entry.projectId) || 0;
                currentProjectHours.set(entry.projectId, current + entry.hours);
              }
              
              // By department
              if (engineer) {
                const dept = engineer.engineer.department;
                const current = currentDepartmentHours.get(dept) || 0;
                currentDepartmentHours.set(dept, current + entry.hours);
              }
            }
            
            // Previous period
            if (isInRange(weekStart, previousStart, previousEnd)) {
              previousTotalHours += entry.hours;
              if (isBillable) previousBillableHours += entry.hours;
              previousRevenue += revenue;
            }
          }
        }

        // Build project distribution
        const projectDistribution = Array.from(currentProjectHours.entries()).map(([projectId, hours]) => {
          const project = allProjects.find(p => p.project.id === projectId);
          return {
            projectId,
            projectCode: project?.project.projectCode || "Unknown",
            projectName: project?.project.projectName || "Unknown",
            hours,
            percentage: currentTotalHours > 0 ? (hours / currentTotalHours) * 100 : 0,
          };
        }).sort((a, b) => b.hours - a.hours);

        // Build department distribution
        const departmentDistribution = Array.from(currentDepartmentHours.entries()).map(([department, hours]) => ({
          department,
          hours,
          percentage: currentTotalHours > 0 ? (hours / currentTotalHours) * 100 : 0,
        })).sort((a, b) => b.hours - a.hours);

        // Calculate trends
        const hoursTrend = previousTotalHours > 0 
          ? ((currentTotalHours - previousTotalHours) / previousTotalHours) * 100 
          : 0;
        const revenueTrend = previousRevenue > 0 
          ? ((currentRevenue - previousRevenue) / previousRevenue) * 100 
          : 0;
        const utilizationRate = currentTotalHours > 0 
          ? (currentBillableHours / currentTotalHours) * 100 
          : 0;
        const previousUtilizationRate = previousTotalHours > 0 
          ? (previousBillableHours / previousTotalHours) * 100 
          : 0;

        return {
          period,
          currentPeriod: {
            start: currentStart.toISOString(),
            end: currentEnd.toISOString(),
            totalHours: currentTotalHours,
            billableHours: currentBillableHours,
            nonBillableHours: currentTotalHours - currentBillableHours,
            revenue: currentRevenue,
            utilizationRate,
            avgHoursPerDay: currentTotalHours / Math.ceil((currentEnd.getTime() - currentStart.getTime()) / (1000 * 60 * 60 * 24)),
          },
          previousPeriod: {
            totalHours: previousTotalHours,
            billableHours: previousBillableHours,
            revenue: previousRevenue,
            utilizationRate: previousUtilizationRate,
          },
          trends: {
            hoursTrend,
            revenueTrend,
            utilizationTrend: utilizationRate - previousUtilizationRate,
          },
          projectDistribution,
          departmentDistribution,
        };
      }),

    resourceAllocation: protectedProcedure
      .input(z.object({
        startDate: z.string().optional(),
        endDate: z.string().optional(),
        compareWithPrevious: z.boolean().optional(),
      }).optional())
      .query(async ({ ctx, input }) => {
      // Check permissions
      const permissions = getPermissions(ctx.user.role as UserRole);
      if (!permissions.canViewResourceAllocation) {
        throw new TRPCError({ 
          code: "FORBIDDEN", 
          message: "You don't have permission to view resource allocation" 
        });
      }

      const dbConn = await getDb();
      if (!dbConn) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database not available" });

      // Parse date range or use current month as default
      const now = new Date();
      const startDate = input?.startDate ? new Date(input.startDate) : new Date(now.getFullYear(), now.getMonth(), 1);
      const endDate = input?.endDate ? new Date(input.endDate) : new Date(now.getFullYear(), now.getMonth() + 1, 0);

      // Get all data with optimized single JOIN query
      const [allProjects, allEngineers, aggregatedEntries] = await Promise.all([
        db.getAllProjects(),
        db.getAllEngineers(),
        db.getTimesheetEntriesAggregated(startDate, endDate),
      ]);

      // Build engineer utilization map from aggregated data
      const engineerDataMap = new Map<number, {
        totalHours: number;
        billableHours: number;
        projectsWorkedOn: Set<number>;
      }>();

      // Build project allocation map from aggregated data
      const projectDataMap = new Map<number, Map<number, number>>();

      // Single pass through aggregated entries to populate both maps
      for (const entry of aggregatedEntries) {
        const engineerId = entry.engineerId;
        const hours = entry.entryHours || 0;
        const projectId = entry.entryProjectId;
        const isBillable = entry.taskType === "Billable";

        // Update engineer data
        if (!engineerDataMap.has(engineerId)) {
          engineerDataMap.set(engineerId, {
            totalHours: 0,
            billableHours: 0,
            projectsWorkedOn: new Set(),
          });
        }
        const engineerData = engineerDataMap.get(engineerId)!;
        engineerData.totalHours += hours;
        if (isBillable) {
          engineerData.billableHours += hours;
        }
        if (projectId) {
          engineerData.projectsWorkedOn.add(projectId);
        }

        // Update project allocation data
        if (projectId) {
          if (!projectDataMap.has(projectId)) {
            projectDataMap.set(projectId, new Map());
          }
          const projectEngineers = projectDataMap.get(projectId)!;
          const currentHours = projectEngineers.get(engineerId) || 0;
          projectEngineers.set(engineerId, currentHours + hours);
        }
      }

      // Calculate engineer utilization from aggregated data
      const engineerUtilization = allEngineers.map(({ engineer, user }) => {
        const data = engineerDataMap.get(engineer.id) || {
          totalHours: 0,
          billableHours: 0,
          projectsWorkedOn: new Set(),
        };

        const utilizationRate = data.totalHours > 0 ? (data.billableHours / data.totalHours) * 100 : 0;
        const availableHours = 160 - data.totalHours; // Assuming 160 hours/month capacity
        const capacityUsed = data.totalHours > 0 ? (data.totalHours / 160) * 100 : 0;

        return {
          engineerId: engineer.id,
          engineerName: user?.name || "Unknown",
          employeeCode: engineer.employeeCode,
          department: engineer.department,
          position: engineer.position,
          totalHours: data.totalHours,
          billableHours: data.billableHours,
          utilizationRate,
          availableHours,
          capacityUsed,
          projectCount: data.projectsWorkedOn.size,
          isActive: engineer.isActive,
        };
      });

      // Calculate project allocation matrix from aggregated data
      const allocationMatrix = allProjects.map(({ project, teamLeader, teamLeaderUser }) => {
        const projectEngineers = projectDataMap.get(project.id) || new Map();

        const engineerAllocations = Array.from(projectEngineers.entries()).map(([engineerId, hours]) => {
          const engineer = allEngineers.find(e => e.engineer.id === engineerId);
          return {
            engineerId,
            engineerName: engineer?.user?.name || "Unknown",
            hours,
          };
        });

        return {
          projectId: project.id,
          projectCode: project.projectCode,
          projectName: project.projectName,
          teamLeaderName: teamLeaderUser?.name || "Unassigned",
          status: project.status,
          totalHours: Array.from(projectEngineers.values()).reduce((sum, h) => sum + h, 0),
          engineerCount: projectEngineers.size,
          engineers: engineerAllocations,
        };
      });

      // Summary KPIs
      const totalEngineers = allEngineers.length;
      const activeEngineers = allEngineers.filter(e => e.engineer.isActive).length;
      const totalCapacity = activeEngineers * 160; // 160 hours/month per engineer
      const totalAllocated = engineerUtilization.reduce((sum, e) => sum + e.totalHours, 0);
      const avgUtilization = engineerUtilization.length > 0 
        ? engineerUtilization.reduce((sum, e) => sum + e.utilizationRate, 0) / engineerUtilization.length 
        : 0;
      const overallocatedEngineers = engineerUtilization.filter(e => e.capacityUsed > 100).length;
      const underutilizedEngineers = engineerUtilization.filter(e => e.utilizationRate < 70).length;

      // Calculate previous period if comparison is requested
      let comparison = null;
      if (input?.compareWithPrevious) {
        const { calculatePreviousPeriod, calculatePercentageChange } = await import('./dateUtils');
        const previousPeriod = calculatePreviousPeriod(startDate, endDate);
        
        // Calculate previous period metrics
        let prevTotalAllocated = 0;
        let prevBillableHours = 0;
        const prevActiveEngineers = new Set<number>();
        
        // Get aggregated entries for previous period
        const previousAggregatedEntries = await db.getTimesheetEntriesAggregated(
          previousPeriod.startDate,
          previousPeriod.endDate
        );
        
        // Calculate previous period metrics from aggregated data
        for (const entry of previousAggregatedEntries) {
          prevActiveEngineers.add(entry.engineerId);
          prevTotalAllocated += entry.entryHours || 0;
          if (entry.taskType === "Billable") {
            prevBillableHours += entry.entryHours || 0;
          }
        }
        
        const prevAvgUtilization = prevActiveEngineers.size > 0
          ? (prevBillableHours / (prevActiveEngineers.size * 160)) * 100
          : 0;
        
        comparison = {
          totalAllocated: {
            current: totalAllocated,
            previous: prevTotalAllocated,
            change: totalAllocated - prevTotalAllocated,
            percentageChange: calculatePercentageChange(totalAllocated, prevTotalAllocated),
          },
          avgUtilization: {
            current: avgUtilization,
            previous: prevAvgUtilization,
            change: avgUtilization - prevAvgUtilization,
            percentageChange: calculatePercentageChange(avgUtilization, prevAvgUtilization),
          },
          activeEngineers: {
            current: activeEngineers,
            previous: prevActiveEngineers.size,
            change: activeEngineers - prevActiveEngineers.size,
            percentageChange: calculatePercentageChange(activeEngineers, prevActiveEngineers.size),
          },
        };
      }

      return {
        summary: {
          totalEngineers,
          activeEngineers,
          totalCapacity,
          totalAllocated,
          availableCapacity: totalCapacity - totalAllocated,
          avgUtilization,
          overallocatedEngineers,
          underutilizedEngineers,
        },
        engineerUtilization: engineerUtilization.sort((a, b) => b.capacityUsed - a.capacityUsed),
        allocationMatrix: allocationMatrix.sort((a, b) => b.totalHours - a.totalHours),
        comparison,
      };
    }),

    executive: protectedProcedure.query(async ({ ctx }) => {
      // Check permissions
      const permissions = getPermissions(ctx.user.role as UserRole);
      if (!permissions.canViewExecutiveDashboard) {
        throw new TRPCError({ 
          code: "FORBIDDEN", 
          message: "You don't have permission to view the Executive Dashboard" 
        });
      }

      const dbConn = await getDb();
      if (!dbConn) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database not available" });

      // Get all data
      const [allProjects, allEngineers] = await Promise.all([
        db.getAllProjects(),
        db.getAllEngineers(),
      ]);

      // Get all timesheet data with joins to calculate costs
      const allTimesheets = await db.getAllTimesheets();
      
      // Calculate total hours from all timesheets
      let totalHours = 0;
      let billableHours = 0;
      let totalSheets = 0;
      const projectHoursMap = new Map<number, { hours: number; engineers: Set<number> }>();
      
      for (const ts of allTimesheets) {
        const timesheetData = await db.getTimesheetWithEntries(ts.timesheet.id);
        if (!timesheetData) continue;
        for (const entryData of timesheetData.entries) {
          const entry = entryData.entry;
          totalHours += entry.hours;
          if (entry.sheetName) totalSheets++;
          
          // Track project hours and engineers
          if (entry.projectId) {
            const existing = projectHoursMap.get(entry.projectId) || { hours: 0, engineers: new Set() };
            existing.hours += entry.hours;
            existing.engineers.add(ts.timesheet.engineerId);
            projectHoursMap.set(entry.projectId, existing);
          }
        }
      }

      // Calculate KPIs
      const totalProjects = allProjects.length;
      const activeProjects = allProjects.filter(p => p.project.status === "Active").length;
      const totalEngineers = allEngineers.length;
      const activeEngineers = allEngineers.filter(e => e.engineer.isActive).length;

      // Calculate total budget
      const totalBudget = allProjects.reduce((sum, p) => sum + (p.project.currentBudget || 0), 0);
      
      // Calculate total cost (hours * hourly rate)
      let totalCost = 0;
      for (const ts of allTimesheets) {
        const engineer = allEngineers.find(e => e.engineer.id === ts.timesheet.engineerId);
        const timesheetData = await db.getTimesheetWithEntries(ts.timesheet.id);
        if (!timesheetData) continue;
        const tsHours = timesheetData.entries.reduce((sum: number, e: any) => sum + e.hours, 0);
        totalCost += tsHours * (engineer?.engineer.hourlyRate || 0);
      }
      
      const totalRevenue = totalCost; // Revenue equals cost in this model
      const utilizationRate = totalHours > 0 ? (billableHours / totalHours) * 100 : 50; // Default 50%
      const avgProductivity = totalHours > 0 ? totalSheets / (totalHours / 8) : 0; // Sheets per day

      // Project status breakdown
      const projectsByStatus = {
        active: allProjects.filter(p => p.project.status === "Active").length,
        completed: allProjects.filter(p => p.project.status === "Completed").length,
        onHold: allProjects.filter(p => p.project.status === "On Hold").length,
        cancelled: allProjects.filter(p => p.project.status === "Cancelled").length,
      };

      // Budget health
      const budgetUtilization = totalBudget > 0 ? (totalRevenue / totalBudget) * 100 : 0;
      const profitMargin = totalRevenue > 0 ? ((totalRevenue - totalCost) / totalRevenue) * 100 : 0;

      // Project list with details
      const projectDetails = allProjects.map(({ project, teamLeader, teamLeaderUser }) => {
        const projectData = projectHoursMap.get(project.id) || { hours: 0, engineers: new Set() };
        const projectHours = projectData.hours;
        
        // Calculate project cost
        let projectCost = 0;
        for (const engineerId of Array.from(projectData.engineers)) {
          const engineer = allEngineers.find(e => e.engineer.id === engineerId);
          if (engineer) {
            // Get this engineer's hours on this project
            const engineerHours = projectHours / projectData.engineers.size; // Simplified
            projectCost += engineerHours * engineer.engineer.hourlyRate;
          }
        }
        
        const budgetVariance = (project.currentBudget || 0) - projectCost;
        const budgetVariancePercent = project.currentBudget ? (budgetVariance / project.currentBudget) * 100 : 0;
        
        return {
          ...project,
          teamLeaderName: teamLeaderUser?.name || "Unassigned",
          actualHours: projectHours,
          actualCost: projectCost,
          budgetVariance,
          budgetVariancePercent,
          engineerCount: projectData.engineers.size,
          completionPercent: project.currentBudget && projectCost ? (projectCost / project.currentBudget) * 100 : 0,
        };
      });

      return {
        kpis: {
          totalProjects,
          activeProjects,
          totalEngineers,
          activeEngineers,
          totalHours,
          totalCost,
          totalBudget,
          totalRevenue,
          utilizationRate,
          avgProductivity,
          budgetUtilization,
          profitMargin,
        },
        projectsByStatus,
        projects: projectDetails,
      };
    }),

    // Project Status Dashboard
    projectStatus: protectedProcedure
      .input(z.object({ 
        projectId: z.number(),
        startDate: z.string().optional(),
        endDate: z.string().optional(),
        compareWithPrevious: z.boolean().optional(),
      }))
      .query(async ({ ctx, input }) => {
        // Check permissions
        const permissions = getPermissions(ctx.user.role as UserRole);
        if (!permissions.canViewProjectStatusDashboard) {
          throw new TRPCError({ 
            code: "FORBIDDEN", 
            message: "You don't have permission to view project status" 
          });
        }

        const dbConn = await getDb();
        if (!dbConn) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database not available" });

        // Parse date range or use project dates as default
        const project = await db.getProjectById(input.projectId);
        if (!project) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Project not found' });
        }

        const now = new Date();
        const startDate = input.startDate ? new Date(input.startDate) : (project.project.startDate || new Date(now.getFullYear(), 0, 1));
        const endDate = input.endDate ? new Date(input.endDate) : (project.project.endDate || now);

        const allTimesheets = await db.getAllTimesheets();
        
        // Filter entries for this project and date range
        const projectTimesheets = [];
        for (const ts of allTimesheets) {
          // Filter by date range
          const weekStart = new Date(ts.timesheet.weekStartDate);
          if (weekStart < startDate || weekStart > endDate) continue;
          
          const tsData = await db.getTimesheetWithEntries(ts.timesheet.id);
          if (tsData && tsData.entries.some(e => e.entry.projectId === input.projectId)) {
            projectTimesheets.push(ts);
          }
        }

        let totalHours = 0;
        let billableHours = 0;
        const engineerMap = new Map<number, { hours: number; cost: number }>();
        const taskMap = new Map<number, number>();

        for (const ts of projectTimesheets) {
          const timesheetData = await db.getTimesheetWithEntries(ts.timesheet.id);
          if (!timesheetData) continue;

          const engineer = await db.getEngineerById(ts.timesheet.engineerId);
          const hourlyRate = engineer?.engineer.hourlyRate || 0;

          for (const entryData of timesheetData.entries) {
            const entry = entryData.entry;
            if (entry.projectId !== input.projectId) continue;

            totalHours += entry.hours;
            if (entryData.task?.taskType === "Billable") {
              billableHours += entry.hours;
            }

            // Track by engineer
            const engData = engineerMap.get(ts.timesheet.engineerId) || { hours: 0, cost: 0 };
            engData.hours += entry.hours;
            engData.cost += entry.hours * hourlyRate;
            engineerMap.set(ts.timesheet.engineerId, engData);

            // Track by task
            const taskHours = taskMap.get(entry.taskId) || 0;
            taskMap.set(entry.taskId, taskHours + entry.hours);
          }
        }

        // Build engineer allocation
        const engineers = [];
        for (const [engineerId, data] of Array.from(engineerMap.entries())) {
          const eng = await db.getEngineerById(engineerId);
          if (eng) {
            engineers.push({
              id: engineerId,
              employeeCode: eng.engineer.employeeCode,
              department: eng.engineer.department,
              position: eng.engineer.position,
              hours: data.hours,
              cost: data.cost,
              allocation: totalHours > 0 ? (data.hours / totalHours) * 100 : 0,
            });
          }
        }

        // Build task breakdown
        const tasks = [];
        for (const [taskId, hours] of Array.from(taskMap.entries())) {
          const allTasks = await db.getAllTasks();
          const task = allTasks.find(t => t.id === taskId);
          if (task) {
            tasks.push({
              taskName: task.taskName,
              category: task.category,
              taskType: task.taskType,
              hours,
              percentage: totalHours > 0 ? (hours / totalHours) * 100 : 0,
            });
          }
        }

        const totalCost = engineers.reduce((sum, e) => sum + e.cost, 0);
        const budgetVariance = project.project.currentBudget - totalCost;
        const budgetVariancePercent = project.project.currentBudget > 0 
          ? ((totalCost - project.project.currentBudget) / project.project.currentBudget) * 100 
          : 0;
        const utilizationRate = totalHours > 0 ? (billableHours / totalHours) * 100 : 0;

        // Calculate previous period if comparison is requested
        let comparison = null;
        if (input.compareWithPrevious) {
          const { calculatePreviousPeriod, calculatePercentageChange } = await import('./dateUtils');
          const previousPeriod = calculatePreviousPeriod(startDate, endDate);
          
          // Filter timesheets for previous period
          const prevProjectTimesheets = [];
          for (const ts of allTimesheets) {
            const weekStart = new Date(ts.timesheet.weekStartDate);
            if (weekStart < previousPeriod.startDate || weekStart > previousPeriod.endDate) continue;
            
            const tsData = await db.getTimesheetWithEntries(ts.timesheet.id);
            if (tsData && tsData.entries.some(e => e.entry.projectId === input.projectId)) {
              prevProjectTimesheets.push(ts);
            }
          }
          
          // Calculate previous period metrics
          let prevTotalHours = 0;
          let prevBillableHours = 0;
          let prevTotalCost = 0;
          
          for (const ts of prevProjectTimesheets) {
            const timesheetData = await db.getTimesheetWithEntries(ts.timesheet.id);
            if (!timesheetData) continue;
            
            const engineer = await db.getEngineerById(ts.timesheet.engineerId);
            const hourlyRate = engineer?.engineer.hourlyRate || 0;
            
            for (const entryData of timesheetData.entries) {
              if (entryData.entry.projectId === input.projectId) {
                prevTotalHours += entryData.entry.hours;
                prevTotalCost += entryData.entry.hours * hourlyRate;
                
                if (entryData.task?.taskType === "Billable") {
                  prevBillableHours += entryData.entry.hours;
                }
              }
            }
          }
          
          const prevUtilizationRate = prevTotalHours > 0 ? (prevBillableHours / prevTotalHours) * 100 : 0;
          
          comparison = {
            totalHours: {
              current: totalHours,
              previous: prevTotalHours,
              change: totalHours - prevTotalHours,
              percentageChange: calculatePercentageChange(totalHours, prevTotalHours),
            },
            billableHours: {
              current: billableHours,
              previous: prevBillableHours,
              change: billableHours - prevBillableHours,
              percentageChange: calculatePercentageChange(billableHours, prevBillableHours),
            },
            totalCost: {
              current: totalCost,
              previous: prevTotalCost,
              change: totalCost - prevTotalCost,
              percentageChange: calculatePercentageChange(totalCost, prevTotalCost),
            },
            utilizationRate: {
              current: utilizationRate,
              previous: prevUtilizationRate,
              change: utilizationRate - prevUtilizationRate,
              percentageChange: calculatePercentageChange(utilizationRate, prevUtilizationRate),
            },
          };
        }

        return {
          project: {
            id: project.project.id,
            projectCode: project.project.projectCode,
            projectName: project.project.projectName,
            status: project.project.status,
            department: project.project.department,
            clientName: project.project.clientName,
            teamLeaderId: project.project.teamLeaderId,
            isFinalized: project.project.isFinalized,
          },
          kpis: {
            totalHours,
            billableHours,
            nonBillableHours: totalHours - billableHours,
            totalCost,
            originalBudget: project.project.originalBudget,
            currentBudget: project.project.currentBudget,
            budgetVariance,
            budgetVariancePercent,
            completionPercent: project.project.currentBudget > 0 
              ? (totalCost / project.project.currentBudget) * 100 
              : 0,
            engineerCount: engineers.length,
            utilizationRate,
          },
          engineers: engineers.sort((a, b) => b.hours - a.hours),
          tasks: tasks.sort((a, b) => b.hours - a.hours),
          comparison,
        };
      }),

    // Waste Time Analysis Dashboard
    wasteTimeAnalysis: protectedProcedure
      .input(z.object({
        startDate: z.string().optional(),
        endDate: z.string().optional(),
        compareWithPrevious: z.boolean().optional(),
      }).optional())
      .query(async ({ ctx, input }) => {
      // Check permissions
      const permissions = getPermissions(ctx.user.role as UserRole);
      if (!permissions.canViewWasteTimeAnalysis) {
        throw new TRPCError({ 
          code: "FORBIDDEN", 
          message: "You don't have permission to view waste time analysis" 
        });
      }

      const dbConn = await getDb();
      if (!dbConn) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database not available" });

      // Parse date range or use current month as default
      const now = new Date();
      const startDate = input?.startDate ? new Date(input.startDate) : new Date(now.getFullYear(), now.getMonth(), 1);
      const endDate = input?.endDate ? new Date(input.endDate) : new Date(now.getFullYear(), now.getMonth() + 1, 0);

      const allTimesheets = await db.getAllTimesheets();
      const allTasks = await db.getAllTasks();
      
      // Define waste categories (non-billable task types)
      const wasteCategories = ["Leave", "Administrative", "Non-Billable"];
      
      let totalWasteHours = 0;
      let totalWasteCost = 0;
      const categoryMap = new Map<string, { hours: number; cost: number }>();
      const engineerMap = new Map<number, { hours: number; cost: number; name: string; employeeCode: string; department: string }>();
      const taskCategoryMap = new Map<string, { hours: number; cost: number }>();

      for (const ts of allTimesheets) {
        // Only count approved timesheets
        if (ts.timesheet.status !== "Approved") continue;
        
        // Filter by date range
        const weekStart = new Date(ts.timesheet.weekStartDate);
        if (weekStart < startDate || weekStart > endDate) continue;

        const timesheetData = await db.getTimesheetWithEntries(ts.timesheet.id);
        if (!timesheetData) continue;

        const engineer = await db.getEngineerById(ts.timesheet.engineerId);
        const hourlyRate = engineer?.engineer.hourlyRate || 0;

        for (const entryData of timesheetData.entries) {
          const entry = entryData.entry;
          const task = entryData.task;

          if (!task) continue;

          // Check if task is waste (non-billable)
          if (wasteCategories.includes(task.taskType)) {
            totalWasteHours += entry.hours;
            const cost = entry.hours * hourlyRate;
            totalWasteCost += cost;

            // Track by task type
            const typeData = categoryMap.get(task.taskType) || { hours: 0, cost: 0 };
            typeData.hours += entry.hours;
            typeData.cost += cost;
            categoryMap.set(task.taskType, typeData);

            // Track by task category
            const catData = taskCategoryMap.get(task.category) || { hours: 0, cost: 0 };
            catData.hours += entry.hours;
            catData.cost += cost;
            taskCategoryMap.set(task.category, catData);

            // Track by engineer
            const engData = engineerMap.get(ts.timesheet.engineerId) || { 
              hours: 0, 
              cost: 0,
              name: engineer?.user?.name || "Unknown",
              employeeCode: engineer?.engineer.employeeCode || "N/A",
              department: engineer?.engineer.department || "Unknown"
            };
            engData.hours += entry.hours;
            engData.cost += cost;
            engineerMap.set(ts.timesheet.engineerId, engData);
          }
        }
      }

      // Build category breakdown
      const categories = [];
      for (const [type, data] of Array.from(categoryMap.entries())) {
        categories.push({
          category: type,
          hours: data.hours,
          cost: data.cost,
          percentage: totalWasteHours > 0 ? (data.hours / totalWasteHours) * 100 : 0,
        });
      }

      // Build task category breakdown
      const taskCategories = [];
      for (const [category, data] of Array.from(taskCategoryMap.entries())) {
        taskCategories.push({
          category,
          hours: data.hours,
          cost: data.cost,
          percentage: totalWasteHours > 0 ? (data.hours / totalWasteHours) * 100 : 0,
        });
      }

      // Build engineer breakdown
      const engineers = [];
      for (const [engineerId, data] of Array.from(engineerMap.entries())) {
        engineers.push({
          id: engineerId,
          name: data.name,
          employeeCode: data.employeeCode,
          department: data.department,
          wasteHours: data.hours,
          wasteCost: data.cost,
          percentage: totalWasteHours > 0 ? (data.hours / totalWasteHours) * 100 : 0,
        });
      }

      const affectedEngineers = engineers.length;
      const avgWastePerEngineer = affectedEngineers > 0 ? totalWasteHours / affectedEngineers : 0;

      // Calculate previous period if comparison is requested
      let comparison = null;
      if (input?.compareWithPrevious) {
        const { calculatePreviousPeriod, calculatePercentageChange } = await import('./dateUtils');
        const previousPeriod = calculatePreviousPeriod(startDate, endDate);
        
        // Calculate previous period waste metrics
        let prevTotalWasteHours = 0;
        let prevTotalWasteCost = 0;
        const prevAffectedEngineers = new Set<number>();
        
        for (const ts of allTimesheets) {
          if (ts.timesheet.status !== "Approved") continue;
          
          const weekStart = new Date(ts.timesheet.weekStartDate);
          if (weekStart < previousPeriod.startDate || weekStart > previousPeriod.endDate) continue;
          
          const timesheetData = await db.getTimesheetWithEntries(ts.timesheet.id);
          if (!timesheetData) continue;
          
          const engineer = await db.getEngineerById(ts.timesheet.engineerId);
          const hourlyRate = engineer?.engineer.hourlyRate || 0;
          
          for (const entryData of timesheetData.entries) {
            const task = entryData.task;
            if (task && wasteCategories.includes(task.taskType)) {
              const hours = entryData.entry.hours;
              const cost = hours * hourlyRate;
              prevTotalWasteHours += hours;
              prevTotalWasteCost += cost;
              prevAffectedEngineers.add(ts.timesheet.engineerId);
            }
          }
        }
        
        const prevAvgWastePerEngineer = prevAffectedEngineers.size > 0 
          ? prevTotalWasteHours / prevAffectedEngineers.size 
          : 0;
        
        comparison = {
          totalWasteHours: {
            current: totalWasteHours,
            previous: prevTotalWasteHours,
            change: totalWasteHours - prevTotalWasteHours,
            percentageChange: calculatePercentageChange(totalWasteHours, prevTotalWasteHours),
          },
          totalWasteCost: {
            current: totalWasteCost,
            previous: prevTotalWasteCost,
            change: totalWasteCost - prevTotalWasteCost,
            percentageChange: calculatePercentageChange(totalWasteCost, prevTotalWasteCost),
          },
          affectedEngineers: {
            current: affectedEngineers,
            previous: prevAffectedEngineers.size,
            change: affectedEngineers - prevAffectedEngineers.size,
            percentageChange: calculatePercentageChange(affectedEngineers, prevAffectedEngineers.size),
          },
          avgWastePerEngineer: {
            current: avgWastePerEngineer,
            previous: prevAvgWastePerEngineer,
            change: avgWastePerEngineer - prevAvgWastePerEngineer,
            percentageChange: calculatePercentageChange(avgWastePerEngineer, prevAvgWastePerEngineer),
          },
        };
      }

      return {
        kpis: {
          totalWasteHours,
          totalWasteCost,
          affectedEngineers,
          avgWastePerEngineer,
        },
        categories: categories.sort((a, b) => b.hours - a.hours),
        taskCategories: taskCategories.sort((a, b) => b.hours - a.hours),
        engineers: engineers.sort((a, b) => b.wasteHours - a.wasteHours),
        comparison,
      };
    }),

    // Project Budget Analysis
    projectBudget: protectedProcedure
      .input(z.object({
        projectId: z.number(),
        startDate: z.string().optional(),
        endDate: z.string().optional(),
      }))
      .query(async ({ ctx, input }) => {
        const permissions = getPermissions(ctx.user.role as UserRole);
        if (!permissions.canViewProjects && !permissions.canViewExecutiveDashboard) {
          throw new TRPCError({ 
            code: "FORBIDDEN", 
            message: "You don't have permission to view project budgets" 
          });
        }

        const budgetDb = await import("./db-budget");
        const startDate = input.startDate ? new Date(input.startDate) : undefined;
        const endDate = input.endDate ? new Date(input.endDate) : undefined;

        const summary = await budgetDb.getProjectBudgetSummary(
          input.projectId,
          startDate,
          endDate
        );

        const taskVariances = await budgetDb.getProjectTaskVarianceAnalysis(
          input.projectId,
          startDate,
          endDate
        );

        return {
          summary,
          taskVariances,
        };
      }),

    allProjectsBudget: protectedProcedure
      .input(z.object({
        startDate: z.string().optional(),
        endDate: z.string().optional(),
      }))
      .query(async ({ ctx, input }) => {
        const permissions = getPermissions(ctx.user.role as UserRole);
        if (!permissions.canViewExecutiveDashboard) {
          throw new TRPCError({ 
            code: "FORBIDDEN", 
            message: "You don't have permission to view all projects budget" 
          });
        }

        const budgetDb = await import("./db-budget");
        const startDate = input.startDate ? new Date(input.startDate) : undefined;
        const endDate = input.endDate ? new Date(input.endDate) : undefined;

        const summaries = await budgetDb.getAllProjectsBudgetSummary(startDate, endDate);

        // Calculate aggregated statistics
        const totalBudgeted = summaries.reduce((sum, s) => sum + (s?.budgetedHours || 0), 0);
        const totalActual = summaries.reduce((sum, s) => sum + (s?.actualHours || 0), 0);
        const onTrack = summaries.filter(s => s?.status === "on-track").length;
        const atRisk = summaries.filter(s => s?.status === "at-risk").length;
        const overBudget = summaries.filter(s => s?.status === "over-budget").length;

        return {
          summary: {
            totalProjects: summaries.length,
            totalBudgetedHours: totalBudgeted,
            totalActualHours: totalActual,
            totalVariance: totalActual - totalBudgeted,
            totalVariancePercentage: totalBudgeted > 0 ? ((totalActual - totalBudgeted) / totalBudgeted) * 100 : 0,
            onTrackCount: onTrack,
            atRiskCount: atRisk,
            overBudgetCount: overBudget,
          },
          projects: summaries,
        };
      }),

    // Sheet Production Tracking
    sheetProduction: protectedProcedure
      .input(z.object({
        projectId: z.number().optional(),
        engineerId: z.number().optional(),
        startDate: z.date().optional(),
        endDate: z.date().optional(),
        sheetName: z.string().optional(),
      }))
      .query(async ({ ctx, input }) => {
        const permissions = getPermissions(ctx.user.role as UserRole);
        if (!permissions.canViewResourceAllocation) {
          throw new TRPCError({ code: "FORBIDDEN", message: "Access denied" });
        }

        const sheetProductionDb = await import("./db-sheet-production");
        const sheets = await sheetProductionDb.getSheetProductionSummary(input);
        const stats = await sheetProductionDb.getSheetProductionStats(input);
        const trends = await sheetProductionDb.getSheetProductionTrends(input, "week");

        return {
          sheets,
          stats,
          trends,
        };
      }),

    // Overtime Tracking
    overtime: router({
      engineerSummary: protectedProcedure
        .input(z.object({
          engineerId: z.number(),
          startDate: z.date().optional(),
          endDate: z.date().optional(),
        }))
        .query(async ({ ctx, input }) => {
          const overtimeDb = await import("./db-overtime");
          return await overtimeDb.getEngineerOvertimeSummary(
            input.engineerId,
            input.startDate,
            input.endDate
          );
        }),

      allEngineers: protectedProcedure
        .input(z.object({
          startDate: z.date().optional(),
          endDate: z.date().optional(),
        }))
        .query(async ({ ctx, input }) => {
          const permissions = getPermissions(ctx.user.role as UserRole);
          if (!permissions.canViewResourceAllocation) {
            throw new TRPCError({ code: "FORBIDDEN", message: "Access denied" });
          }

          const overtimeDb = await import("./db-overtime");
          return await overtimeDb.getAllEngineersOvertimeSummary(
            input.startDate,
            input.endDate
          );
        }),

      projectHoursByDepartment: protectedProcedure
        .input(z.object({
          projectId: z.number(),
          startDate: z.date().optional(),
          endDate: z.date().optional(),
        }))
        .query(async ({ ctx, input }) => {
          const overtimeDb = await import("./db-overtime");
          return await overtimeDb.getProjectHoursByDepartment(
            input.projectId,
            input.startDate,
            input.endDate
          );
        }),

      projectHoursByTask: protectedProcedure
        .input(z.object({
          projectId: z.number(),
          startDate: z.date().optional(),
          endDate: z.date().optional(),
        }))
        .query(async ({ ctx, input }) => {
          const overtimeDb = await import("./db-overtime");
          return await overtimeDb.getProjectHoursByTask(
            input.projectId,
            input.startDate,
            input.endDate
          );
        }),

      projectTotalHours: protectedProcedure
        .input(z.object({
          projectId: z.number(),
          startDate: z.date().optional(),
          endDate: z.date().optional(),
        }))
        .query(async ({ ctx, input }) => {
          const overtimeDb = await import("./db-overtime");
          return await overtimeDb.getProjectTotalHours(
            input.projectId,
            input.startDate,
            input.endDate
          );
        }),
    }),
  }),

  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  // Engineer Management
  engineers: router({
    // Admin procedure to create engineer profile for a user
    createProfile: protectedProcedure
      .input(
        z.object({
          userId: z.number(),
          employeeCode: z.string(),
          department: z.enum(["Structural", "Mechanical", "Electrical", "Architectural", "Civil"]),
          position: z.enum(["Junior", "Senior", "Team Leader"]),
          hourlyRate: z.number().positive(),
          sheetProductionsYTD: z.number().min(0).optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        // Only admins can create profiles
        if (ctx.user.role !== "admin") {
          throw new TRPCError({ code: "FORBIDDEN", message: "Only admins can create engineer profiles" });
        }

        return await db.createEngineer(input);
      }),

    list: protectedProcedure.query(async () => {
      return await db.getAllEngineers();
    }),
    
    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return await db.getEngineerById(input.id);
      }),

    update: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          data: z.object({
            department: z.enum(["Structural", "Mechanical", "Electrical", "Architectural", "Civil"]).optional(),
            position: z.enum(["Junior", "Senior", "Team Leader"]).optional(),
            hourlyRate: z.number().positive().optional(),
            sheetProductionsYTD: z.number().min(0).optional(),
            isActive: z.boolean().optional(),
          }),
        })
      )
      .mutation(async ({ ctx, input }) => {
        // Only admins can update profiles
        if (ctx.user.role !== "admin") {
          throw new TRPCError({ code: "FORBIDDEN", message: "Only admins can update engineer profiles" });
        }

        await db.updateEngineer(input.id, input.data);
        return { success: true } as const;
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        // Only admins can delete profiles
        if (ctx.user.role !== "admin") {
          throw new TRPCError({ code: "FORBIDDEN", message: "Only admins can delete engineer profiles" });
        }

        await db.deleteEngineer(input.id);
        return { success: true } as const;
      }),
    
    getMyProfile: protectedProcedure.query(async ({ ctx }) => {
      return await db.getEngineerByUserId(ctx.user.id);
    }),
  }),

  // Project Management
  projects: router({
    list: protectedProcedure.query(async () => {
      return await db.getAllProjects();
    }),
    
    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return await db.getProjectById(input.id);
      }),
    
    getByCode: protectedProcedure
      .input(z.object({ code: z.string() }))
      .query(async ({ input }) => {
        return await db.getProjectByCode(input.code);
      }),
    
    create: adminProcedure
      .input(z.object({
        projectCode: z.string(),
        projectName: z.string(),
        clientName: z.string().optional(),
        teamLeaderId: z.number(),
        department: z.enum(["Structural", "Mechanical", "Electrical", "Civil", "Architectural"]),
        originalBudget: z.number(),
        currentBudget: z.number(),
        startDate: z.date().optional(),
        endDate: z.date().optional(),
      }))
      .mutation(async ({ input }) => {
        return await db.createProject(input);
      }),
    
    update: adminProcedure
      .input(z.object({
        id: z.number(),
        data: z.object({
          projectName: z.string().optional(),
          clientName: z.string().optional(),
          teamLeaderId: z.number().optional(),
          department: z.enum(["Structural", "Mechanical", "Electrical", "Civil", "Architectural"]).optional(),
          originalBudget: z.number().optional(),
          currentBudget: z.number().optional(),
          budgetedHours: z.number().optional(),
          status: z.enum(["Active", "On Hold", "Completed", "Cancelled"]).optional(),
          startDate: z.date().optional(),
          endDate: z.date().optional(),
          finalizationDate: z.date().optional(),
          isFinalized: z.boolean().optional(),
        }),
      }))
      .mutation(async ({ input }) => {
        await db.updateProject(input.id, input.data);
        return { success: true };
      }),
    
    finalize: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.updateProject(input.id, {
          isFinalized: true,
          finalizationDate: new Date(),
          status: "Completed",
        });
        return { success: true };
      }),
    
    getAssignments: protectedProcedure
      .input(z.object({ projectId: z.number() }))
      .query(async ({ input }) => {
        return await db.getProjectAssignments(input.projectId);
      }),
    
    assignEngineer: adminProcedure
      .input(z.object({
        projectId: z.number(),
        engineerId: z.number(),
        role: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        return await db.assignEngineerToProject(input.projectId, input.engineerId, input.role);
      }),
    
    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteProject(input.id);
        return { success: true };
      }),

    // Budget Management
    getTaskBudgets: protectedProcedure
      .input(z.object({ projectId: z.number() }))
      .query(async ({ input }) => {
        const budgetDb = await import("./db-budget");
        return await budgetDb.getProjectTaskBudgets(input.projectId);
      }),

    setTaskBudget: adminProcedure
      .input(z.object({
        projectId: z.number(),
        taskId: z.number(),
        budgetedHours: z.number().positive(),
        notes: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        const budgetDb = await import("./db-budget");
        await budgetDb.upsertProjectTaskBudget(
          input.projectId,
          input.taskId,
          input.budgetedHours,
          input.notes
        );
        return { success: true };
      }),
  }),

  // Engineer Assignment Management
  assignments: router({    
    // Get all assignments for a project
    getByProject: protectedProcedure
      .input(z.object({ projectId: z.number() }))
      .query(async ({ input }) => {
        const dbAssignments = await import("./db-assignments");
        return await dbAssignments.getProjectAssignments(input.projectId);
      }),
    
    // Assign engineers to a project
    bulkAssign: protectedProcedure
      .input(z.object({
        projectId: z.number(),
        assignments: z.array(z.object({
          engineerId: z.number(),
          allocatedHours: z.number(),
          role: z.string().optional(),
        })),
      }))
      .mutation(async ({ input }) => {
        const dbAssignments = await import("./db-assignments");
        return await dbAssignments.bulkAssignEngineers(input.projectId, input.assignments);
      }),
    
    // Update assignment hours
    updateHours: protectedProcedure
      .input(z.object({
        assignmentId: z.number(),
        allocatedHours: z.number(),
      }))
      .mutation(async ({ input }) => {
        const dbAssignments = await import("./db-assignments");
        return await dbAssignments.updateAssignmentHours(input.assignmentId, input.allocatedHours);
      }),
    
    // Delete assignment
    delete: protectedProcedure
      .input(z.object({ assignmentId: z.number() }))
      .mutation(async ({ input }) => {
        const dbAssignments = await import("./db-assignments");
        return await dbAssignments.deleteAssignment(input.assignmentId);
      }),
    
    // Get task allocations for an engineer on a project
    getTaskAllocations: protectedProcedure
      .input(z.object({
        projectId: z.number(),
        engineerId: z.number(),
      }))
      .query(async ({ input }) => {
        const dbAssignments = await import("./db-assignments");
        return await dbAssignments.getEngineerTaskAllocations(input.projectId, input.engineerId);
      }),
    
    // Set task allocation
    setTaskAllocation: protectedProcedure
      .input(z.object({
        projectId: z.number(),
        engineerId: z.number(),
        taskId: z.number(),
        allocatedHours: z.number(),
        notes: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        const dbAssignments = await import("./db-assignments");
        return await dbAssignments.setEngineerTaskAllocation(
          input.projectId,
          input.engineerId,
          input.taskId,
          input.allocatedHours,
          input.notes
        );
      }),
    
    // Get pending assignments for approval
    getPending: protectedProcedure
      .query(async ({ ctx }) => {
        const dbAssignments = await import("./db-assignments");
        return await dbAssignments.getPendingAssignments(ctx.user.id, ctx.user.role);
      }),
    
    // Approve assignment
    approve: protectedProcedure
      .input(z.object({
        assignmentId: z.number(),
        notes: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const dbAssignments = await import("./db-assignments");
        return await dbAssignments.approveAssignment(input.assignmentId, ctx.user.id, input.notes);
      }),
    
    // Reject assignment
    reject: protectedProcedure
      .input(z.object({
        assignmentId: z.number(),
        notes: z.string(),
      }))
      .mutation(async ({ ctx, input }) => {
        const dbAssignments = await import("./db-assignments");
        return await dbAssignments.rejectAssignment(input.assignmentId, ctx.user.id, input.notes);
      }),
    
    // Get feedback for an assignment
    getFeedback: protectedProcedure
      .input(z.object({ assignmentId: z.number() }))
      .query(async ({ input }) => {
        const dbAssignments = await import("./db-assignments");
        return await dbAssignments.getAssignmentFeedback(input.assignmentId);
      }),
  }),

  // Task Management
  tasks: router({
    list: protectedProcedure.query(async () => {
      return await db.getAllTasks();
    }),
    
    getByCategory: protectedProcedure
      .input(z.object({ category: z.string() }))
      .query(async ({ input }) => {
        return await db.getTasksByCategory(input.category);
      }),
    
    create: adminProcedure
      .input(z.object({
        taskCode: z.string(),
        taskName: z.string(),
        category: z.enum(["Project Work", "Leave", "Permission", "Training", "Mission", "Administrative"]),
        taskType: z.enum(["Billable", "Non-Billable", "Leave", "Administrative"]),
        description: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        return await db.createTask(input);
      }),
    
    update: adminProcedure
      .input(z.object({
        id: z.number(),
        taskName: z.string().optional(),
        category: z.enum(["Project Work", "Leave", "Permission", "Training", "Mission", "Administrative"]).optional(),
        taskType: z.enum(["Billable", "Non-Billable", "Leave", "Administrative"]).optional(),
        description: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        return await db.updateTask(input.id, input);
      }),
    
    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        return await db.deleteTask(input.id);
      }),
  }),

  // Timesheet Management
  timesheets: router({
    myTimesheets: protectedProcedure
      .input(z.object({ limit: z.number().default(10) }))
      .query(async ({ ctx, input }) => {
        const engineer = await db.getEngineerByUserId(ctx.user.id);
        if (!engineer) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Engineer profile not found" });
        }
        return await db.getTimesheetsByEngineer(engineer.id, input.limit);
      }),
    
    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return await db.getTimesheetWithEntries(input.id);
      }),
    
    getByWeek: protectedProcedure
      .input(z.object({ weekStartDate: z.date() }))
      .query(async ({ ctx, input }) => {
        const engineer = await db.getEngineerByUserId(ctx.user.id);
        if (!engineer) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Engineer profile not found" });
        }
        return await db.getTimesheetByEngineerAndWeek(engineer.id, input.weekStartDate);
      }),
    
    create: protectedProcedure
      .input(z.object({
        weekStartDate: z.date(),
      }))
      .mutation(async ({ ctx, input }) => {
        const engineer = await db.getEngineerByUserId(ctx.user.id);
        if (!engineer) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Engineer profile not found" });
        }
        
        // Check if timesheet already exists for this week
        const existing = await db.getTimesheetByEngineerAndWeek(engineer.id, input.weekStartDate);
        if (existing) {
          throw new TRPCError({ code: "CONFLICT", message: "Timesheet already exists for this week" });
        }
        
        return await db.createTimesheet({
          engineerId: engineer.id,
          weekStartDate: input.weekStartDate,
          status: "Draft",
        });
      }),
    
    submit: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.updateTimesheet(input.id, {
          status: "Submitted",
          submittedAt: new Date(),
        });
        return { success: true };
      }),
    
    addEntry: protectedProcedure
      .input(z.object({
        timesheetId: z.number(),
        entryDate: z.date(),
        projectId: z.number().optional(),
        taskId: z.number(),
        taskDescription: z.string().optional(),
        hours: z.number().min(0).max(24),
        sheetName: z.string().optional(),
        lod: z.enum(["LOD 200", "LOD 300", "LOD 350", "LOD 400", "LOD 500"]).optional(),
        aim: z.enum(["AIM-Brief", "AIM-Concept", "AIM-Design", "AIM-Build", "AIM-Handover", "AIM-Operation"]).optional(),
        isPostFinalization: z.boolean().default(false),
        notes: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        // Check if project is finalized
        if (input.projectId) {
          const project = await db.getProjectById(input.projectId);
          if (project?.project.isFinalized) {
            input.isPostFinalization = true;
          }
        }
        
        const result = await db.createTimesheetEntry(input);
        
        // Update timesheet total hours
        const timesheet = await db.getTimesheetWithEntries(input.timesheetId);
        if (timesheet) {
          const totalHours = timesheet.entries.reduce((sum, e) => sum + e.entry.hours, 0);
          await db.updateTimesheet(input.timesheetId, { totalHours });
        }
        
        return result;
      }),
    
    updateEntry: protectedProcedure
      .input(z.object({
        id: z.number(),
        data: z.object({
          projectId: z.number().optional(),
          taskId: z.number().optional(),
          taskDescription: z.string().optional(),
          hours: z.number().min(0).max(24).optional(),
          sheetName: z.string().optional(),
          lod: z.enum(["LOD 200", "LOD 300", "LOD 350", "LOD 400", "LOD 500"]).optional(),
          aim: z.enum(["AIM-Brief", "AIM-Concept", "AIM-Design", "AIM-Build", "AIM-Handover", "AIM-Operation"]).optional(),
          notes: z.string().optional(),
        }),
      }))
      .mutation(async ({ input }) => {
        await db.updateTimesheetEntry(input.id, input.data);
        return { success: true };
      }),
    
    deleteEntry: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteTimesheetEntry(input.id);
        return { success: true };
      }),
    
    // Approval workflows
    pendingForTeamLeader: protectedProcedure.query(async ({ ctx }) => {
      const engineer = await db.getEngineerByUserId(ctx.user.id);
      if (!engineer || engineer.position !== "Team Leader") {
        throw new TRPCError({ code: "FORBIDDEN", message: "Team Leader access required" });
      }
      return await db.getPendingTimesheetsForTeamLeader(engineer.id);
    }),
    
    pendingForManagement: adminProcedure.query(async () => {
      return await db.getPendingTimesheetsForManagement();
    }),
    
    approveByTeamLeader: protectedProcedure
      .input(z.object({
        id: z.number(),
        comments: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const engineer = await db.getEngineerByUserId(ctx.user.id);
        if (!engineer || engineer.position !== "Team Leader") {
          throw new TRPCError({ code: "FORBIDDEN", message: "Team Leader access required" });
        }
        
        await db.updateTimesheet(input.id, {
          teamLeaderApproval: "Approved",
          teamLeaderApprovedBy: engineer.id,
          teamLeaderApprovedAt: new Date(),
          teamLeaderComments: input.comments,
        });
        return { success: true };
      }),
    
    rejectByTeamLeader: protectedProcedure
      .input(z.object({
        id: z.number(),
        comments: z.string(),
      }))
      .mutation(async ({ ctx, input }) => {
        const engineer = await db.getEngineerByUserId(ctx.user.id);
        if (!engineer || engineer.position !== "Team Leader") {
          throw new TRPCError({ code: "FORBIDDEN", message: "Team Leader access required" });
        }
        
        await db.updateTimesheet(input.id, {
          status: "Rejected",
          teamLeaderApproval: "Rejected",
          teamLeaderApprovedBy: engineer.id,
          teamLeaderApprovedAt: new Date(),
          teamLeaderComments: input.comments,
        });
        return { success: true };
      }),
    
    approveByManagement: adminProcedure
      .input(z.object({
        id: z.number(),
        comments: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        await db.updateTimesheet(input.id, {
          status: "Approved",
          managementApproval: "Approved",
          managementApprovedBy: ctx.user.id,
          managementApprovedAt: new Date(),
          managementComments: input.comments,
        });
        return { success: true };
      }),
    
    rejectByManagement: adminProcedure
      .input(z.object({
        id: z.number(),
        comments: z.string(),
      }))
      .mutation(async ({ ctx, input }) => {
        await db.updateTimesheet(input.id, {
          status: "Rejected",
          managementApproval: "Rejected",
          managementApprovedBy: ctx.user.id,
          managementApprovedAt: new Date(),
          managementComments: input.comments,
        });
        return { success: true };
      }),

    bulkApproveByTeamLeader: protectedProcedure
      .input(z.object({
        ids: z.array(z.number()),
        comments: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const engineer = await db.getEngineerByUserId(ctx.user.id);
        if (!engineer || engineer.position !== "Team Leader") {
          throw new TRPCError({ code: "FORBIDDEN", message: "Only Team Leaders can approve timesheets" });
        }

        let successCount = 0;
        let failCount = 0;
        const errors: string[] = [];

        for (const id of input.ids) {
          try {
            await db.updateTimesheet(id, {
              teamLeaderApproval: "Approved",
              teamLeaderApprovedBy: ctx.user.id,
              teamLeaderApprovedAt: new Date(),
              teamLeaderComments: input.comments,
            });
            successCount++;
          } catch (error) {
            failCount++;
            errors.push(`Timesheet ${id}: ${error instanceof Error ? error.message : "Unknown error"}`);
          }
        }

        return { 
          success: failCount === 0,
          successCount,
          failCount,
          errors: errors.length > 0 ? errors : undefined,
        };
      }),

    bulkApproveByManagement: adminProcedure
      .input(z.object({
        ids: z.array(z.number()),
        comments: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        let successCount = 0;
        let failCount = 0;
        const errors: string[] = [];

        for (const id of input.ids) {
          try {
            await db.updateTimesheet(id, {
              status: "Approved",
              managementApproval: "Approved",
              managementApprovedBy: ctx.user.id,
              managementApprovedAt: new Date(),
              managementComments: input.comments,
            });
            successCount++;
          } catch (error) {
            failCount++;
            errors.push(`Timesheet ${id}: ${error instanceof Error ? error.message : "Unknown error"}`);
          }
        }

        return { 
          success: failCount === 0,
          successCount,
          failCount,
          errors: errors.length > 0 ? errors : undefined,
        };
      }),
  }),

  // Variation Orders
  variationOrders: router({
    getByProject: protectedProcedure
      .input(z.object({ projectId: z.number() }))
      .query(async ({ input }) => {
        return await db.getVariationOrdersByProject(input.projectId);
      }),
    
    create: adminProcedure
      .input(z.object({
        projectId: z.number(),
        voNumber: z.string(),
        description: z.string(),
        reason: z.enum(["Scope Change", "Technical", "Regulatory", "Client Request", "Design Change", "Other"]),
        budgetImpact: z.number(),
        hoursImpact: z.number(),
      }))
      .mutation(async ({ input }) => {
        const result = await db.createVariationOrder(input);
        
        // Update project budget
        const project = await db.getProjectById(input.projectId);
        if (project) {
          const newBudget = project.project.currentBudget + input.budgetImpact;
          await db.updateProject(input.projectId, { currentBudget: newBudget });
        }
        
        return result;
      }),
  }),

  // Reference Data
  reference: router({
    lodAim: protectedProcedure.query(async () => {
      return await db.getLodAimReference();
    }),
  }),

  // Note: Dashboard router is defined earlier in the file (line 63)
  // Additional dashboard procedures like projectStatus and engineerPerformance
  // can be added to the dashboard router above
});

export type AppRouter = typeof appRouter;
