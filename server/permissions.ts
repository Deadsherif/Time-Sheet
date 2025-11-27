/**
 * Role-Based Access Control (RBAC) System
 * 
 * This file defines permissions for each role in the system.
 */

export type UserRole = "admin" | "executive" | "project_manager" | "engineer";

export interface Permission {
  // Timesheet permissions
  canViewOwnTimesheets: boolean;
  canViewAllTimesheets: boolean;
  canCreateTimesheets: boolean;
  canEditOwnTimesheets: boolean;
  canEditAllTimesheets: boolean;
  canDeleteTimesheets: boolean;
  canApproveTimesheetsAsTeamLeader: boolean;
  canApproveTimesheetsAsManagement: boolean;
  
  // Project permissions
  canViewProjects: boolean;
  canCreateProjects: boolean;
  canEditProjects: boolean;
  canDeleteProjects: boolean;
  canFinalizeProjects: boolean;
  canManageProjectBudgets: boolean;
  canAssignEngineersToProjects: boolean;
  
  // Engineer permissions
  canViewAllEngineers: boolean;
  canViewOwnProfile: boolean;
  canCreateEngineerProfiles: boolean;
  canEditEngineerProfiles: boolean;
  canViewEngineerPerformance: boolean;
  
  // Task permissions
  canViewTasks: boolean;
  canCreateTasks: boolean;
  canEditTasks: boolean;
  canDeleteTasks: boolean;
  
  // Dashboard permissions
  canViewExecutiveDashboard: boolean;
  canViewProjectStatusDashboard: boolean;
  canViewResourceAllocationDashboard: boolean;
  canViewResourceAllocation: boolean;
  canViewWasteTimeAnalysis: boolean;
  canViewTimeTrackingDashboard: boolean;
  
  // Variation Order permissions
  canViewVariationOrders: boolean;
  canCreateVariationOrders: boolean;
  canApproveVariationOrders: boolean;
  
  // User management permissions
  canManageUsers: boolean;
  canAssignRoles: boolean;
}

/**
 * Permission definitions for each role
 */
export const ROLE_PERMISSIONS: Record<UserRole, Permission> = {
  /**
   * ADMIN - Full system access
   * Can manage everything including users and roles
   */
  admin: {
    canViewOwnTimesheets: true,
    canViewAllTimesheets: true,
    canCreateTimesheets: true,
    canEditOwnTimesheets: true,
    canEditAllTimesheets: true,
    canDeleteTimesheets: true,
    canApproveTimesheetsAsTeamLeader: true,
    canApproveTimesheetsAsManagement: true,
    
    canViewProjects: true,
    canCreateProjects: true,
    canEditProjects: true,
    canDeleteProjects: true,
    canFinalizeProjects: true,
    canManageProjectBudgets: true,
    canAssignEngineersToProjects: true,
    
    canViewAllEngineers: true,
    canViewOwnProfile: true,
    canCreateEngineerProfiles: true,
    canEditEngineerProfiles: true,
    canViewEngineerPerformance: true,
    
    canViewTasks: true,
    canCreateTasks: true,
    canEditTasks: true,
    canDeleteTasks: true,
    
    canViewExecutiveDashboard: true,
    canViewProjectStatusDashboard: true,
    canViewResourceAllocationDashboard: true,
    canViewResourceAllocation: true,
    canViewWasteTimeAnalysis: true,
    canViewTimeTrackingDashboard: true,
    
    canViewVariationOrders: true,
    canCreateVariationOrders: true,
    canApproveVariationOrders: true,
    
    canManageUsers: true,
    canAssignRoles: true,
  },

  /**
   * EXECUTIVE - High-level management and oversight
   * Can view all dashboards, approve major decisions, but doesn't do day-to-day work
   */
  executive: {
    canViewOwnTimesheets: false,
    canViewAllTimesheets: true,
    canCreateTimesheets: false,
    canEditOwnTimesheets: false,
    canEditAllTimesheets: false,
    canDeleteTimesheets: false,
    canApproveTimesheetsAsTeamLeader: false,
    canApproveTimesheetsAsManagement: true,
    
    canViewProjects: true,
    canCreateProjects: true,
    canEditProjects: true,
    canDeleteProjects: true,
    canFinalizeProjects: true,
    canManageProjectBudgets: true,
    canAssignEngineersToProjects: true,
    
    canViewAllEngineers: true,
    canViewOwnProfile: true,
    canCreateEngineerProfiles: false,
    canEditEngineerProfiles: false,
    canViewEngineerPerformance: true,
    
    canViewTasks: true,
    canCreateTasks: false,
    canEditTasks: false,
    canDeleteTasks: false,
    
    canViewExecutiveDashboard: true,
    canViewProjectStatusDashboard: true,
    canViewResourceAllocationDashboard: true,
    canViewResourceAllocation: true,
    canViewWasteTimeAnalysis: true,
    canViewTimeTrackingDashboard: true,
    
    canViewVariationOrders: true,
    canCreateVariationOrders: true,
    canApproveVariationOrders: true,
    
    canManageUsers: false,
    canAssignRoles: false,
  },

  /**
   * PROJECT_MANAGER - Manages projects and teams
   * Can approve timesheets, manage projects, assign engineers, view performance
   */
  project_manager: {
    canViewOwnTimesheets: true,
    canViewAllTimesheets: true,
    canCreateTimesheets: true,
    canEditOwnTimesheets: true,
    canEditAllTimesheets: false,
    canDeleteTimesheets: false,
    canApproveTimesheetsAsTeamLeader: true,
    canApproveTimesheetsAsManagement: false,
    
    canViewProjects: true,
    canCreateProjects: true,
    canEditProjects: true,
    canDeleteProjects: false,
    canFinalizeProjects: true,
    canManageProjectBudgets: true,
    canAssignEngineersToProjects: true,
    
    canViewAllEngineers: true,
    canViewOwnProfile: true,
    canCreateEngineerProfiles: false,
    canEditEngineerProfiles: false,
    canViewEngineerPerformance: true,
    
    canViewTasks: true,
    canCreateTasks: true,
    canEditTasks: true,
    canDeleteTasks: false,
    
    canViewExecutiveDashboard: false,
    canViewProjectStatusDashboard: true,
    canViewResourceAllocationDashboard: true,
    canViewResourceAllocation: true,
    canViewWasteTimeAnalysis: true,
    canViewTimeTrackingDashboard: true,
    
    canViewVariationOrders: true,
    canCreateVariationOrders: true,
    canApproveVariationOrders: false,
    
    canManageUsers: false,
    canAssignRoles: false,
  },

  /**
   * ENGINEER - Individual contributor
   * Can manage own timesheets, view assigned projects, limited dashboard access
   */
  engineer: {
    canViewOwnTimesheets: true,
    canViewAllTimesheets: false,
    canCreateTimesheets: true,
    canEditOwnTimesheets: true,
    canEditAllTimesheets: false,
    canDeleteTimesheets: false,
    canApproveTimesheetsAsTeamLeader: false,
    canApproveTimesheetsAsManagement: false,
    
    canViewProjects: true,
    canCreateProjects: false,
    canEditProjects: false,
    canDeleteProjects: false,
    canFinalizeProjects: false,
    canManageProjectBudgets: false,
    canAssignEngineersToProjects: false,
    
    canViewAllEngineers: true,
    canViewOwnProfile: true,
    canCreateEngineerProfiles: false,
    canEditEngineerProfiles: false,
    canViewEngineerPerformance: false,
    
    canViewTasks: true,
    canCreateTasks: false,
    canEditTasks: false,
    canDeleteTasks: false,
    
    canViewExecutiveDashboard: false,
    canViewProjectStatusDashboard: false,
    canViewResourceAllocationDashboard: false,
    canViewResourceAllocation: false,
    canViewWasteTimeAnalysis: false,
    canViewTimeTrackingDashboard: false,
    
    canViewVariationOrders: true,
    canCreateVariationOrders: false,
    canApproveVariationOrders: false,
    
    canManageUsers: false,
    canAssignRoles: false,
  },
};

/**
 * Get permissions for a specific role
 */
export function getPermissions(role: UserRole): Permission {
  return ROLE_PERMISSIONS[role];
}

/**
 * Check if a role has a specific permission
 */
export function hasPermission(role: UserRole, permission: keyof Permission): boolean {
  return ROLE_PERMISSIONS[role][permission];
}

/**
 * Get human-readable role name
 */
export function getRoleName(role: UserRole): string {
  const roleNames: Record<UserRole, string> = {
    admin: "Administrator",
    executive: "Executive",
    project_manager: "Project Manager",
    engineer: "Engineer",
  };
  return roleNames[role];
}

/**
 * Get role description
 */
export function getRoleDescription(role: UserRole): string {
  const descriptions: Record<UserRole, string> = {
    admin: "Full system access with user management capabilities",
    executive: "High-level management with dashboard access and approval authority",
    project_manager: "Project and team management with timesheet approval",
    engineer: "Individual contributor with timesheet and project access",
  };
  return descriptions[role];
}
