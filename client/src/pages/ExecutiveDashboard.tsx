import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  DollarSign, 
  Clock, 
  Users, 
  FolderKanban, 
  TrendingUp, 
  AlertCircle,
  CheckCircle,
  XCircle,
  Pause,
  Download
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { exportDashboardToExcel, formatCurrencyForExport } from "@/lib/exportUtils";
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

export default function ExecutiveDashboard() {
  const { user, loading: authLoading } = useAuth();
  const { data: dashboardData, isLoading, error } = trpc.dashboard.executive.useQuery();

  if (authLoading || isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      </div>
    );
  }

  if (!dashboardData) {
    return null;
  }

  const { kpis, projectsByStatus, projects } = dashboardData;

  // Prepare chart data
  const projectStatusData = [
    { name: 'Active', value: projectsByStatus.active, color: '#10b981' },
    { name: 'Completed', value: projectsByStatus.completed, color: '#3b82f6' },
    { name: 'On Hold', value: projectsByStatus.onHold, color: '#f59e0b' },
    { name: 'Cancelled', value: projectsByStatus.cancelled, color: '#ef4444' },
  ];

  // Format currency
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  // Format number
  const formatNumber = (value: number) => {
    return new Intl.NumberFormat('en-US').format(value);
  };

  // Get status icon
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'Active':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'Completed':
        return <CheckCircle className="h-4 w-4 text-blue-600" />;
      case 'On Hold':
        return <Pause className="h-4 w-4 text-yellow-600" />;
      case 'Cancelled':
        return <XCircle className="h-4 w-4 text-red-600" />;
      default:
        return null;
    }
  };

  // Get budget health color
  const getBudgetHealthColor = (variancePercent: number) => {
    if (variancePercent > 10) return 'text-green-600';
    if (variancePercent > 0) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="mb-8 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Executive Dashboard</h1>
          <p className="text-gray-600 mt-2">Company-wide KPIs and project portfolio overview</p>
        </div>
        <Button
          variant="outline"
          onClick={() => {
            if (!dashboardData) return;
            
            // Prepare KPIs sheet
            const kpisData = [
              { metric: "Total Active Projects", value: dashboardData.kpis.activeProjects },
              { metric: "Total Engineers", value: dashboardData.kpis.totalEngineers },
              { metric: "Total Hours", value: dashboardData.kpis.totalHours },
              { metric: "Total Revenue", value: formatCurrencyForExport(dashboardData.kpis.totalRevenue) },
              { metric: "Budget Utilization %", value: `${dashboardData.kpis.budgetUtilization.toFixed(1)}%` },
              { metric: "Utilization Rate %", value: `${dashboardData.kpis.utilizationRate.toFixed(1)}%` },
              { metric: "Profit Margin %", value: `${dashboardData.kpis.profitMargin.toFixed(1)}%` },
            ];

            // Prepare projects sheet
            const projectsData = dashboardData.projects.map((p) => ({
              projectCode: p.projectCode,
              projectName: p.projectName,
              status: p.status,
              teamLeader: p.teamLeaderName,
              engineers: p.engineerCount,
              hours: p.actualHours,
              budget: formatCurrencyForExport(p.currentBudget),
              actualCost: formatCurrencyForExport(p.actualCost),
              variance: `${p.budgetVariancePercent > 0 ? '+' : ''}${p.budgetVariancePercent.toFixed(1)}%`,
              completion: `${p.completionPercent.toFixed(0)}%`,
            }));

            exportDashboardToExcel(
              [
                {
                  name: "KPIs",
                  data: kpisData,
                  columns: [
                    { header: "Metric", key: "metric", width: 30 },
                    { header: "Value", key: "value", width: 20 },
                  ],
                },
                {
                  name: "Projects",
                  data: projectsData,
                  columns: [
                    { header: "Project Code", key: "projectCode", width: 15 },
                    { header: "Project Name", key: "projectName", width: 25 },
                    { header: "Status", key: "status", width: 12 },
                    { header: "Team Leader", key: "teamLeader", width: 20 },
                    { header: "Engineers", key: "engineers", width: 12 },
                    { header: "Budget", key: "budget", width: 15 },
                    { header: "Spent", key: "spent", width: 15 },
                    { header: "Variance", key: "variance", width: 15 },
                    { header: "Completion %", key: "completion", width: 12 },
                  ],
                },
              ],
              `Executive_Dashboard_${new Date().toISOString().split("T")[0]}`
            );
          }}
        >
          <Download className="h-4 w-4 mr-2" />
          Export Dashboard
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total Projects */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Projects</CardTitle>
            <FolderKanban className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{kpis.totalProjects}</div>
            <p className="text-xs text-gray-600 mt-1">
              {kpis.activeProjects} active
            </p>
          </CardContent>
        </Card>

        {/* Total Engineers */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Engineers</CardTitle>
            <Users className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{kpis.totalEngineers}</div>
            <p className="text-xs text-gray-600 mt-1">
              {kpis.activeEngineers} active
            </p>
          </CardContent>
        </Card>

        {/* Total Hours */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Hours</CardTitle>
            <Clock className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatNumber(kpis.totalHours)}</div>
            <p className="text-xs text-gray-600 mt-1">
              {kpis.utilizationRate.toFixed(1)}% utilization
            </p>
          </CardContent>
        </Card>

        {/* Total Revenue */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-yellow-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(kpis.totalRevenue)}</div>
            <p className="text-xs text-gray-600 mt-1">
              {kpis.profitMargin.toFixed(1)}% margin
            </p>
          </CardContent>
        </Card>

        {/* Budget Utilization */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Budget Utilization</CardTitle>
            <TrendingUp className="h-4 w-4 text-indigo-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{kpis.budgetUtilization.toFixed(1)}%</div>
            <p className="text-xs text-gray-600 mt-1">
              {formatCurrency(kpis.totalRevenue)} / {formatCurrency(kpis.totalBudget)}
            </p>
          </CardContent>
        </Card>

        {/* Average Productivity */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Productivity</CardTitle>
            <TrendingUp className="h-4 w-4 text-teal-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{kpis.avgProductivity.toFixed(2)}</div>
            <p className="text-xs text-gray-600 mt-1">
              sheets per day
            </p>
          </CardContent>
        </Card>

        {/* Total Cost */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Cost</CardTitle>
            <DollarSign className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(kpis.totalCost)}</div>
            <p className="text-xs text-gray-600 mt-1">
              labor costs
            </p>
          </CardContent>
        </Card>

        {/* Profit Margin */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Profit Margin</CardTitle>
            <TrendingUp className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{kpis.profitMargin.toFixed(1)}%</div>
            <p className="text-xs text-gray-600 mt-1">
              {formatCurrency(kpis.totalRevenue - kpis.totalCost)} profit
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Project Status Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Project Status Distribution</CardTitle>
            <CardDescription>Breakdown of projects by current status</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={projectStatusData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }) => `${name}: ${value}`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {projectStatusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Top Projects by Hours */}
        <Card>
          <CardHeader>
            <CardTitle>Top Projects by Hours</CardTitle>
            <CardDescription>Projects with most hours logged</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={projects.slice(0, 5)}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="projectCode" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="actualHours" fill="#3b82f6" name="Hours" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Project List */}
      <Card>
        <CardHeader>
          <CardTitle>Project Portfolio</CardTitle>
          <CardDescription>Detailed view of all projects with budget and performance metrics</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left p-2">Status</th>
                  <th className="text-left p-2">Project</th>
                  <th className="text-left p-2">Team Leader</th>
                  <th className="text-right p-2">Engineers</th>
                  <th className="text-right p-2">Hours</th>
                  <th className="text-right p-2">Budget</th>
                  <th className="text-right p-2">Actual Cost</th>
                  <th className="text-right p-2">Variance</th>
                  <th className="text-right p-2">Progress</th>
                </tr>
              </thead>
              <tbody>
                {projects.map((project) => (
                  <tr key={project.id} className="border-b hover:bg-gray-50">
                    <td className="p-2">
                      <div className="flex items-center gap-2">
                        {getStatusIcon(project.status)}
                        <span className="text-xs">{project.status}</span>
                      </div>
                    </td>
                    <td className="p-2">
                      <div>
                        <div className="font-medium">{project.projectCode}</div>
                        <div className="text-xs text-gray-600">{project.projectName}</div>
                      </div>
                    </td>
                    <td className="p-2 text-gray-700">{project.teamLeaderName}</td>
                    <td className="p-2 text-right">{project.engineerCount}</td>
                    <td className="p-2 text-right">{formatNumber(project.actualHours)}</td>
                    <td className="p-2 text-right">{formatCurrency(project.currentBudget)}</td>
                    <td className="p-2 text-right">{formatCurrency(project.actualCost)}</td>
                    <td className={`p-2 text-right font-medium ${getBudgetHealthColor(project.budgetVariancePercent)}`}>
                      {project.budgetVariancePercent > 0 ? '+' : ''}{project.budgetVariancePercent.toFixed(1)}%
                    </td>
                    <td className="p-2 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <div className="w-16 bg-gray-200 rounded-full h-2">
                          <div 
                            className="bg-blue-600 h-2 rounded-full" 
                            style={{ width: `${Math.min(100, project.completionPercent)}%` }}
                          ></div>
                        </div>
                        <span className="text-xs">{project.completionPercent.toFixed(0)}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
