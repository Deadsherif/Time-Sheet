import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader2, Users, Clock, TrendingUp, AlertTriangle, CheckCircle2, Briefcase, Download } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { exportDashboardToExcel } from "@/lib/exportUtils";
import { toast } from "sonner";
import { DateRangePicker } from "@/components/DateRangePicker";
import { DateRange } from "react-day-picker";
import { ComparisonMetric } from "@/components/ComparisonMetric";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

export default function ResourceAllocation() {
  const [dateRange, setDateRange] = useState<DateRange | undefined>();
  const [compareWithPrevious, setCompareWithPrevious] = useState(false);
  
  const { data, isLoading, error } = trpc.dashboard.resourceAllocation.useQuery(
    dateRange?.from && dateRange?.to
      ? {
          startDate: dateRange.from.toISOString(),
          endDate: dateRange.to.toISOString(),
          compareWithPrevious,
        }
      : { compareWithPrevious }
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="text-destructive">Error Loading Dashboard</CardTitle>
            <CardDescription>{error.message}</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (!data) return null;

  const getCapacityColor = (capacityUsed: number) => {
    if (capacityUsed > 100) return "text-red-600";
    if (capacityUsed > 90) return "text-orange-600";
    if (capacityUsed > 70) return "text-green-600";
    return "text-blue-600";
  };

  const getCapacityBadge = (capacityUsed: number) => {
    if (capacityUsed > 100) return <Badge variant="destructive">Overallocated</Badge>;
    if (capacityUsed > 90) return <Badge className="bg-orange-500">Near Capacity</Badge>;
    if (capacityUsed > 70) return <Badge className="bg-green-500">Optimal</Badge>;
    return <Badge variant="secondary">Underutilized</Badge>;
  };

  const getUtilizationColor = (utilization: number) => {
    if (utilization > 80) return "text-green-600";
    if (utilization > 60) return "text-blue-600";
    if (utilization > 40) return "text-orange-600";
    return "text-red-600";
  };

  return (
    <div className="container mx-auto py-8 space-y-8">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold">Resource Allocation Dashboard</h1>
          <p className="text-muted-foreground">Engineer utilization and capacity planning</p>
        </div>
        <div className="flex gap-4 items-center">
          <DateRangePicker value={dateRange} onChange={setDateRange} />
          <div className="flex items-center gap-2">
            <Switch 
              id="compare-toggle" 
              checked={compareWithPrevious} 
              onCheckedChange={setCompareWithPrevious}
              disabled={!dateRange?.from || !dateRange?.to}
            />
            <Label htmlFor="compare-toggle" className="text-sm cursor-pointer">
              Compare with previous period
            </Label>
          </div>
          <Button onClick={async () => {
          try {
            await exportDashboardToExcel([
              {
                name: "Summary",
                data: [
                  { metric: "Total Engineers", value: data.summary.totalEngineers },
                  { metric: "Active Engineers", value: data.summary.activeEngineers },
                  { metric: "Total Capacity (hours)", value: data.summary.totalCapacity },
                  { metric: "Total Allocated (hours)", value: data.summary.totalAllocated },
                  { metric: "Available Capacity (hours)", value: data.summary.availableCapacity },
                  { metric: "Average Utilization (%)", value: data.summary.avgUtilization.toFixed(1) },
                  { metric: "Overallocated Engineers", value: data.summary.overallocatedEngineers },
                  { metric: "Underutilized Engineers", value: data.summary.underutilizedEngineers },
                ],
                columns: [
                  { header: "Metric", key: "metric", width: 30 },
                  { header: "Value", key: "value", width: 20 },
                ],
              },
              {
                name: "Engineer Utilization",
                data: data.engineerUtilization.map(e => ({
                  employeeCode: e.employeeCode,
                  name: e.engineerName,
                  department: e.department,
                  position: e.position,
                  totalHours: e.totalHours,
                  billableHours: e.billableHours,
                  utilizationRate: e.utilizationRate.toFixed(1),
                  capacityUsed: e.capacityUsed.toFixed(1),
                  availableHours: e.availableHours,
                  projectCount: e.projectCount,
                  status: e.isActive ? "Active" : "Inactive",
                })),
                columns: [
                  { header: "Employee Code", key: "employeeCode", width: 15 },
                  { header: "Name", key: "name", width: 20 },
                  { header: "Department", key: "department", width: 15 },
                  { header: "Position", key: "position", width: 15 },
                  { header: "Total Hours", key: "totalHours", width: 12 },
                  { header: "Billable Hours", key: "billableHours", width: 15 },
                  { header: "Utilization %", key: "utilizationRate", width: 15 },
                  { header: "Capacity Used %", key: "capacityUsed", width: 15 },
                  { header: "Available Hours", key: "availableHours", width: 15 },
                  { header: "Project Count", key: "projectCount", width: 15 },
                  { header: "Status", key: "status", width: 10 },
                ],
              },
              {
                name: "Project Allocation",
                data: data.allocationMatrix.map(p => ({
                  projectCode: p.projectCode,
                  projectName: p.projectName,
                  teamLeader: p.teamLeaderName,
                  status: p.status,
                  totalHours: p.totalHours,
                  engineerCount: p.engineerCount,
                })),
                columns: [
                  { header: "Project Code", key: "projectCode", width: 15 },
                  { header: "Project Name", key: "projectName", width: 30 },
                  { header: "Team Leader", key: "teamLeader", width: 20 },
                  { header: "Status", key: "status", width: 15 },
                  { header: "Total Hours", key: "totalHours", width: 12 },
                  { header: "Engineer Count", key: "engineerCount", width: 15 },
                ],
              },
            ], "resource-allocation-report.xlsx");
            toast.success("Report exported successfully");
          } catch (error) {
            toast.error("Failed to export report");
          }
        }}>
          <Download className="mr-2 h-4 w-4" />
          Export to Excel
        </Button>
        </div>
      </div>
      {/* Summary KPIs */}
      {compareWithPrevious && data.comparison ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium">Active Engineers</CardTitle>
            </CardHeader>
            <CardContent>
              <ComparisonMetric
                data={data.comparison.activeEngineers}
                label="Active Engineers"
                format="number"
                metricType="higher-is-better"
              />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium">Total Allocated</CardTitle>
            </CardHeader>
            <CardContent>
              <ComparisonMetric
                data={data.comparison.totalAllocated}
                label="Hours Allocated"
                format="hours"
                metricType="higher-is-better"
              />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium">Avg Utilization</CardTitle>
            </CardHeader>
            <CardContent>
              <ComparisonMetric
                data={data.comparison.avgUtilization}
                label="Utilization Rate"
                format="percentage"
                metricType="higher-is-better"
              />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium">Capacity Status</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{data.summary.overallocatedEngineers}</div>
              <p className="text-xs text-muted-foreground">Overallocated engineers</p>
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Engineers</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{data.summary.totalEngineers}</div>
              <p className="text-xs text-muted-foreground">
                {data.summary.activeEngineers} active
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Capacity</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{data.summary.totalCapacity}h</div>
              <p className="text-xs text-muted-foreground">
                {data.summary.availableCapacity}h available
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Avg Utilization</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{data.summary.avgUtilization.toFixed(1)}%</div>
              <Progress value={data.summary.avgUtilization} className="mt-2" />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Alerts</CardTitle>
              <AlertTriangle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">{data.summary.overallocatedEngineers}</div>
              <p className="text-xs text-muted-foreground">
                Overallocated engineers
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Engineer Utilization Table */}
      <Card>
        <CardHeader>
          <CardTitle>Engineer Utilization</CardTitle>
          <CardDescription>Detailed capacity and utilization by engineer</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Engineer</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Position</TableHead>
                <TableHead className="text-right">Total Hours</TableHead>
                <TableHead className="text-right">Billable Hours</TableHead>
                <TableHead className="text-right">Utilization</TableHead>
                <TableHead className="text-right">Capacity Used</TableHead>
                <TableHead className="text-right">Available</TableHead>
                <TableHead className="text-right">Projects</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.engineerUtilization.map((engineer) => (
                <TableRow key={engineer.engineerId}>
                  <TableCell className="font-medium">
                    <div>
                      <div>{engineer.engineerName}</div>
                      <div className="text-xs text-muted-foreground">{engineer.employeeCode}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{engineer.department}</Badge>
                  </TableCell>
                  <TableCell>{engineer.position}</TableCell>
                  <TableCell className="text-right">{engineer.totalHours}h</TableCell>
                  <TableCell className="text-right">{engineer.billableHours}h</TableCell>
                  <TableCell className={`text-right font-semibold ${getUtilizationColor(engineer.utilizationRate)}`}>
                    {engineer.utilizationRate.toFixed(1)}%
                  </TableCell>
                  <TableCell className={`text-right font-semibold ${getCapacityColor(engineer.capacityUsed)}`}>
                    <div className="flex items-center justify-end gap-2">
                      {engineer.capacityUsed.toFixed(1)}%
                      <Progress value={Math.min(engineer.capacityUsed, 100)} className="w-16" />
                    </div>
                  </TableCell>
                  <TableCell className="text-right">{engineer.availableHours}h</TableCell>
                  <TableCell className="text-right">
                    <Badge variant="secondary">{engineer.projectCount}</Badge>
                  </TableCell>
                  <TableCell>
                    {getCapacityBadge(engineer.capacityUsed)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Project Allocation Matrix */}
      <Card>
        <CardHeader>
          <CardTitle>Project Allocation Matrix</CardTitle>
          <CardDescription>Engineer hours allocated to each project</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Project</TableHead>
                <TableHead>Team Leader</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Total Hours</TableHead>
                <TableHead className="text-right">Engineers</TableHead>
                <TableHead>Allocation Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.allocationMatrix.map((project) => (
                <TableRow key={project.projectId}>
                  <TableCell className="font-medium">
                    <div>
                      <div>{project.projectName}</div>
                      <div className="text-xs text-muted-foreground">{project.projectCode}</div>
                    </div>
                  </TableCell>
                  <TableCell>{project.teamLeaderName}</TableCell>
                  <TableCell>
                    <Badge 
                      variant={project.status === "Active" ? "default" : "secondary"}
                    >
                      {project.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-semibold">{project.totalHours}h</TableCell>
                  <TableCell className="text-right">
                    <Badge variant="secondary">{project.engineerCount}</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {project.engineers.slice(0, 3).map((eng) => (
                        <Badge key={eng.engineerId} variant="outline" className="text-xs">
                          {eng.engineerName}: {eng.hours}h
                        </Badge>
                      ))}
                      {project.engineers.length > 3 && (
                        <Badge variant="outline" className="text-xs">
                          +{project.engineers.length - 3} more
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Capacity Insights */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Optimal Allocation</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-8 w-8 text-green-600" />
              <div>
                <div className="text-2xl font-bold">
                  {data.engineerUtilization.filter(e => e.capacityUsed >= 70 && e.capacityUsed <= 100).length}
                </div>
                <p className="text-xs text-muted-foreground">Engineers at optimal capacity</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Underutilized</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <TrendingUp className="h-8 w-8 text-blue-600" />
              <div>
                <div className="text-2xl font-bold">
                  {data.summary.underutilizedEngineers}
                </div>
                <p className="text-xs text-muted-foreground">Engineers below 70% utilization</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Overallocated</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-8 w-8 text-red-600" />
              <div>
                <div className="text-2xl font-bold text-red-600">
                  {data.summary.overallocatedEngineers}
                </div>
                <p className="text-xs text-muted-foreground">Engineers over capacity</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
