import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { APP_LOGO, APP_TITLE, getLoginUrl } from "@/const";
import { 
  LayoutDashboard, 
  Clock, 
  FolderKanban, 
  Users, 
  CheckSquare,
  BarChart3,
  TrendingUp,
  PieChart,
  Timer,
  Target,
  Shield,
  AlertCircle,
  DollarSign,
  Settings,
  FileText
} from "lucide-react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";

export default function Home() {
  const { user, loading, isAuthenticated } = useAuth();
  
  // Check if user has engineer profile
  const { data: engineerProfile, isLoading: profileLoading, error: profileError } = trpc.engineers.getMyProfile.useQuery(
    undefined,
    { enabled: isAuthenticated, retry: false }
  );

  if (loading || profileLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardHeader className="text-center space-y-2">
            {APP_LOGO && (
              <div className="flex justify-center mb-4">
                <img src={APP_LOGO} alt="Logo" className="h-16 w-16" />
              </div>
            )}
            <CardTitle className="text-2xl">{APP_TITLE}</CardTitle>
            <CardDescription>
              Engineering project management and timesheet tracking system
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground text-center">
              Sign in to access your timesheets, projects, and performance dashboards.
            </p>
            <Button asChild className="w-full" size="lg">
              <a href={getLoginUrl()}>Sign In</a>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{APP_TITLE}</h1>
              <p className="text-sm text-gray-600">Your engineering project management hub</p>
            </div>
            <div className="text-right">
              <p className="text-sm font-medium text-gray-900">Welcome back, {user?.name}!</p>
              <p className="text-xs text-gray-600">{user?.email}</p>
              {engineerProfile && (
                <p className="text-xs text-blue-600 font-medium">
                  {engineerProfile.department} - {engineerProfile.position}
                </p>
              )}
              {user?.role && (
                <Badge variant="outline" className="mt-1">
                  {user.role === "admin" && "Administrator"}
                  {user.role === "executive" && "Executive"}
                  {user.role === "project_manager" && "Project Manager"}
                  {user.role === "engineer" && "Engineer"}
                </Badge>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Profile Setup Alert */}
        {profileError && (
          <Alert variant="destructive" className="mb-6">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Profile Setup Required</AlertTitle>
            <AlertDescription>
              Your engineer profile hasn't been created yet. Please contact your system administrator to set up your profile with:
              <ul className="list-disc list-inside mt-2 space-y-1">
                <li>Employee Code</li>
                <li>Department (Structural, Mechanical, Electrical, etc.)</li>
                <li>Position (Junior, Senior, Team Leader)</li>
                <li>Hourly Rate</li>
              </ul>
              <p className="mt-2 text-sm">
                Once your profile is created, you'll be able to access all timesheet and project management features.
              </p>
            </AlertDescription>
          </Alert>
        )}

        {/* Quick Actions */}
        <div className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Link href="/timesheets">
              <Card className="hover:shadow-lg transition-shadow cursor-pointer border-l-4 border-l-blue-500">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <Clock className="h-6 w-6 text-blue-600" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">My Timesheets</CardTitle>
                      <CardDescription>View and manage your weekly timesheets</CardDescription>
                    </div>
                  </div>
                </CardHeader>
              </Card>
            </Link>

            <Link href="/projects">
              <Card className="hover:shadow-lg transition-shadow cursor-pointer border-l-4 border-l-green-500">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-green-100 rounded-lg">
                      <FolderKanban className="h-6 w-6 text-green-600" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">Projects</CardTitle>
                      <CardDescription>Browse all active projects and assignments</CardDescription>
                    </div>
                  </div>
                </CardHeader>
              </Card>
            </Link>

            <Link href="/engineers">
              <Card className="hover:shadow-lg transition-shadow cursor-pointer border-l-4 border-l-purple-500">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-purple-100 rounded-lg">
                      <Users className="h-6 w-6 text-purple-600" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">Engineers</CardTitle>
                      <CardDescription>View team members and their performance</CardDescription>
                    </div>
                  </div>
                </CardHeader>
              </Card>
            </Link>

            <Link href={user?.role === 'admin' ? "/approvals/management" : "/approvals/team-leader"}>
              <Card className="cursor-pointer hover:shadow-lg transition-shadow border-l-4 border-orange-500">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-orange-100 rounded-lg">
                      <CheckSquare className="h-6 w-6 text-orange-600" />
                    </div>
                    <div>
                      <CardTitle>Approvals</CardTitle>
                      <CardDescription>
                        {user?.role === 'admin' ? 'Management approvals' : 'Review and approve pending assignments'}
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
              </Card>
            </Link>

            <Link href="/tasks">
              <Card className="hover:shadow-lg transition-shadow cursor-pointer border-l-4 border-l-indigo-500">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-indigo-100 rounded-lg">
                      <Target className="h-6 w-6 text-indigo-600" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">Tasks</CardTitle>
                      <CardDescription>Browse available task categories</CardDescription>
                    </div>
                  </div>
                </CardHeader>
              </Card>
            </Link>

            {user?.role === "admin" && (
              <>
                <Link href="/admin/users">
                  <Card className="hover:shadow-lg transition-shadow cursor-pointer border-l-4 border-l-red-500">
                    <CardHeader>
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-red-100 rounded-lg">
                          <Shield className="h-6 w-6 text-red-600" />
                        </div>
                        <div>
                          <CardTitle className="text-lg">User Management</CardTitle>
                          <CardDescription>Manage user roles and permissions</CardDescription>
                        </div>
                      </div>
                    </CardHeader>
                  </Card>
                </Link>
                
                <Link href="/admin/budget-management">
                  <Card className="hover:shadow-lg transition-shadow cursor-pointer border-l-4 border-l-emerald-500">
                    <CardHeader>
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-emerald-100 rounded-lg">
                          <Settings className="h-6 w-6 text-emerald-600" />
                        </div>
                        <div>
                          <CardTitle className="text-lg">Budget Management</CardTitle>
                          <CardDescription>Set project budgets and task allocations</CardDescription>
                        </div>
                      </div>
                    </CardHeader>
                  </Card>
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Management Dashboards */}
        <div>
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Management Dashboards</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Link href="/dashboard/executive">
              <Card className="hover:shadow-lg transition-shadow cursor-pointer bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-white rounded-lg shadow-sm">
                      <LayoutDashboard className="h-6 w-6 text-blue-600" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">Executive Dashboard</CardTitle>
                      <CardDescription>Company-wide KPIs and project portfolio overview</CardDescription>
                    </div>
                  </div>
                </CardHeader>
              </Card>
            </Link>

            <Link href="/dashboard/project-status">
              <Card className="hover:shadow-lg transition-shadow cursor-pointer bg-gradient-to-br from-green-50 to-green-100 border-green-200">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-white rounded-lg shadow-sm">
                      <TrendingUp className="h-6 w-6 text-green-600" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">Project Status</CardTitle>
                      <CardDescription>Detailed project performance and budget tracking</CardDescription>
                    </div>
                  </div>
                </CardHeader>
              </Card>
            </Link>

            <Link href="/dashboard/resource-allocation">
              <Card className="hover:shadow-lg transition-shadow cursor-pointer bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-white rounded-lg shadow-sm">
                      <Users className="h-6 w-6 text-purple-600" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">Resource Allocation</CardTitle>
                      <CardDescription>Engineer utilization and capacity planning</CardDescription>
                    </div>
                  </div>
                </CardHeader>
              </Card>
            </Link>

            <Link href="/dashboard/waste-time">
              <Card className="hover:shadow-lg transition-shadow cursor-pointer bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-white rounded-lg shadow-sm">
                      <PieChart className="h-6 w-6 text-orange-600" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">Waste Time Analysis</CardTitle>
                      <CardDescription>Non-billable time tracking and cost control</CardDescription>
                    </div>
                  </div>
                </CardHeader>
              </Card>
            </Link>

            <Link href="/dashboard/budget">
              <Card className="hover:shadow-lg transition-shadow cursor-pointer bg-gradient-to-br from-emerald-50 to-emerald-100 border-emerald-200">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-white rounded-lg shadow-sm">
                      <DollarSign className="h-6 w-6 text-emerald-600" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">Project Budget</CardTitle>
                      <CardDescription>Track project budgets and variance analysis</CardDescription>
                    </div>
                  </div>
                </CardHeader>
              </Card>
            </Link>

            <Link href="/dashboard/time-tracking">
              <Card className="hover:shadow-lg transition-shadow cursor-pointer bg-gradient-to-br from-indigo-50 to-indigo-100 border-indigo-200">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-white rounded-lg shadow-sm">
                      <Timer className="h-6 w-6 text-indigo-600" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">Time Tracking</CardTitle>
                      <CardDescription>Weekly, monthly, and yearly time analysis</CardDescription>
                    </div>
                  </div>
                </CardHeader>
              </Card>
            </Link>

            <Link href="/dashboard/sheet-production">
              <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                <CardHeader>
                  <div className="flex items-start gap-4">
                    <div className="p-3 bg-cyan-100 rounded-lg">
                      <FileText className="h-6 w-6 text-cyan-600" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">Sheet Production</CardTitle>
                      <CardDescription>Track shop drawing production and efficiency</CardDescription>
                    </div>
                  </div>
                </CardHeader>
              </Card>
            </Link>

            <Link href="/dashboard/project-hours">
              <Card className="hover:shadow-lg transition-shadow cursor-pointer bg-gradient-to-br from-teal-50 to-teal-100 border-teal-200">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-white rounded-lg shadow-sm">
                      <Clock className="h-6 w-6 text-teal-600" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">Project Hours Breakdown</CardTitle>
                      <CardDescription>Analyze hours by department and tasks with overtime tracking</CardDescription>
                    </div>
                  </div>
                </CardHeader>
              </Card>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
