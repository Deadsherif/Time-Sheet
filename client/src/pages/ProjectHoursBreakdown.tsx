import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Loader2, Clock, TrendingUp, Users, Briefcase } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function ProjectHoursBreakdown() {
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);

  // Fetch all projects
  const { data: projects, isLoading: projectsLoading } = trpc.projects.list.useQuery();

  // Fetch project total hours
  const { data: projectTotals, isLoading: totalsLoading } = trpc.dashboard.overtime.projectTotalHours.useQuery(
    { projectId: selectedProjectId! },
    { enabled: !!selectedProjectId }
  );

  // Fetch hours by department
  const { data: departmentBreakdown, isLoading: departmentLoading } = trpc.dashboard.overtime.projectHoursByDepartment.useQuery(
    { projectId: selectedProjectId! },
    { enabled: !!selectedProjectId }
  );

  // Fetch hours by task
  const { data: taskBreakdown, isLoading: taskLoading } = trpc.dashboard.overtime.projectHoursByTask.useQuery(
    { projectId: selectedProjectId! },
    { enabled: !!selectedProjectId }
  );

  const selectedProject = projects?.find(p => p.project.id === selectedProjectId)?.project;
  const isLoading = totalsLoading || departmentLoading || taskLoading;

  return (
    <div className="container py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Project Hours Breakdown</h1>
        <p className="text-muted-foreground">
          Detailed analysis of project hours by department and tasks, including working hours and overtime
        </p>
      </div>

      {/* Project Selector */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Select Project</CardTitle>
          <CardDescription>Choose a project to view detailed hours breakdown</CardDescription>
        </CardHeader>
        <CardContent>
          <Select
            value={selectedProjectId?.toString() || ""}
            onValueChange={(value) => setSelectedProjectId(Number(value))}
          >
            <SelectTrigger className="w-full max-w-md">
              <SelectValue placeholder="Select a project..." />
            </SelectTrigger>
            <SelectContent>
              {projectsLoading ? (
                <SelectItem value="loading" disabled>Loading projects...</SelectItem>
              ) : projects && projects.length > 0 ? (
                projects.map((item) => (
                  <SelectItem key={item.project.id} value={item.project.id.toString()}>
                    {item.project.projectCode} - {item.project.projectName}
                  </SelectItem>
                ))
              ) : (
                <SelectItem value="none" disabled>No projects available</SelectItem>
              )}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {!selectedProjectId ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Briefcase className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-lg font-medium">Select a Project</p>
            <p className="text-sm text-muted-foreground mt-2">
              Choose a project from the dropdown above to view detailed hours breakdown
            </p>
          </CardContent>
        </Card>
      ) : isLoading ? (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-4">
            {[...Array(4)].map((_, i) => (
              <Card key={i}>
                <CardHeader className="pb-3">
                  <Skeleton className="h-4 w-24" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-8 w-16" />
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      ) : (
        <>
          {/* Project Summary Cards */}
          {projectTotals && (
            <div className="grid gap-4 md:grid-cols-4 mb-6">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Total Hours</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span className="text-2xl font-bold">{projectTotals.totalHours || 0}h</span>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Working Hours</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-green-600" />
                    <span className="text-2xl font-bold text-green-600">{projectTotals.workingHours || 0}h</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {projectTotals.totalHours ? Math.round((projectTotals.workingHours / projectTotals.totalHours) * 100) : 0}% of total
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Overtime Hours</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-orange-600" />
                    <span className="text-2xl font-bold text-orange-600">{projectTotals.overtimeHours || 0}h</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Daily: {projectTotals.dailyOvertimeHours || 0}h | Weekend: {projectTotals.weekendOvertimeHours || 0}h
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Team Size</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <span className="text-2xl font-bold">{projectTotals.engineerCount || 0}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {projectTotals.departmentCount || 0} departments
                  </p>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Department Breakdown */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Hours by Department</CardTitle>
              <CardDescription>Total hours breakdown across departments</CardDescription>
            </CardHeader>
            <CardContent>
              {departmentBreakdown && departmentBreakdown.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Department</TableHead>
                      <TableHead className="text-right">Engineers</TableHead>
                      <TableHead className="text-right">Total Hours</TableHead>
                      <TableHead className="text-right">Working Hours</TableHead>
                      <TableHead className="text-right">Overtime Hours</TableHead>
                      <TableHead className="text-right">OT %</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {departmentBreakdown.map((dept) => {
                      const otPercentage = dept.totalHours ? Math.round((dept.overtimeHours / dept.totalHours) * 100) : 0;
                      return (
                        <TableRow key={dept.department}>
                          <TableCell className="font-medium">
                            <Badge variant="outline">{dept.department}</Badge>
                          </TableCell>
                          <TableCell className="text-right">{dept.engineerCount}</TableCell>
                          <TableCell className="text-right font-medium">{dept.totalHours}h</TableCell>
                          <TableCell className="text-right text-green-600">{dept.workingHours}h</TableCell>
                          <TableCell className="text-right text-orange-600">{dept.overtimeHours}h</TableCell>
                          <TableCell className="text-right">
                            <span className={otPercentage > 20 ? "text-red-600 font-medium" : ""}>
                              {otPercentage}%
                            </span>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              ) : (
                <p className="text-center text-muted-foreground py-8">No department data available</p>
              )}
            </CardContent>
          </Card>

          {/* Task Breakdown */}
          <Card>
            <CardHeader>
              <CardTitle>Hours by Task</CardTitle>
              <CardDescription>Detailed breakdown of hours spent on each task</CardDescription>
            </CardHeader>
            <CardContent>
              {taskBreakdown && taskBreakdown.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Task</TableHead>
                      <TableHead>Code</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead className="text-right">Engineers</TableHead>
                      <TableHead className="text-right">Total Hours</TableHead>
                      <TableHead className="text-right">Working Hours</TableHead>
                      <TableHead className="text-right">Overtime Hours</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {taskBreakdown.map((task) => (
                      <TableRow key={task.taskId}>
                        <TableCell className="font-medium">{task.taskName}</TableCell>
                        <TableCell>
                          <code className="text-xs bg-muted px-1 py-0.5 rounded">{task.taskCode}</code>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary">{task.category}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={task.taskType === "Billable" ? "default" : "outline"}>
                            {task.taskType}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">{task.engineerCount}</TableCell>
                        <TableCell className="text-right font-medium">{task.totalHours}h</TableCell>
                        <TableCell className="text-right text-green-600">{task.workingHours}h</TableCell>
                        <TableCell className="text-right text-orange-600">{task.overtimeHours}h</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <p className="text-center text-muted-foreground py-8">No task data available</p>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
