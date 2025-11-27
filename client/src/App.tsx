import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import DashboardLayout from "./components/DashboardLayout";
import Home from "./pages/Home";
import MyTimesheets from "./pages/MyTimesheets";
import TimesheetEntry from "./pages/TimesheetEntry";
import Projects from "./pages/Projects";
import ProjectDetail from "./pages/ProjectDetail";
import Engineers from "./pages/Engineers";
import Tasks from "./pages/Tasks";
import Approvals from "./pages/Approvals";
import UserManagement from "./pages/UserManagement";
import ExecutiveDashboard from "./pages/ExecutiveDashboard";
import ProjectStatus from "./pages/ProjectStatus";
import ResourceAllocation from "./pages/ResourceAllocation";
import WasteTimeAnalysis from "./pages/WasteTimeAnalysis";
import TimeTracking from "./pages/TimeTracking";
import ProjectBudget from "./pages/ProjectBudget";
import BudgetManagement from "./pages/BudgetManagement";
import ProjectAssignments from "./pages/ProjectAssignments";
import SheetProduction from "./pages/SheetProduction";
import VariationOrders from "@/pages/VariationOrders";
import TeamLeaderApprovals from "@/pages/TeamLeaderApprovals";
import ManagementApprovals from "@/pages/ManagementApprovals";
import ProjectHoursBreakdown from "@/pages/ProjectHoursBreakdown";

function Router() {
  return (
    <Switch>
      <Route path={"/"} component={Home} />
      
      {/* Timesheet Routes */}
      <Route path={"/timesheets"}>
        <DashboardLayout>
          <MyTimesheets />
        </DashboardLayout>
      </Route>
      <Route path={"/timesheets/entry/:id?"}>
        {(params) => (
          <DashboardLayout>
            <TimesheetEntry timesheetId={params.id ? parseInt(params.id) : undefined} />
          </DashboardLayout>
        )}
      </Route>
      
      {/* Project Routes */}
      <Route path={"/projects"}>
        <DashboardLayout>
          <Projects />
        </DashboardLayout>
      </Route>
      <Route path={"/projects/:id"}>
        {(params) => (
          <DashboardLayout>
            <ProjectDetail projectId={parseInt(params.id)} />
          </DashboardLayout>
        )}
      </Route>
      <Route path={"/projects/:id/assignments"}>
        <DashboardLayout>
          <ProjectAssignments />
        </DashboardLayout>
      </Route>
      
      {/* Engineer Routes */}
      <Route path={"/engineers"}>
        <DashboardLayout>
          <Engineers />
        </DashboardLayout>
      </Route>
      
      {/* Admin Routes */}
      <Route path={"/admin/users"}>
        <DashboardLayout>
          <UserManagement />
        </DashboardLayout>
      </Route>
      
      {/* Task Routes */}
      <Route path={"/tasks"}>
        <DashboardLayout>
          <Tasks />
        </DashboardLayout>
      </Route>
      
      {/* Approval Routes */}
      <Route path={"/approvals"}>
        <DashboardLayout>
          <Approvals />
        </DashboardLayout>
      </Route>
      
      {/* Dashboard Routes */}
      <Route path={"/dashboard/executive"}>
        <DashboardLayout>
          <ExecutiveDashboard />
        </DashboardLayout>
      </Route>
      <Route path={"/dashboard/project-status"}>
        <ProjectStatus />
      </Route>
      <Route path={"/dashboard/resource-allocation"}>
        <DashboardLayout>
          <ResourceAllocation />
        </DashboardLayout>
      </Route>
      <Route path={"/dashboard/waste-time"}>
        <DashboardLayout>
          <WasteTimeAnalysis />
        </DashboardLayout>
      </Route>
      <Route path={"/dashboard/time-tracking"}>
        <DashboardLayout>
          <TimeTracking />
        </DashboardLayout>
      </Route>
      <Route path={"/dashboard/budget"}>
        <ProjectBudget />
      </Route>
      <Route path="/admin/budget-management" component={BudgetManagement} />
      <Route path="/dashboard/sheet-production" component={SheetProduction} />
      <Route path="/dashboard/project-hours" component={ProjectHoursBreakdown} />
      <Route path="/approvals/team-leader" component={TeamLeaderApprovals} />
      <Route path="/approvals/management" component={ManagementApprovals} />
      <Route path="/projects/:projectId/variation-orders" component={VariationOrders} />
      
      <Route path={"/404"} component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
