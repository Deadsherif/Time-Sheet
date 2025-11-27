import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, Clock, DollarSign, TrendingUp, TrendingDown, Calendar, BarChart3, PieChart } from "lucide-react";
import { BarChart, Bar, PieChart as RePieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { format } from "date-fns";

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#14b8a6", "#f97316"];

export default function TimeTracking() {
  const [period, setPeriod] = useState<"week" | "month" | "year">("month");
  
  const { data, isLoading, error } = trpc.dashboard.timeTracking.useQuery({ period });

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

  const getTrendIcon = (trend: number) => {
    if (trend > 0) return <TrendingUp className="h-4 w-4 text-green-600" />;
    if (trend < 0) return <TrendingDown className="h-4 w-4 text-red-600" />;
    return null;
  };

  const getTrendColor = (trend: number) => {
    if (trend > 0) return "text-green-600";
    if (trend < 0) return "text-red-600";
    return "text-gray-600";
  };

  const formatTrend = (trend: number) => {
    const sign = trend > 0 ? "+" : "";
    return `${sign}${trend.toFixed(1)}%`;
  };

  return (
    <div className="container mx-auto py-8 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Time Tracking Dashboard</h1>
          <p className="text-muted-foreground">Weekly, monthly, and yearly time analytics</p>
        </div>
        
        <div className="flex gap-2">
          <Button
            variant={period === "week" ? "default" : "outline"}
            onClick={() => setPeriod("week")}
          >
            Week
          </Button>
          <Button
            variant={period === "month" ? "default" : "outline"}
            onClick={() => setPeriod("month")}
          >
            Month
          </Button>
          <Button
            variant={period === "year" ? "default" : "outline"}
            onClick={() => setPeriod("year")}
          >
            Year
          </Button>
        </div>
      </div>

      {/* Period Info */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Current {period.charAt(0).toUpperCase() + period.slice(1)}
          </CardTitle>
          <CardDescription>
            {format(new Date(data.currentPeriod.start), "MMM d, yyyy")} - {format(new Date(data.currentPeriod.end), "MMM d, yyyy")}
          </CardDescription>
        </CardHeader>
      </Card>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Hours</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.currentPeriod.totalHours.toFixed(1)}h</div>
            <div className="flex items-center gap-1 text-xs">
              {getTrendIcon(data.trends.hoursTrend)}
              <span className={getTrendColor(data.trends.hoursTrend)}>
                {formatTrend(data.trends.hoursTrend)} vs previous {period}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Billable Hours</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.currentPeriod.billableHours.toFixed(1)}h</div>
            <p className="text-xs text-muted-foreground">
              {data.currentPeriod.nonBillableHours.toFixed(1)}h non-billable
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${data.currentPeriod.revenue.toLocaleString()}</div>
            <div className="flex items-center gap-1 text-xs">
              {getTrendIcon(data.trends.revenueTrend)}
              <span className={getTrendColor(data.trends.revenueTrend)}>
                {formatTrend(data.trends.revenueTrend)} vs previous {period}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Utilization Rate</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.currentPeriod.utilizationRate.toFixed(1)}%</div>
            <div className="flex items-center gap-1 text-xs">
              {getTrendIcon(data.trends.utilizationTrend)}
              <span className={getTrendColor(data.trends.utilizationTrend)}>
                {formatTrend(data.trends.utilizationTrend)} vs previous {period}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Project Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PieChart className="h-5 w-5" />
              Time Distribution by Project
            </CardTitle>
            <CardDescription>Hours allocated to each project</CardDescription>
          </CardHeader>
          <CardContent>
            {data.projectDistribution.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <RePieChart>
                  <Pie
                    data={data.projectDistribution}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ projectCode, percentage }) => `${projectCode} (${percentage.toFixed(1)}%)`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="hours"
                  >
                    {data.projectDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number) => `${value.toFixed(1)}h`} />
                </RePieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                No project data available
              </div>
            )}
          </CardContent>
        </Card>

        {/* Department Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Time Distribution by Department
            </CardTitle>
            <CardDescription>Hours by engineering department</CardDescription>
          </CardHeader>
          <CardContent>
            {data.departmentDistribution.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={data.departmentDistribution}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="department" />
                  <YAxis />
                  <Tooltip formatter={(value: number) => `${value.toFixed(1)}h`} />
                  <Legend />
                  <Bar dataKey="hours" fill="#3b82f6" name="Hours" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                No department data available
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Detailed Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Project Details */}
        <Card>
          <CardHeader>
            <CardTitle>Project Breakdown</CardTitle>
            <CardDescription>Detailed hours by project</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.projectDistribution.map((project, index) => (
                <div key={project.projectId} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div 
                      className="w-3 h-3 rounded-full" 
                      style={{ backgroundColor: COLORS[index % COLORS.length] }}
                    />
                    <div>
                      <div className="font-medium">{project.projectName}</div>
                      <div className="text-xs text-muted-foreground">{project.projectCode}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold">{project.hours.toFixed(1)}h</div>
                    <div className="text-xs text-muted-foreground">{project.percentage.toFixed(1)}%</div>
                  </div>
                </div>
              ))}
              {data.projectDistribution.length === 0 && (
                <div className="text-center text-muted-foreground py-8">
                  No project data available
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Department Details */}
        <Card>
          <CardHeader>
            <CardTitle>Department Breakdown</CardTitle>
            <CardDescription>Detailed hours by department</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.departmentDistribution.map((dept, index) => (
                <div key={dept.department} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Badge variant="outline">{dept.department}</Badge>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold">{dept.hours.toFixed(1)}h</div>
                    <div className="text-xs text-muted-foreground">{dept.percentage.toFixed(1)}%</div>
                  </div>
                </div>
              ))}
              {data.departmentDistribution.length === 0 && (
                <div className="text-center text-muted-foreground py-8">
                  No department data available
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Comparison Card */}
      <Card>
        <CardHeader>
          <CardTitle>Period Comparison</CardTitle>
          <CardDescription>Current vs previous {period}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <div className="text-sm text-muted-foreground mb-1">Total Hours</div>
              <div className="text-2xl font-bold">{data.currentPeriod.totalHours.toFixed(1)}h</div>
              <div className="text-sm text-muted-foreground">
                Previous: {data.previousPeriod.totalHours.toFixed(1)}h
              </div>
              <div className={`text-sm font-medium ${getTrendColor(data.trends.hoursTrend)}`}>
                {formatTrend(data.trends.hoursTrend)}
              </div>
            </div>
            
            <div>
              <div className="text-sm text-muted-foreground mb-1">Revenue</div>
              <div className="text-2xl font-bold">${data.currentPeriod.revenue.toLocaleString()}</div>
              <div className="text-sm text-muted-foreground">
                Previous: ${data.previousPeriod.revenue.toLocaleString()}
              </div>
              <div className={`text-sm font-medium ${getTrendColor(data.trends.revenueTrend)}`}>
                {formatTrend(data.trends.revenueTrend)}
              </div>
            </div>
            
            <div>
              <div className="text-sm text-muted-foreground mb-1">Utilization Rate</div>
              <div className="text-2xl font-bold">{data.currentPeriod.utilizationRate.toFixed(1)}%</div>
              <div className="text-sm text-muted-foreground">
                Previous: {data.previousPeriod.utilizationRate.toFixed(1)}%
              </div>
              <div className={`text-sm font-medium ${getTrendColor(data.trends.utilizationTrend)}`}>
                {formatTrend(data.trends.utilizationTrend)}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
