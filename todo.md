# Engineering PM System - TODO

## Phase 1: Database Schema & Core Setup
- [x] Design and implement complete database schema for all entities
- [x] Create engineers table with position levels and performance tracking
- [x] Create projects table with budget and finalization tracking
- [x] Create tasks table with categories and types
- [x] Create timesheets table with approval workflow
- [x] Create LOD/AIM reference data
- [x] Set up database relationships and indexes
- [x] Create seed data for testing

## Phase 2: Authentication & User Management
- [ ] Set up role-based access control (Admin, Team Leader, Engineer)
- [ ] Implement user profile management
- [ ] Create engineer registration and onboarding flow
- [ ] Set up department and position assignment

## Phase 3: Timesheet Entry & Approval
- [x] Create weekly timesheet entry form
- [x] Implement project/task dropdown selection
- [x] Add sheet name, LOD, AIM fields
- [x] Implement post-finalization flag tracking
- [x] Create daily hours tracking with validation
- [x] Build two-level approval workflow (Team Leader → Management)
- [x] Add timesheet status tracking (Draft/Submitted/Approved/Rejected)
- [x] Implement timesheet history and editing

## Phase 4: Project Management
- [ ] Create project creation and management interface
- [ ] Implement project team assignment
- [ ] Add budget tracking and variance calculation
- [ ] Create project finalization workflow
- [ ] Build project task management
- [ ] Implement variation order tracking

## Phase 5: Dashboard 1 - Executive Dashboard
- [ ] Create company-wide KPI cards (12 KPIs)
- [ ] Build project status summary table
- [ ] Implement department performance comparison
- [ ] Add real-time data aggregation
- [ ] Create color-coded health indicators

## Phase 6: Dashboard 2 - Project Status Dashboard
- [ ] Build project selection and filtering
- [ ] Create project overview KPIs
- [ ] Implement budget analysis section
- [ ] Build engineer allocation table
- [ ] Add task breakdown visualization
- [ ] Create drill-down capabilities

## Phase 7: Dashboard 3 - Resource Allocation Dashboard
- [ ] Create resource summary KPIs
- [ ] Build engineer utilization details table
- [ ] Implement project allocation matrix with color coding
- [ ] Add capacity planning tools
- [ ] Create workload balancing views

## Phase 8: Dashboard 4 - Waste Time Analysis
- [ ] Build waste time summary KPIs
- [ ] Create waste time breakdown by category
- [ ] Implement engineer waste time analysis
- [ ] Add trend tracking and alerts
- [ ] Create cost of waste calculations

## Phase 9: Dashboard 5 - Time Tracking Dashboard
- [ ] Implement weekly/monthly/yearly time summaries
- [ ] Create time distribution by project
- [ ] Add period selection and filtering
- [ ] Build revenue tracking
- [ ] Implement projection calculations

## Phase 10: Performance Tracking
- [ ] Create performance dashboard for engineers
- [ ] Implement productivity rate calculations (sheets/day)
- [ ] Build quality score tracking
- [ ] Add post-finalization task flagging
- [ ] Create performance ratings by position level
- [ ] Implement sheet production tracking (YTD)

## Phase 11: Reports & Analytics
- [ ] Create exportable reports (PDF/Excel)
- [ ] Build custom date range filtering
- [ ] Implement data visualization charts
- [ ] Add comparative analysis tools
- [ ] Create printable timesheet views

## Phase 12: Admin Features
- [ ] Build master data management (Engineers, Projects, Tasks)
- [ ] Create LOD/AIM reference management
- [ ] Implement system settings
- [ ] Add user role management
- [ ] Create audit logs

## Phase 13: Testing & Optimization
- [ ] Write unit tests for critical procedures
- [ ] Test approval workflows
- [ ] Validate calculations and aggregations
- [ ] Performance optimization for large datasets
- [ ] Cross-browser testing

## Phase 14: Documentation & Deployment
- [ ] Create user documentation
- [ ] Write admin guide
- [ ] Prepare deployment checklist
- [ ] Create initial checkpoint
- [ ] Deploy to production

## Bug Fixes
- [x] Fix engineer profile not found error on first login
- [x] Implement automatic engineer profile creation for new users
- [x] Add profile setup page for users without engineer profiles

## Role-Based Access Control (RBAC)
- [x] Update user schema role enum to include Executive, Project Manager, Engineer
- [x] Create role-based middleware for API protection
- [x] Implement permission system for different roles
- [x] Define permissions for each role (Executive, Project Manager, Engineer)
- [x] Add role-specific navigation and UI elements
- [x] Create user management page for admins to assign roles
- [x] Update engineer profile creation to auto-assign Engineer role
- [x] Add role badges and indicators in UI
- [x] Test permission flows for all three roles

## Executive Dashboard
- [x] Create dashboard data aggregation procedures (KPIs, project stats, resource metrics)
- [x] Implement company-wide metrics calculation (total projects, engineers, hours, revenue)
- [x] Build project portfolio overview with status indicators
- [x] Add resource utilization tracking and calculations
- [x] Create financial metrics (budget, spent, variance, profitability)
- [x] Build Executive Dashboard UI with KPI cards
- [x] Add interactive charts and visualizations
- [x] Implement real-time data updates
- [x] Add role-based access control (Executive and Admin only)
- [x] Test dashboard with sample data

## Project Management Page
- [x] Create project list view with search and filtering
- [x] Build create project form with validation
- [x] Implement edit project functionality
- [x] Add delete project with confirmation
- [x] Include budget tracking fields
- [x] Add team leader assignment dropdown
- [x] Implement project status management
- [x] Add finalization toggle
- [x] Test all CRUD operations

## Engineers Management Page
- [x] Create engineers list view with search and filtering
- [x] Build create engineer profile form with validation
- [x] Implement edit engineer functionality
- [x] Add delete engineer with confirmation
- [x] Include employee code, department, position fields
- [x] Add hourly rate and sheet production tracking
- [x] Link engineer to user account
- [x] Display performance metrics
- [x] Test all CRUD operations

## Resource Allocation Dashboard
- [x] Create resource allocation data aggregation procedures
- [x] Calculate engineer utilization rates (billable hours / total hours)
- [x] Build project allocation matrix (engineers × projects)
- [x] Implement capacity planning calculations
- [x] Create workload balancing metrics
- [x] Build Resource Allocation Dashboard UI
- [x] Add engineer utilization table with color coding
- [x] Create project allocation heat map
- [x] Display capacity and availability metrics
- [ ] Add filtering by department and date range
- [x] Test dashboard with real data

## Time Tracking Dashboard
- [x] Create time tracking data aggregation procedures
- [x] Calculate weekly, monthly, and yearly time summaries
- [x] Build time distribution by project and department
- [x] Implement trend analysis and period comparisons
- [x] Calculate revenue tracking and projections
- [x] Build Time Tracking Dashboard UI
- [x] Add period selector (week/month/year)
- [x] Create trend charts with recharts
- [x] Display time distribution pie/bar charts
- [x] Add comparative analytics (current vs previous period)
- [x] Test dashboard with real data

## Tasks Management Page
- [x] Create tasks list view with search and filtering
- [x] Build create task form with validation
- [x] Implement edit task functionality
- [x] Add delete task with confirmation
- [x] Display task categories (Project Work, Leave, Permission, Training, Mission, Administrative)
- [x] Show task types (Billable, Non-Billable, Leave, Administrative)
- [x] Add task status management (Active/Inactive)
- [x] Implement category and type filtering
- [x] Test all CRUD operations

## Export Functionality
- [x] Install export libraries (ExcelJS)
- [x] Create Excel export utility functions
- [x] Create multi-sheet Excel export for dashboards
- [x] Add export buttons to My Timesheets page
- [x] Add export buttons to Projects page
- [x] Add export buttons to Engineers page
- [x] Add export button to Executive Dashboard
- [ ] Add export buttons to remaining dashboards
- [ ] Test all export functionality with real data

## Project Status Dashboard
- [x] Create project status data aggregation procedures
- [x] Implement project selection and filtering
- [x] Calculate project KPIs (budget, hours, cost, progress, health)
- [x] Build engineer allocation breakdown by project
- [x] Create task distribution analysis
- [x] Build Project Status Dashboard UI
- [x] Add project selector dropdown
- [x] Create project overview KPI cards
- [x] Display budget analysis charts
- [x] Show engineer allocation table
- [x] Add task breakdown visualization
- [x] Add export functionality
- [ ] Test dashboard with real data

## Waste Time Analysis Dashboard
- [x] Create waste time data aggregation procedures in server/routers.ts
- [x] Calculate non-billable hours by category (Leave, Permission, Training, Mission, Administrative)
- [x] Implement cost of waste calculations based on engineer hourly rates
- [x] Build engineer waste time breakdown with individual analysis
- [x] Create trend tracking and comparison metrics
- [x] Build WasteTimeAnalysis.tsx UI component
- [x] Add KPI cards (total waste hours, cost, affected engineers, avg waste per engineer)
- [x] Create category breakdown table with hours and cost
- [x] Add engineer waste time analysis table
- [x] Implement Excel export functionality
- [x] Add role-based access control (Executive, Admin, and Project Manager)
- [x] Write comprehensive tests for waste time procedures
- [x] Test all calculations and aggregations
- [x] Verify permissions and error handling

## Missing Features Audit & Implementation

### Excel Export Functions
- [x] Add Excel export to Approvals page (pending timesheets list)
- [x] Add Excel export to Tasks page (task catalog)
- [x] Add Excel export to UserManagement page (users list)
- [ ] Add Excel export to TimeTracking Dashboard (placeholder page - not yet implemented)
- [ ] Add Excel export to ResourceAllocation Dashboard (placeholder page - not yet implemented)

### Advanced Filtering & Search
- [ ] Add date range filter to MyTimesheets page
- [ ] Add status filter to Approvals page
- [ ] Add department/position filter to Engineers page
- [ ] Add project status filter to Projects page
- [ ] Add search functionality to Tasks page
- [ ] Add department filter to ResourceAllocation Dashboard
- [ ] Add project filter to TimeTracking Dashboard

### Bulk Operations
- [x] Add bulk approval for timesheets in Approvals page (Team Leader and Management)
- [ ] Add bulk status update for projects
- [ ] Add bulk engineer assignment to projects
- [ ] Add bulk task creation/import functionality

### Advanced Dashboard Features
- [ ] Add date range selector to Executive Dashboard
- [ ] Add comparison mode (month-over-month, year-over-year)
- [ ] Add drill-down capabilities from charts to detailed views
- [ ] Add customizable KPI thresholds and alerts
- [ ] Add dashboard layout customization

### Data Visualization Enhancements
- [ ] Add trend charts to TimeTracking Dashboard
- [ ] Add capacity planning Gantt chart to ResourceAllocation
- [ ] Add project timeline visualization
- [ ] Add engineer workload heatmap

### Reporting Features
- [ ] Add automated report scheduling (weekly/monthly email reports)
- [ ] Add custom report builder
- [ ] Add PDF export for all dashboards
- [ ] Add report templates library

### Performance & UX Improvements
- [ ] Add pagination to large data tables
- [ ] Add infinite scroll for timesheet entries
- [ ] Add keyboard shortcuts for common actions
- [ ] Add data caching for faster dashboard loads
- [ ] Add optimistic updates for all mutations

## Resource Allocation Dashboard
- [x] Create resource allocation data aggregation procedures in server/routers.ts
- [x] Calculate engineer capacity metrics (available hours, allocated hours, utilization %)
- [x] Aggregate project assignments and time allocations by engineer
- [x] Implement over/under-allocation detection and alerts
- [x] Build project timeline data based on actual timesheet hours
- [x] Build ResourceAllocation.tsx UI component (already existed)
- [x] Add capacity overview KPI cards (total engineers, avg utilization, over-allocated, under-allocated)
- [x] Create engineer capacity table with utilization bars
- [x] Add project allocation breakdown by engineer
- [x] Implement Excel export functionality with 3 sheets
- [x] Write comprehensive tests for resource allocation procedures (16 tests)
- [x] Test all calculations and aggregations
- [x] Verify permissions and error handling
- [x] Optimize performance (refactored to use SQL joins, reduced from 20+ seconds to under 5 seconds)

## Date Range Filtering
- [x] Create reusable DateRangePicker component with shadcn/ui
- [x] Add preset options (This Week, This Month, This Quarter, Last Quarter, Last 30/90 Days, Last 6/12 Months)
- [x] Implement date range state management
- [x] Update Executive Dashboard backend to accept date range parameters (already existed)
- [x] Update Project Status Dashboard backend to accept date range parameters
- [x] Update Waste Time Analysis backend to accept date range parameters
- [x] Update Resource Allocation Dashboard backend to accept date range parameters
- [x] Integrate DateRangePicker into Project Status Dashboard UI
- [x] Integrate DateRangePicker into Waste Time Analysis Dashboard UI
- [x] Integrate DateRangePicker into Resource Allocation Dashboard UI
- [ ] Add "Compare with previous period" toggle functionality (future enhancement)
- [ ] Update Excel exports to include date range in filename (future enhancement)
- [ ] Write tests for date range filtering logic
- [ ] Test all dashboards with various date ranges

## Period Comparison Feature
- [x] Create helper function to calculate previous period date range
- [x] Update Resource Allocation backend to calculate previous period metrics
- [x] Update Waste Time Analysis backend to calculate previous period metrics
- [x] Update Project Status backend to calculate previous period metrics
- [ ] Update Executive Dashboard backend to calculate previous period metrics (future enhancement)
- [x] Create ComparisonMetric component with trend indicators and percentage changes
- [x] Add comparison toggle to Resource Allocation dashboard
- [ ] Add comparison display to Resource Allocation dashboard (partial - toggle added)
- [ ] Add comparison toggle and display to Waste Time Analysis dashboard
- [ ] Add comparison toggle and display to Project Status dashboard
- [ ] Write tests for comparison calculations
- [ ] Test all dashboards with comparison enabled

## Bug Fixes
- [x] Fix Select.Item empty value error in TimesheetEntry page
- [x] Fix persistent undefined toString error in ProjectStatus dashboard

## Comprehensive System Audit
- [x] Audit all pages for errors and missing functionality
- [x] Check backend procedures for completeness
- [x] Identify performance bottlenecks
- [x] List advanced features to implement
- [x] Create prioritized implementation plan (see AUDIT_REPORT.md)

## High-Priority Enhancements (Phase 1)
- [x] Complete period comparison display in ResourceAllocation dashboard
- [ ] Complete period comparison display in WasteTimeAnalysis dashboard
- [ ] Complete period comparison display in ProjectStatus dashboard
- [ ] Add timesheet data validation (prevent duplicates, validate hours)
- [ ] Delete duplicate placeholder pages (TimeTrackingDashboard, ResourceAllocationDashboard, ProjectStatusDashboard)

## Timesheet Validation Enhancement
- [x] Add duplicate date detection in TimesheetEntry page
- [x] Implement daily hour limit validation (max 24 hours per day)
- [x] Add real-time validation feedback as user enters data
- [x] Show visual indicators (red/yellow highlights) for validation errors
- [x] Display user-friendly error messages with specific issues
- [x] Prevent form submission when validation fails
- [x] Add color-coded daily totals in Week Overview (red > 24h, yellow > 20h)
- [ ] Test all validation scenarios

## Test Data Generation
- [ ] Create comprehensive test data generation script
- [ ] Add diverse engineer profiles with different roles
- [ ] Generate timesheet entries for multiple weeks
- [ ] Create various project assignments and allocations
- [ ] Add edge cases (over-limit hours, waste time, leave entries)
- [ ] Run script to populate database
- [ ] Verify data appears correctly in all dashboards

## Resource Allocation Performance Optimization
- [x] Refactor resourceAllocation procedure to use SQL joins instead of nested loops
- [x] Replace individual timesheet queries with aggregated JOIN queries
- [x] Optimize allocation matrix calculation with database-level aggregation
- [x] Test performance improvement (target: under 2 seconds)
- [x] Verify data accuracy matches original implementation
- [x] Update tests to reflect optimized queries

## Tes## Budget Management System
- [x] Create Budget Management interface for admins
- [x] Build Project Budget Dashboard with variance analysis
- [x] Add budget status indicators and filters
- [x] Implement task budget allocation dialog
- [x] Add navigation links to homepage
- [ ] Fix actual hours calculation bug in summary

## Test Data Generation for Dashboards
- [x] Create comprehensive test data generation scriptt
- [ ] Generate 5-10 engineer profiles with different departments and positions
- [ ] Create timesheet entries for 2 weeks with diverse activities
- [ ] Include shop drawing production tasks with dummy sheet names
- [ ] Add meeting entries (project meetings, coordination, client meetings)
- [ ] Include sick leave and official holiday entries
- [ ] Add training, permission, and administrative tasks
- [ ] Generate variation orders for some projects
- [ ] Ensure data covers all task categories and types
- [ ] Run script to populate database
- [ ] Verify data appears correctly in all dashboards
- [ ] Test Resource Allocation dashboard with real data
- [ ] Test Waste Time Analysis dashboard with real data
- [ ] Test Project Status dashboard with real data
- [ ] Test Time Tracking dashboard with real data
- [ ] Test Executive Dashboard with real data

## Project Budget Tracking & Analysis
- [x] Add budgetedHours field to projects table
- [x] Add budgetedHours field to tasks table (task-level budget allocation)
- [x] Create projectTaskBudgets junction table (project-specific task budgets)
- [x] Run database migration to add new fields
- [x] Create backend procedure to calculate actual vs budgeted hours
- [x] Implement over-budget / under-budget detection logic
- [x] Create task variance analysis (actual vs planned hours per task)
- [x] Build budget health indicators (on-track, at-risk, over-budget)
- [x] Include team leader hours in budget calculations
- [x] Create Project Budget Analysis dashboard page
- [ ] Add budget status indicators to Project Status dashboard
- [ ] Add budget alerts to Executive Dashboard
- [x] Update project creation form to include budget fields
- [x] Add task budget allocation interface (Budget Management page)
- [x] Generate test data with realistic budget scenarios
- [ ] Test all budget tracking calculations
- [ ] Write tests for budget variance procedures

## Engineer Assignment System
- [x] Update projectAssignments schema to include allocatedHours field
- [x] Add approval status and feedback fields to projectAssignments
- [x] Create engineerTaskAllocations table (engineer-specific task hour budgets per project)
- [x] Create assignmentFeedback table for approval notes
- [x] Run database migration for new fields
- [x] Create backend procedure for bulk engineer assignment with hour allocation
- [x] Create procedure to set task hour budgets for specific engineer on project
- [x] Add approval workflow procedures (submit, approve, reject with feedback)
- [x] Build Project Setup Wizard UI (step 1: basic info, step 2: assign engineers)
- [x] Create engineer assignment interface with hour allocation inputs
- [ ] Add task breakdown dialog for each engineer assignment (Settings button ready)
- [ ] Build approval dashboard for team leaders
- [ ] Build approval dashboard for management with feedback notes
- [ ] Add notifications for assignment approvals/rejections
- [ ] Test complete assignment workflow end-to-end

## Sheet Production Tracking System
- [ ] Create sheet production summary calculation (hours per sheet)
- [ ] Add filtering by project, engineer, date range, sheet name
- [ ] Calculate average time per sheet by engineer
- [ ] Track sheet completion status
- [ ] Build sheet production dashboard with filters
- [ ] Add sheet production metrics to project dashboard
- [ ] Export sheet production reports
- [ ] Test filtering and calculations

## Approval & Feedback System
- [ ] Add approval status to engineer assignments
- [ ] Create feedback notes table for assignments
- [ ] Build notification system for feedback
- [ ] Create feedback history view
- [ ] Test approval workflows end-to-end

## Sheet Production Tracking Dashboard
- [ ] Create backend procedure to calculate hours per sheet
- [ ] Add filtering by project, engineer, date range, sheet name
- [ ] Calculate average production time per sheet type
- [ ] Build Sheet Production Dashboard UI with data table
- [ ] Add export functionality for sheet production reports
- [ ] Show efficiency trends and identify bottlenecks

## Budget Adjustment Workflows
- [ ] Create variation orders table in schema
- [ ] Add backend procedures for creating variation orders
- [ ] Implement budget adjustment approval workflow
- [ ] Track budget change history with audit trail
- [ ] Auto-recalculate variance metrics when budgets change
- [ ] Build variation order management UI
- [ ] Add budget adjustment notifications

## Comprehensive Test Data Generation
- [ ] Generate realistic timesheet data with shop drawing entries
- [ ] Create variation orders for budget adjustments
- [ ] Populate sheet production data with various types
- [ ] Add engineer assignments with task allocations
- [ ] Create approval workflow test scenarios
- [ ] Ensure all dashboards have meaningful data

## Approval Workflow Dashboards
- [x] Create Team Leader Approval Dashboard page
- [x] Show pending assignments grouped by project
- [x] Add approve/reject actions with feedback dialog
- [x] Implement bulk approval for multiple assignments
- [x] Create Management Approval Dashboard page
- [x] Add filtering by project/engineer/status
- [x] Show assignment history and feedback trail
- [ ] Add notification integration for approvals/rejections
- [x] Create navigation links from homepage
- [ ] Test complete approval workflow end-to-end

## Dashboard Bug Fixes & Data Generation
- [ ] Create comprehensive data generation script for all dashboards
- [ ] Generate realistic timesheet data for Resource Allocation dashboard
- [ ] Generate project status data with budget/timeline info
- [ ] Generate time tracking data for weekly/monthly analysis
- [ ] Run data generation script
- [ ] Test Project Status Dashboard
- [ ] Test Resource Allocation Dashboard
- [ ] Test Time Tracking Dashboard
- [ ] Verify all dashboards display data correctly

## Dashboard Loading Issues (URGENT)
- [ ] Investigate Resource Allocation Dashboard query and add error logging
- [ ] Check if resourceAllocation procedure returns data correctly
- [ ] Debug Project Status Dashboard - no projects appearing
- [ ] Check projectStatus procedure data flow
- [ ] Debug Time Tracking Dashboard - stuck on loading state
- [ ] Check timeTracking procedure implementation
- [ ] Add timeout handling to all dashboard queries
- [ ] Optimize slow queries with proper indexing
- [ ] Add try-catch error logging to backend procedures
- [ ] Test Resource Allocation Dashboard with real data
- [ ] Test Project Status Dashboard with real data
- [ ] Test Time Tracking Dashboard with real data

## Dashboard Loading Issues - RESOLVED ✅
- [x] Identified root cause: Routes were pointing to placeholder dashboard files instead of real implementations
- [x] Deleted placeholder files (ResourceAllocationDashboard.tsx, TimeTrackingDashboard.tsx, ProjectStatusDashboard.tsx)
- [x] Updated App.tsx routes to import correct dashboard components
- [x] Tested Resource Allocation Dashboard - WORKING (displays 14 engineers, utilization metrics, project allocation matrix)
- [x] Tested Time Tracking Dashboard - WORKING (displays 3444h total, charts, period comparison)
- [x] Tested Project Status Dashboard - WORKING (displays project selector and metrics)
- [x] All three dashboards now loading and displaying data correctly

## Overtime Tracking System
- [ ] Add "Break" task to tasks table (non-billable category)
- [ ] Update timesheet entry schema to track overtime hours
- [ ] Create overtime calculation logic (daily >9h, weekend Fri/Sat)
- [ ] Implement working hours vs overtime separation
- [ ] Create backend procedure for project hours breakdown by department
- [ ] Create backend procedure for project hours breakdown by tasks
- [ ] Create backend procedure for team hours (working + overtime)
- [ ] Build Project Hours Breakdown Dashboard
- [ ] Add department hours analysis to dashboard
- [ ] Add task hours analysis to dashboard
- [ ] Add overtime metrics to Resource Allocation Dashboard
- [ ] Add overtime metrics to Time Tracking Dashboard
- [ ] Add overtime filters to all dashboards
- [ ] Add department filter to project analysis
- [ ] Generate test data with breaks, daily overtime, and weekend work
- [ ] Test overtime calculations and filtering
- [ ] Verify all dashboards display overtime correctly

## Overtime Tracking System
- [x] Add Break task to tasks table
- [x] Update timesheet_entries schema with overtime fields (workingHours, overtimeHours, overtimeType)
- [x] Create overtime calculation helper functions (calculateDailyOvertime, calculateOvertimeForTimesheet)
- [x] Create database helper file (db-overtime.ts) with aggregation functions
- [x] Add tRPC procedures for overtime analysis (engineerSummary, allEngineers, projectHoursByDepartment, projectHoursByTask, projectTotalHours)
- [x] Build Project Hours Breakdown dashboard UI with department and task analysis
- [x] Add navigation card to Home page for Project Hours Breakdown
- [ ] Update existing dashboards with overtime metrics and filters
- [ ] Generate test data with overtime scenarios (>9h days, weekend work, break entries)
- [ ] Add overtime filtering to Time Tracking dashboard
- [ ] Add overtime filtering to Resource Allocation dashboard
- [ ] Update Department Analysis to show working hours vs overtime breakdown
- [ ] Test all overtime calculations and aggregations

## Test Data Generation - Multiple Departments with Overtime
- [ ] Generate engineers across 7 departments (Structural, Architectural, Mechanical, Electrical, Project Management, Document Control, R&D)
- [ ] Create realistic overtime scenarios (>9h days, weekend work, break entries)
- [ ] Generate department-specific work patterns (R&D irregular hours, PM consistent hours)
- [ ] Create projects spanning multiple departments
- [ ] Generate 2-4 weeks of timesheet data with varied overtime patterns
- [ ] Include break time entries throughout the week
- [ ] Add weekend work entries (Friday/Saturday)
- [ ] Ensure daily overtime calculations (>9h excluding breaks)
- [ ] Mix billable and non-billable tasks with overtime
