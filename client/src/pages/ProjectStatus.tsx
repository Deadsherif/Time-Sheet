import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { trpc } from "@/lib/trpc";
import { DateRangePicker } from "@/components/DateRangePicker";
import { DateRange } from "react-day-picker";
import { 
  AlertCircle, 
  ArrowDown, 
  ArrowUp, 
  Briefcase, 
  Clock, 
  DollarSign, 
  Download,
  TrendingUp,
  Users,
  Activity,
  Target,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import ExcelJS from "exceljs";

export default function ProjectStatus() {
  const { user, loading: authLoading } = useAuth();
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [dateRange, setDateRange] = useState<DateRange | undefined>();

  // Fetch all projects for dropdown
  const { data: projects, isLoading: projectsLoading } = trpc.projects.list.useQuery();

  // Fetch project status data
  const { data: statusData, isLoading: statusLoading } = trpc.dashboard.projectStatus.useQuery(
    { 
      projectId: selectedProjectId!,
      ...(dateRange?.from && dateRange?.to ? {
        startDate: dateRange.from.toISOString(),
        endDate: dateRange.to.toISOString(),
      } : {})
    },
    { enabled: selectedProjectId !== null }
  );

  const handleExport = async () => {
    if (!statusData) {
      toast.error("No data to export");
      return;
    }

    try {
      const workbook = new ExcelJS.Workbook();
      
      // Project Overview Sheet
      const overviewSheet = workbook.addWorksheet("Project Overview");
      
      overviewSheet.columns = [
        { header: "Field", key: "field", width: 25 },
        { header: "Value", key: "value", width: 40 },
      ];

      overviewSheet.addRows([
        { field: "Project Code", value: statusData.project.projectCode },
        { field: "Project Name", value: statusData.project.projectName },
        { field: "Status", value: statusData.project.status },
        { field: "Department", value: statusData.project.department },
        { field: "Client Name", value: statusData.project.clientName || "N/A" },
        { field: "Finalized", value: statusData.project.isFinalized ? "Yes" : "No" },
        { field: "", value: "" },
        { field: "Total Hours", value: statusData.kpis.totalHours.toFixed(2) },
        { field: "Billable Hours", value: statusData.kpis.billableHours.toFixed(2) },
        { field: "Non-Billable Hours", value: statusData.kpis.nonBillableHours.toFixed(2) },
        { field: "Utilization Rate", value: `${statusData.kpis.utilizationRate.toFixed(1)}%` },
        { field: "", value: "" },
        { field: "Original Budget", value: `$${statusData.kpis.originalBudget.toLocaleString()}` },
        { field: "Current Budget", value: `$${statusData.kpis.currentBudget.toLocaleString()}` },
        { field: "Total Cost", value: `$${statusData.kpis.totalCost.toLocaleString()}` },
        { field: "Budget Variance", value: `$${statusData.kpis.budgetVariance.toLocaleString()}` },
        { field: "Budget Variance %", value: `${statusData.kpis.budgetVariancePercent.toFixed(1)}%` },
        { field: "Completion %", value: `${statusData.kpis.completionPercent.toFixed(1)}%` },
        { field: "Engineers Assigned", value: statusData.kpis.engineerCount },
      ]);

      // Style header row
      overviewSheet.getRow(1).font = { bold: true };
      overviewSheet.getRow(1).fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF4F46E5" },
      };

      // Engineer Allocation Sheet
      const engineersSheet = workbook.addWorksheet("Engineer Allocation");
      
      engineersSheet.columns = [
        { header: "Employee Code", key: "employeeCode", width: 15 },
        { header: "Department", key: "department", width: 15 },
        { header: "Position", key: "position", width: 15 },
        { header: "Hours", key: "hours", width: 12 },
        { header: "Cost", key: "cost", width: 15 },
        { header: "Allocation %", key: "allocation", width: 15 },
      ];

      statusData.engineers.forEach((eng: any) => {
        engineersSheet.addRow({
          employeeCode: eng.employeeCode,
          department: eng.department,
          position: eng.position,
          hours: eng.hours.toFixed(2),
          cost: `$${eng.cost.toLocaleString()}`,
          allocation: `${eng.allocation.toFixed(1)}%`,
        });
      });

      engineersSheet.getRow(1).font = { bold: true };
      engineersSheet.getRow(1).fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF4F46E5" },
      };

      // Task Breakdown Sheet
      const tasksSheet = workbook.addWorksheet("Task Breakdown");
      
      tasksSheet.columns = [
        { header: "Task Name", key: "taskName", width: 30 },
        { header: "Category", key: "category", width: 20 },
        { header: "Type", key: "taskType", width: 15 },
        { header: "Hours", key: "hours", width: 12 },
        { header: "Percentage", key: "percentage", width: 15 },
      ];

      statusData.tasks.forEach((task: any) => {
        tasksSheet.addRow({
          taskName: task.taskName,
          category: task.category,
          taskType: task.taskType,
          hours: task.hours.toFixed(2),
          percentage: `${task.percentage.toFixed(1)}%`,
        });
      });

      tasksSheet.getRow(1).font = { bold: true };
      tasksSheet.getRow(1).fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF4F46E5" },
      };

      // Generate file
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `Project_Status_${statusData.project.projectCode}_${new Date().toISOString().split("T")[0]}.xlsx`;
      link.click();
      window.URL.revokeObjectURL(url);

      toast.success("Project status exported successfully");
    } catch (error) {
      console.error("Export error:", error);
      toast.error("Failed to export project status");
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Active":
        return "bg-green-500";
      case "On Hold":
        return "bg-yellow-500";
      case "Completed":
        return "bg-blue-500";
      case "Cancelled":
        return "bg-red-500";
      default:
        return "bg-gray-500";
    }
  };

  const getVarianceColor = (variance: number) => {
    if (variance > 0) return "text-green-600";
    if (variance < 0) return "text-red-600";
    return "text-gray-600";
  };

  if (authLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (!user) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <p className="text-gray-600">Please log in to view project status</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Project Status Dashboard</h1>
            <p className="text-gray-600 mt-1">
              Detailed project performance tracking and analysis
            </p>
          </div>
          <div className="flex gap-2">
            <DateRangePicker value={dateRange} onChange={setDateRange} />
            {statusData && (
              <Button onClick={handleExport} variant="outline">
                <Download className="h-4 w-4 mr-2" />
                Export Report
              </Button>
            )}
          </div>
        </div>

        {/* Project Selector */}
        <Card>
          <CardHeader>
            <CardTitle>Select Project</CardTitle>
            <CardDescription>
              Choose a project to view detailed status and performance metrics
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Select
              value={selectedProjectId !== null ? selectedProjectId.toString() : ""}
              onValueChange={(value) => setSelectedProjectId(Number(value))}
            >
              <SelectTrigger className="w-full md:w-96">
                <SelectValue placeholder="Select a project..." />
              </SelectTrigger>
              <SelectContent>
                {projectsLoading ? (
                  <SelectItem value="loading" disabled>
                    Loading projects...
                  </SelectItem>
                ) : projects && projects.length > 0 ? (
                  projects
                    .filter((project: any) => project.id !== undefined && project.id !== null)
                    .map((project: any) => (
                      <SelectItem key={project.id} value={project.id.toString()}>
                        {project.projectCode} - {project.projectName}
                      </SelectItem>
                    ))
                ) : (
                  <SelectItem value="none" disabled>
                    No projects available
                  </SelectItem>
                )}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        {/* Loading State */}
        {statusLoading && (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
              <p className="mt-4 text-gray-600">Loading project data...</p>
            </div>
          </div>
        )}

        {/* Project Status Content */}
        {statusData && !statusLoading && (
          <>
            {/* Project Info Card */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-2xl">
                      {statusData.project.projectCode} - {statusData.project.projectName}
                    </CardTitle>
                    <CardDescription className="mt-2">
                      {statusData.project.clientName && (
                        <span>Client: {statusData.project.clientName} • </span>
                      )}
                      Department: {statusData.project.department}
                    </CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Badge className={getStatusColor(statusData.project.status)}>
                      {statusData.project.status}
                    </Badge>
                    {statusData.project.isFinalized && (
                      <Badge variant="outline">Finalized</Badge>
                    )}
                  </div>
                </div>
              </CardHeader>
            </Card>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {/* Total Hours */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Hours</CardTitle>
                  <Clock className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {statusData.kpis.totalHours.toFixed(1)}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {statusData.kpis.billableHours.toFixed(1)} billable
                  </p>
                </CardContent>
              </Card>

              {/* Utilization Rate */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Utilization Rate</CardTitle>
                  <Activity className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {statusData.kpis.utilizationRate.toFixed(1)}%
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Billable vs total hours
                  </p>
                </CardContent>
              </Card>

              {/* Total Cost */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Cost</CardTitle>
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {formatCurrency(statusData.kpis.totalCost)}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Budget: {formatCurrency(statusData.kpis.currentBudget)}
                  </p>
                </CardContent>
              </Card>

              {/* Budget Variance */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Budget Variance</CardTitle>
                  <Target className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className={`text-2xl font-bold ${getVarianceColor(statusData.kpis.budgetVariance)}`}>
                    {formatCurrency(Math.abs(statusData.kpis.budgetVariance))}
                    {statusData.kpis.budgetVariance > 0 ? (
                      <ArrowUp className="inline h-5 w-5 ml-1" />
                    ) : statusData.kpis.budgetVariance < 0 ? (
                      <ArrowDown className="inline h-5 w-5 ml-1" />
                    ) : null}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {statusData.kpis.budgetVariancePercent > 0 ? "+" : ""}
                    {statusData.kpis.budgetVariancePercent.toFixed(1)}% variance
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Budget Analysis */}
            <Card>
              <CardHeader>
                <CardTitle>Budget Analysis</CardTitle>
                <CardDescription>
                  Original vs current budget and spending breakdown
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Original Budget</p>
                    <p className="text-2xl font-bold mt-1">
                      {formatCurrency(statusData.kpis.originalBudget)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-600">Current Budget</p>
                    <p className="text-2xl font-bold mt-1">
                      {formatCurrency(statusData.kpis.currentBudget)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-600">Spent</p>
                    <p className="text-2xl font-bold mt-1">
                      {formatCurrency(statusData.kpis.totalCost)}
                    </p>
                    <p className="text-sm text-gray-600 mt-1">
                      {statusData.kpis.completionPercent.toFixed(1)}% of budget
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-600">Remaining</p>
                    <p className={`text-2xl font-bold mt-1 ${getVarianceColor(statusData.kpis.budgetVariance)}`}>
                      {formatCurrency(statusData.kpis.budgetVariance)}
                    </p>
                    <p className="text-sm text-gray-600 mt-1">
                      {(100 - statusData.kpis.completionPercent).toFixed(1)}% available
                    </p>
                  </div>
                </div>

                {/* Budget Progress Bar */}
                <div className="mt-6">
                  <div className="flex justify-between text-sm mb-2">
                    <span className="font-medium">Budget Utilization</span>
                    <span>{statusData.kpis.completionPercent.toFixed(1)}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-3">
                    <div
                      className={`h-3 rounded-full transition-all ${
                        statusData.kpis.completionPercent > 100
                          ? "bg-red-500"
                          : statusData.kpis.completionPercent > 90
                          ? "bg-yellow-500"
                          : "bg-green-500"
                      }`}
                      style={{
                        width: `${Math.min(statusData.kpis.completionPercent, 100)}%`,
                      }}
                    ></div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Engineer Allocation */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Engineer Allocation
                </CardTitle>
                <CardDescription>
                  Hours and cost breakdown by engineer ({statusData.kpis.engineerCount} engineers)
                </CardDescription>
              </CardHeader>
              <CardContent>
                {statusData.engineers.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Employee Code</TableHead>
                        <TableHead>Department</TableHead>
                        <TableHead>Position</TableHead>
                        <TableHead className="text-right">Hours</TableHead>
                        <TableHead className="text-right">Cost</TableHead>
                        <TableHead className="text-right">Allocation %</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {statusData.engineers.map((eng: any) => (
                        <TableRow key={eng.id}>
                          <TableCell className="font-medium">{eng.employeeCode}</TableCell>
                          <TableCell>{eng.department}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{eng.position}</Badge>
                          </TableCell>
                          <TableCell className="text-right">{eng.hours.toFixed(1)}</TableCell>
                          <TableCell className="text-right">{formatCurrency(eng.cost)}</TableCell>
                          <TableCell className="text-right">
                            <span className="font-medium">{eng.allocation.toFixed(1)}%</span>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    No engineer allocation data available
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Task Breakdown */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Briefcase className="h-5 w-5" />
                  Task Breakdown
                </CardTitle>
                <CardDescription>
                  Hours distribution across tasks and activities
                </CardDescription>
              </CardHeader>
              <CardContent>
                {statusData.tasks.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Task Name</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead className="text-right">Hours</TableHead>
                        <TableHead className="text-right">Percentage</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {statusData.tasks.map((task: any, idx: number) => (
                        <TableRow key={idx}>
                          <TableCell className="font-medium">{task.taskName}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{task.category}</Badge>
                          </TableCell>
                          <TableCell>
                            <Badge
                              className={
                                task.taskType === "Billable"
                                  ? "bg-green-100 text-green-800"
                                  : "bg-gray-100 text-gray-800"
                              }
                            >
                              {task.taskType}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">{task.hours.toFixed(1)}</TableCell>
                          <TableCell className="text-right">
                            <span className="font-medium">{task.percentage.toFixed(1)}%</span>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    No task breakdown data available
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}

        {/* No Project Selected State */}
        {!selectedProjectId && !statusLoading && (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-16">
              <TrendingUp className="h-16 w-16 text-gray-400 mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Select a Project
              </h3>
              <p className="text-gray-600 text-center max-w-md">
                Choose a project from the dropdown above to view detailed performance metrics,
                budget analysis, engineer allocation, and task breakdown.
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
