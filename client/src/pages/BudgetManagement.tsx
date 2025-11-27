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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { trpc } from "@/lib/trpc";
import { 
  Settings, 
  Plus, 
  Edit, 
  Save,
  X,
  Clock,
  Briefcase
} from "lucide-react";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function BudgetManagement() {
  const { user, loading: authLoading } = useAuth();
  const [selectedProject, setSelectedProject] = useState<number | null>(null);
  const [editingBudget, setEditingBudget] = useState<number | null>(null);
  const [budgetValue, setBudgetValue] = useState<string>("");
  const [showTaskAllocation, setShowTaskAllocation] = useState(false);
  const [taskAllocations, setTaskAllocations] = useState<Record<number, string>>({});

  const utils = trpc.useUtils();

  // Fetch projects
  const { data: projects, isLoading: projectsLoading } = trpc.projects.list.useQuery();
  
  // Fetch tasks
  const { data: tasks } = trpc.tasks.list.useQuery();
  
  // Fetch project task budgets
  const { data: projectTaskBudgets } = trpc.projects.getTaskBudgets.useQuery(
    { projectId: selectedProject! },
    { enabled: selectedProject !== null }
  );

  // Update project budget mutation
  const updateProjectMutation = trpc.projects.update.useMutation({
    onSuccess: () => {
      toast.success("Project budget updated successfully");
      setEditingBudget(null);
      utils.projects.list.invalidate();
    },
    onError: (error) => {
      toast.error(`Failed to update budget: ${error.message}`);
    },
  });

  // Set task budget mutation
  const setTaskBudgetMutation = trpc.projects.setTaskBudget.useMutation({
    onSuccess: () => {
      toast.success("Task budget allocated successfully");
      utils.projects.getTaskBudgets.invalidate();
    },
    onError: (error) => {
      toast.error(`Failed to allocate task budget: ${error.message}`);
    },
  });

  const handleSaveProjectBudget = (projectId: number) => {
    const hours = parseInt(budgetValue);
    if (isNaN(hours) || hours <= 0) {
      toast.error("Please enter a valid number of hours");
      return;
    }

    updateProjectMutation.mutate({
      id: projectId,
      data: {
        budgetedHours: hours,
      },
    });
  };

  const handleOpenTaskAllocation = (projectId: number) => {
    setSelectedProject(projectId);
    setShowTaskAllocation(true);
    
    // Initialize task allocations with existing budgets
    if (projectTaskBudgets) {
      const allocations: Record<number, string> = {};
      projectTaskBudgets.forEach((budget) => {
        if (budget.taskId) {
          allocations[budget.taskId] = budget.budgetedHours?.toString() || "";
        }
      });
      setTaskAllocations(allocations);
    }
  };

  const handleSaveTaskAllocations = () => {
    if (!selectedProject) return;

    const promises = Object.entries(taskAllocations).map(([taskId, hours]) => {
      const hoursNum = parseInt(hours);
      if (isNaN(hoursNum) || hoursNum <= 0) return Promise.resolve();

      return setTaskBudgetMutation.mutateAsync({
        projectId: selectedProject,
        taskId: parseInt(taskId),
        budgetedHours: hoursNum,
      });
    });

    Promise.all(promises).then(() => {
      setShowTaskAllocation(false);
      setSelectedProject(null);
      setTaskAllocations({});
    });
  };

  const billableTasks = tasks?.filter(t => t.taskType === "Billable") || [];
  const totalAllocated = Object.values(taskAllocations).reduce((sum, val) => {
    const num = parseInt(val);
    return sum + (isNaN(num) ? 0 : num);
  }, 0);

  const selectedProjectData = projects?.find(p => p.project.id === selectedProject)?.project;

  if (authLoading || projectsLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      </DashboardLayout>
    );
  }

  if (user?.role !== "admin") {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <p className="text-lg font-semibold">Access Denied</p>
            <p className="text-sm text-muted-foreground">Only administrators can manage budgets</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold">Budget Management</h1>
          <p className="text-muted-foreground">
            Set and manage project budgets and task allocations
          </p>
        </div>

        {/* Projects Table */}
        <Card>
          <CardHeader>
            <CardTitle>Project Budgets</CardTitle>
            <CardDescription>
              Configure budgeted hours for each project and allocate to tasks
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Project</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Budgeted Hours</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {!projects || projects.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground">
                      No projects found
                    </TableCell>
                  </TableRow>
                ) : (
                  projects.map((item) => {
                    const project = item.project;
                    return (
                    <TableRow key={project.id}>
                      <TableCell>
                        <div>
                          <div className="font-semibold">{project.projectName}</div>
                          <div className="text-sm text-muted-foreground">{project.projectCode}</div>
                        </div>
                      </TableCell>
                      <TableCell>{project.clientName || "—"}</TableCell>
                      <TableCell>
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                          project.status === "Active" ? "bg-green-100 text-green-800" :
                          project.status === "On Hold" ? "bg-yellow-100 text-yellow-800" :
                          project.status === "Completed" ? "bg-blue-100 text-blue-800" :
                          "bg-gray-100 text-gray-800"
                        }`}>
                          {project.status}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        {editingBudget === project.id ? (
                          <div className="flex items-center justify-end gap-2">
                            <Input
                              type="number"
                              value={budgetValue}
                              onChange={(e) => setBudgetValue(e.target.value)}
                              className="w-24"
                              placeholder="Hours"
                              autoFocus
                            />
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleSaveProjectBudget(project.id)}
                              disabled={updateProjectMutation.isPending}
                            >
                              <Save className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setEditingBudget(null);
                                setBudgetValue("");
                              }}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-end gap-2">
                            <span className="font-semibold">
                              {project.budgetedHours ? `${project.budgetedHours}h` : "—"}
                            </span>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setEditingBudget(project.id);
                                setBudgetValue(project.budgetedHours?.toString() || "");
                              }}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleOpenTaskAllocation(project.id)}
                          disabled={!project.budgetedHours}
                        >
                          <Settings className="h-4 w-4 mr-2" />
                          Allocate Tasks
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

        {/* Task Allocation Dialog */}
        <Dialog open={showTaskAllocation} onOpenChange={setShowTaskAllocation}>
          <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                Task Budget Allocation - {selectedProjectData?.projectName}
              </DialogTitle>
              <DialogDescription>
                Allocate budgeted hours to specific tasks for this project
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-6">
              {/* Summary */}
              <div className="grid gap-4 md:grid-cols-3">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Project Budget</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      {selectedProjectData?.budgetedHours || 0}h
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Allocated</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{totalAllocated}h</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Remaining</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className={`text-2xl font-bold ${
                      (selectedProjectData?.budgetedHours || 0) - totalAllocated < 0
                        ? "text-red-600"
                        : "text-green-600"
                    }`}>
                      {(selectedProjectData?.budgetedHours || 0) - totalAllocated}h
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Task Allocation Table */}
              <div>
                <h3 className="text-lg font-semibold mb-4">Billable Tasks</h3>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Task</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead className="text-right">Budgeted Hours</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {billableTasks.map((task) => (
                      <TableRow key={task.id}>
                        <TableCell>
                          <div className="font-medium">{task.taskName}</div>
                          <div className="text-sm text-muted-foreground">{task.taskCode}</div>
                        </TableCell>
                        <TableCell>{task.category}</TableCell>
                        <TableCell className="text-right">
                          <Input
                            type="number"
                            value={taskAllocations[task.id] || ""}
                            onChange={(e) => setTaskAllocations({
                              ...taskAllocations,
                              [task.id]: e.target.value,
                            })}
                            className="w-24 ml-auto"
                            placeholder="0"
                            min="0"
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setShowTaskAllocation(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleSaveTaskAllocations}
                disabled={setTaskBudgetMutation.isPending}
              >
                <Save className="h-4 w-4 mr-2" />
                Save Allocations
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
