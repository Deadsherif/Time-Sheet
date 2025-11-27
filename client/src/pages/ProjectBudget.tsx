import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
import { 
  TrendingUp, 
  TrendingDown, 
  AlertTriangle, 
  CheckCircle2, 
  Clock,
  DollarSign,
  BarChart3,
  Filter
} from "lucide-react";
import { useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function ProjectBudget() {
  const { user, loading: authLoading } = useAuth();
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedProject, setSelectedProject] = useState<number | null>(null);

  const { data, isLoading, error } = trpc.dashboard.allProjectsBudget.useQuery({});
  
  const { data: projectDetail } = trpc.dashboard.projectBudget.useQuery(
    { projectId: selectedProject! },
    { enabled: selectedProject !== null }
  );

  if (authLoading || isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <AlertTriangle className="h-12 w-12 text-destructive mx-auto mb-4" />
            <p className="text-lg font-semibold">Error loading budget data</p>
            <p className="text-sm text-muted-foreground">{error.message}</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (!data) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-96">
          <p className="text-muted-foreground">No budget data available</p>
        </div>
      </DashboardLayout>
    );
  }

  const { summary, projects } = data;

  // Filter projects by status
  const filteredProjects = statusFilter === "all" 
    ? projects 
    : projects.filter(p => p?.status === statusFilter);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "on-track":
        return <Badge className="bg-green-500 hover:bg-green-600"><CheckCircle2 className="h-3 w-3 mr-1" />On Track</Badge>;
      case "at-risk":
        return <Badge className="bg-yellow-500 hover:bg-yellow-600"><AlertTriangle className="h-3 w-3 mr-1" />At Risk</Badge>;
      case "over-budget":
        return <Badge className="bg-red-500 hover:bg-red-600"><TrendingUp className="h-3 w-3 mr-1" />Over Budget</Badge>;
      default:
        return <Badge variant="outline">Unknown</Badge>;
    }
  };

  const getVarianceColor = (variance: number) => {
    if (variance <= 0) return "text-green-600";
    if (variance <= 10) return "text-yellow-600";
    return "text-red-600";
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold">Project Budget Dashboard</h1>
          <p className="text-muted-foreground">
            Track project budgets, analyze variances, and monitor resource allocation
          </p>
        </div>

        {/* Summary Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Projects</CardTitle>
              <BarChart3 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{summary.totalProjects}</div>
              <p className="text-xs text-muted-foreground">
                {summary.onTrackCount} on track, {summary.atRiskCount} at risk, {summary.overBudgetCount} over
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Budgeted Hours</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{summary.totalBudgetedHours.toLocaleString()}h</div>
              <p className="text-xs text-muted-foreground">
                Total planned hours across all projects
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Actual Hours</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{summary.totalActualHours.toLocaleString()}h</div>
              <p className="text-xs text-muted-foreground">
                {summary.totalVariance >= 0 ? "+" : ""}{summary.totalVariance.toFixed(0)}h variance
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Budget Utilization</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {summary.totalVariancePercentage.toFixed(1)}%
              </div>
              <p className="text-xs text-muted-foreground">
                {summary.totalVariancePercentage > 0 ? "Over" : "Under"} budget
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Project Budget Status</CardTitle>
                <CardDescription>
                  View and analyze budget performance for all projects
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-muted-foreground" />
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Projects</SelectItem>
                    <SelectItem value="on-track">On Track</SelectItem>
                    <SelectItem value="at-risk">At Risk</SelectItem>
                    <SelectItem value="over-budget">Over Budget</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Project</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Budgeted</TableHead>
                  <TableHead className="text-right">Actual</TableHead>
                  <TableHead className="text-right">Variance</TableHead>
                  <TableHead className="text-right">Utilization</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredProjects.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground">
                      No projects found
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredProjects.map((project) => {
                    if (!project) return null;
                    return (
                      <TableRow key={project.projectId}>
                        <TableCell className="font-medium">
                          <div>
                            <div className="font-semibold">{project.projectName}</div>
                            <div className="text-sm text-muted-foreground">{project.projectCode}</div>
                          </div>
                        </TableCell>
                        <TableCell>{getStatusBadge(project.status)}</TableCell>
                        <TableCell className="text-right">{project.budgetedHours}h</TableCell>
                        <TableCell className="text-right">{project.actualHours}h</TableCell>
                        <TableCell className={`text-right font-semibold ${getVarianceColor(project.variancePercentage)}`}>
                          {project.variance >= 0 ? "+" : ""}{project.variance}h
                          <div className="text-xs">({project.variancePercentage.toFixed(1)}%)</div>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <div className="w-24 bg-gray-200 rounded-full h-2">
                              <div
                                className={`h-2 rounded-full ${
                                  project.utilizationPercentage <= 100
                                    ? "bg-green-500"
                                    : project.utilizationPercentage <= 115
                                    ? "bg-yellow-500"
                                    : "bg-red-500"
                                }`}
                                style={{ width: `${Math.min(project.utilizationPercentage, 100)}%` }}
                              />
                            </div>
                            <span className="text-sm font-medium">
                              {project.utilizationPercentage.toFixed(0)}%
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setSelectedProject(project.projectId)}
                          >
                            View Details
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Project Detail Dialog */}
        <Dialog open={selectedProject !== null} onOpenChange={() => setSelectedProject(null)}>
          <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {projectDetail?.summary?.projectName || "Project Details"}
              </DialogTitle>
              <DialogDescription>
                Task-level budget variance analysis
              </DialogDescription>
            </DialogHeader>

            {projectDetail && projectDetail.summary && (
              <div className="space-y-6">
                {/* Project Summary */}
                <div className="grid gap-4 md:grid-cols-4">
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm">Status</CardTitle>
                    </CardHeader>
                    <CardContent>
                      {getStatusBadge(projectDetail.summary.status)}
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm">Budgeted</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{projectDetail.summary.budgetedHours}h</div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm">Actual</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{projectDetail.summary.actualHours}h</div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm">Variance</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className={`text-2xl font-bold ${getVarianceColor(projectDetail.summary.variancePercentage)}`}>
                        {projectDetail.summary.variance >= 0 ? "+" : ""}{projectDetail.summary.variance}h
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Task Variance Table */}
                <div>
                  <h3 className="text-lg font-semibold mb-4">Task Budget Breakdown</h3>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Task</TableHead>
                        <TableHead className="text-right">Budgeted</TableHead>
                        <TableHead className="text-right">Actual</TableHead>
                        <TableHead className="text-right">Variance</TableHead>
                        <TableHead className="text-right">Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {projectDetail.taskVariances.map((task) => (
                        <TableRow key={task.taskId}>
                          <TableCell>
                            <div className="font-medium">{task.taskName}</div>
                            <div className="text-sm text-muted-foreground">{task.taskCode}</div>
                          </TableCell>
                          <TableCell className="text-right">{task.budgetedHours}h</TableCell>
                          <TableCell className="text-right">{task.actualHours}h</TableCell>
                          <TableCell className={`text-right font-semibold ${getVarianceColor(task.variancePercentage)}`}>
                            {task.variance >= 0 ? "+" : ""}{task.variance}h
                            <div className="text-xs">({task.variancePercentage.toFixed(1)}%)</div>
                          </TableCell>
                          <TableCell className="text-right">
                            {getStatusBadge(task.status)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
