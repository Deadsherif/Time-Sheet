import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, TrendingUp } from "lucide-react";
import { trpc } from "@/lib/trpc";

interface Props {
  projectId: number;
}

export default function ProjectDetail({ projectId }: Props) {
  const { data: project, isLoading } = trpc.projects.getById.useQuery({ id: projectId });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">Project Not Found</h1>
        <p className="text-muted-foreground">The requested project could not be found.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">{project.project.projectName}</h1>
          <p className="text-muted-foreground">
            {project.project.projectCode} • {project.project.department}
          </p>
        </div>
        <div className="flex gap-2">
          <Link href={`/projects/${projectId}/assignments`}>
            <Button>
              <Users className="h-4 w-4 mr-2" />
              Manage Assignments
            </Button>
          </Link>
          <Link href={`/projects/${projectId}/variation-orders`}>
            <Button variant="outline">
              <TrendingUp className="h-4 w-4 mr-2" />
              Variation Orders
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Project Info</CardTitle>
            <CardDescription>Basic project details</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <div>
              <p className="text-sm text-muted-foreground">Client</p>
              <p className="font-medium">{project.project.clientName || "—"}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Status</p>
              <p className="font-medium">{project.project.status}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Start Date</p>
              <p className="font-medium">
                {project.project.startDate
                  ? new Date(project.project.startDate).toLocaleDateString()
                  : "—"}
              </p>
            </div>
            {project.project.endDate && (
              <div>
                <p className="text-sm text-muted-foreground">End Date</p>
                <p className="font-medium">
                  {new Date(project.project.endDate as Date).toLocaleDateString()}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Team Leader</CardTitle>
            <CardDescription>Project team leader information</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <div>
              <p className="text-sm text-muted-foreground">Name</p>
              <p className="font-medium">{project.teamLeaderUser?.name || "—"}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Department</p>
              <p className="font-medium">{project.teamLeader?.department || "—"}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Position</p>
              <p className="font-medium">{project.teamLeader?.position || "—"}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Budget</CardTitle>
            <CardDescription>Project budget information</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <div>
              <p className="text-sm text-muted-foreground">Original Budget</p>
              <p className="font-medium">
                ${project.project.originalBudget?.toLocaleString() || "—"}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Current Budget</p>
              <p className="font-medium">
                ${project.project.currentBudget?.toLocaleString() || "—"}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Budgeted Hours</p>
              <p className="font-medium">
                {project.project.budgetedHours ? `${project.project.budgetedHours}h` : "—"}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>


    </div>
  );
}
