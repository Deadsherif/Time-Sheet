import { useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { toast } from "sonner";
import { 
  Plus, 
  Pencil, 
  Trash2, 
  Search, 
  FolderKanban,
  CheckCircle,
  XCircle,
  Pause,
  AlertCircle,
  Download
} from "lucide-react";
import { exportToExcel, formatDateForExport, formatCurrencyForExport } from "@/lib/exportUtils";

type ProjectFormData = {
  projectCode: string;
  projectName: string;
  clientName: string;
  department: "Structural" | "Mechanical" | "Electrical" | "Civil" | "Architectural";
  status: "Active" | "Completed" | "On Hold" | "Cancelled";
  teamLeaderId: string;
  originalBudget: string;
  currentBudget: string;
  isFinalized: boolean;
  startDate: string;
  endDate: string;
};

export default function Projects() {
  const [searchTerm, setSearchTerm] = useState("");
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [formData, setFormData] = useState<ProjectFormData>({
    projectCode: "",
    projectName: "",
    clientName: "",
    department: "Structural",
    status: "Active",
    teamLeaderId: "",
    originalBudget: "0",
    currentBudget: "0",
    isFinalized: false,
    startDate: "",
    endDate: "",
  });

  const utils = trpc.useUtils();
  const { data: projects, isLoading } = trpc.projects.list.useQuery();
  const { data: engineers } = trpc.engineers.list.useQuery();

  const createProject = trpc.projects.create.useMutation({
    onSuccess: () => {
      utils.projects.list.invalidate();
      utils.dashboard.executive.invalidate();
      setIsCreateDialogOpen(false);
      resetForm();
      toast.success("Project created successfully");
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const updateProject = trpc.projects.update.useMutation({
    onSuccess: () => {
      utils.projects.list.invalidate();
      utils.dashboard.executive.invalidate();
      setIsEditDialogOpen(false);
      setSelectedProjectId(null);
      toast.success("Project updated successfully");
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const deleteProject = trpc.projects.delete.useMutation({
    onSuccess: () => {
      utils.projects.list.invalidate();
      utils.dashboard.executive.invalidate();
      setIsDeleteDialogOpen(false);
      setSelectedProjectId(null);
      toast.success("Project deleted successfully");
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const resetForm = () => {
    setFormData({
      projectCode: "",
      projectName: "",
      clientName: "",
      department: "Structural",
      status: "Active",
      teamLeaderId: "",
      originalBudget: "0",
      currentBudget: "0",
      isFinalized: false,
      startDate: "",
      endDate: "",
    });
  };

  const handleCreate = () => {
    setIsCreateDialogOpen(true);
    resetForm();
  };

  const handleEdit = (projectData: any) => {
    const { project } = projectData;
    setSelectedProjectId(project.id);
    setFormData({
      projectCode: project.projectCode,
      projectName: project.projectName,
      clientName: project.clientName || "",
      department: project.department,
      status: project.status,
      teamLeaderId: project.teamLeaderId.toString(),
      originalBudget: project.originalBudget.toString(),
      currentBudget: project.currentBudget.toString(),
      isFinalized: project.isFinalized,
      startDate: project.startDate ? new Date(project.startDate).toISOString().split('T')[0] : "",
      endDate: project.endDate ? new Date(project.endDate).toISOString().split('T')[0] : "",
    });
    setIsEditDialogOpen(true);
  };

  const handleDelete = (projectData: any) => {
    setSelectedProjectId(projectData.project.id);
    setIsDeleteDialogOpen(true);
  };

  const handleSubmitCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.teamLeaderId) {
      toast.error("Please select a team leader");
      return;
    }
    createProject.mutate({
      projectCode: formData.projectCode,
      projectName: formData.projectName,
      clientName: formData.clientName || undefined,
      department: formData.department,
      teamLeaderId: parseInt(formData.teamLeaderId),
      originalBudget: parseInt(formData.originalBudget),
      currentBudget: parseInt(formData.currentBudget),
      startDate: formData.startDate ? new Date(formData.startDate) : undefined,
      endDate: formData.endDate ? new Date(formData.endDate) : undefined,
    });
  };

  const handleSubmitEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProjectId || !formData.teamLeaderId) return;
    
    updateProject.mutate({
      id: selectedProjectId,
      data: {
        projectName: formData.projectName,
        clientName: formData.clientName || undefined,
        department: formData.department,
        status: formData.status,
        teamLeaderId: parseInt(formData.teamLeaderId),
        originalBudget: parseInt(formData.originalBudget),
        currentBudget: parseInt(formData.currentBudget),
        isFinalized: formData.isFinalized,
        startDate: formData.startDate ? new Date(formData.startDate) : undefined,
        endDate: formData.endDate ? new Date(formData.endDate) : undefined,
      },
    });
  };

  const handleConfirmDelete = () => {
    if (!selectedProjectId) return;
    deleteProject.mutate({ id: selectedProjectId });
  };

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

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Active':
        return 'bg-green-100 text-green-800';
      case 'Completed':
        return 'bg-blue-100 text-blue-800';
      case 'On Hold':
        return 'bg-yellow-100 text-yellow-800';
      case 'Cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const filteredProjects = projects?.filter(({ project }) =>
    project.projectCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
    project.projectName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (project.clientName && project.clientName.toLowerCase().includes(searchTerm.toLowerCase()))
  ) || [];

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
    }).format(value);
  };

  const formatDate = (date: Date | null) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString();
  };

  const selectedProject = projects?.find(p => p.project.id === selectedProjectId);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading projects...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Projects</h1>
          <p className="text-gray-600 mt-2">Manage all engineering projects and assignments</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => {
              if (!projects || projects.length === 0) return;
              const exportData = projects.map(({ project, teamLeader }) => ({
                projectCode: project.projectCode,
                projectName: project.projectName,
                clientName: project.clientName || "",
                department: project.department,
                status: project.status,
                teamLeader: teamLeader?.employeeCode || "",
                originalBudget: formatCurrencyForExport(project.originalBudget),
                currentBudget: formatCurrencyForExport(project.currentBudget),
                isFinalized: project.isFinalized ? "Yes" : "No",
                startDate: formatDateForExport(project.startDate),
                endDate: formatDateForExport(project.endDate),
              }));
              exportToExcel(
                exportData,
                [
                  { header: "Project Code", key: "projectCode", width: 15 },
                  { header: "Project Name", key: "projectName", width: 25 },
                  { header: "Client", key: "clientName", width: 20 },
                  { header: "Department", key: "department", width: 15 },
                  { header: "Status", key: "status", width: 12 },
                  { header: "Team Leader", key: "teamLeader", width: 20 },
                  { header: "Original Budget", key: "originalBudget", width: 15 },
                  { header: "Current Budget", key: "currentBudget", width: 15 },
                  { header: "Finalized", key: "isFinalized", width: 10 },
                  { header: "Start Date", key: "startDate", width: 12 },
                  { header: "End Date", key: "endDate", width: 12 },
                ],
                `Projects_${new Date().toISOString().split("T")[0]}`,
                "Projects"
              );
            }}
          >
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
          <Button onClick={handleCreate}>
            <Plus className="h-4 w-4 mr-2" />
            New Project
          </Button>
        </div>
      </div>

      {/* Search */}
      <Card>
        <CardContent className="pt-6">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search by project code, name, or client..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Projects List */}
      <div className="grid grid-cols-1 gap-4">
        {filteredProjects.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <FolderKanban className="h-12 w-12 text-gray-400 mb-4" />
              <p className="text-gray-600 text-center">
                {searchTerm ? "No projects found matching your search" : "No projects yet. Create your first project!"}
              </p>
            </CardContent>
          </Card>
        ) : (
          filteredProjects.map((projectData) => {
            const { project, teamLeader, teamLeaderUser } = projectData;
            return (
              <Card key={project.id} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <CardTitle className="text-xl">{project.projectCode}</CardTitle>
                        <div className={`px-2 py-1 rounded-full text-xs font-medium flex items-center gap-1 ${getStatusColor(project.status)}`}>
                          {getStatusIcon(project.status)}
                          {project.status}
                        </div>
                        {project.isFinalized && (
                          <div className="px-2 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                            Finalized
                          </div>
                        )}
                      </div>
                      <CardDescription className="text-base font-medium text-gray-900">
                        {project.projectName}
                      </CardDescription>
                      {project.clientName && (
                        <p className="text-sm text-gray-600 mt-1">Client: {project.clientName}</p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Link href={`/projects/${project.id}`}>
                        <Button variant="outline" size="sm">
                          View Details
                        </Button>
                      </Link>
                      <Button variant="outline" size="sm" onClick={() => handleEdit(projectData)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => handleDelete(projectData)}>
                        <Trash2 className="h-4 w-4 text-red-600" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <p className="text-sm text-gray-600">Team Leader</p>
                      <p className="font-medium">{teamLeaderUser?.name || "Unassigned"}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Department</p>
                      <p className="font-medium">{project.department}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Original Budget</p>
                      <p className="font-medium">{formatCurrency(project.originalBudget)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Current Budget</p>
                      <p className="font-medium">{formatCurrency(project.currentBudget)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Start Date</p>
                      <p className="font-medium">{formatDate(project.startDate)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">End Date</p>
                      <p className="font-medium">{formatDate(project.endDate)}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* Create Project Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create New Project</DialogTitle>
            <DialogDescription>
              Add a new engineering project to the system
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitCreate}>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="projectCode">Project Code *</Label>
                  <Input
                    id="projectCode"
                    value={formData.projectCode}
                    onChange={(e) => setFormData({ ...formData, projectCode: e.target.value })}
                    required
                    placeholder="e.g., PRJ001"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="status">Status *</Label>
                  <Select
                    value={formData.status}
                    onValueChange={(value: any) => setFormData({ ...formData, status: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Active">Active</SelectItem>
                      <SelectItem value="Completed">Completed</SelectItem>
                      <SelectItem value="On Hold">On Hold</SelectItem>
                      <SelectItem value="Cancelled">Cancelled</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="projectName">Project Name *</Label>
                <Input
                  id="projectName"
                  value={formData.projectName}
                  onChange={(e) => setFormData({ ...formData, projectName: e.target.value })}
                  required
                  placeholder="e.g., City Bridge Redesign"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="clientName">Client</Label>
                <Input
                  id="clientName"
                  value={formData.clientName}
                  onChange={(e) => setFormData({ ...formData, clientName: e.target.value })}
                  placeholder="e.g., City Municipality"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="department">Department *</Label>
                <Select
                  value={formData.department}
                  onValueChange={(value: any) => setFormData({ ...formData, department: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Structural">Structural</SelectItem>
                    <SelectItem value="Mechanical">Mechanical</SelectItem>
                    <SelectItem value="Electrical">Electrical</SelectItem>
                    <SelectItem value="Civil">Civil</SelectItem>
                    <SelectItem value="Architectural">Architectural</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="teamLeader">Team Leader *</Label>
                <Select
                  value={formData.teamLeaderId}
                  onValueChange={(value) => setFormData({ ...formData, teamLeaderId: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select team leader" />
                  </SelectTrigger>
                  <SelectContent>
                    {engineers?.filter(({ engineer }) => 
                      engineer.position === "Team Leader" || engineer.position === "Senior"
                    ).map(({ engineer, user }) => (
                      <SelectItem key={engineer.id} value={engineer.id.toString()}>
                        {user?.name || engineer.employeeCode} - {engineer.department}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="originalBudget">Original Budget (USD) *</Label>
                  <Input
                    id="originalBudget"
                    type="number"
                    min="0"
                    step="1000"
                    value={formData.originalBudget}
                    onChange={(e) => setFormData({ ...formData, originalBudget: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="currentBudget">Current Budget (USD) *</Label>
                  <Input
                    id="currentBudget"
                    type="number"
                    min="0"
                    step="1000"
                    value={formData.currentBudget}
                    onChange={(e) => setFormData({ ...formData, currentBudget: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="startDate">Start Date</Label>
                  <Input
                    id="startDate"
                    type="date"
                    value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="endDate">End Date</Label>
                  <Input
                    id="endDate"
                    type="date"
                    value={formData.endDate}
                    onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                  />
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="isFinalized"
                  checked={formData.isFinalized}
                  onChange={(e) => setFormData({ ...formData, isFinalized: e.target.checked })}
                  className="rounded"
                />
                <Label htmlFor="isFinalized" className="cursor-pointer">
                  Mark as finalized (no new tasks can be added)
                </Label>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createProject.isPending}>
                {createProject.isPending ? "Creating..." : "Create Project"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Project Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Project</DialogTitle>
            <DialogDescription>
              Update project information
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitEdit}>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-projectCode">Project Code *</Label>
                  <Input
                    id="edit-projectCode"
                    value={formData.projectCode}
                    onChange={(e) => setFormData({ ...formData, projectCode: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-status">Status *</Label>
                  <Select
                    value={formData.status}
                    onValueChange={(value: any) => setFormData({ ...formData, status: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Active">Active</SelectItem>
                      <SelectItem value="Completed">Completed</SelectItem>
                      <SelectItem value="On Hold">On Hold</SelectItem>
                      <SelectItem value="Cancelled">Cancelled</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-projectName">Project Name *</Label>
                <Input
                  id="edit-projectName"
                  value={formData.projectName}
                  onChange={(e) => setFormData({ ...formData, projectName: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-clientName">Client</Label>
                <Input
                  id="edit-clientName"
                  value={formData.clientName}
                  onChange={(e) => setFormData({ ...formData, clientName: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-department">Department *</Label>
                <Select
                  value={formData.department}
                  onValueChange={(value: any) => setFormData({ ...formData, department: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Structural">Structural</SelectItem>
                    <SelectItem value="Mechanical">Mechanical</SelectItem>
                    <SelectItem value="Electrical">Electrical</SelectItem>
                    <SelectItem value="Civil">Civil</SelectItem>
                    <SelectItem value="Architectural">Architectural</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-teamLeader">Team Leader *</Label>
                <Select
                  value={formData.teamLeaderId}
                  onValueChange={(value) => setFormData({ ...formData, teamLeaderId: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select team leader" />
                  </SelectTrigger>
                  <SelectContent>
                    {engineers?.filter(({ engineer }) => 
                      engineer.position === "Team Leader" || engineer.position === "Senior"
                    ).map(({ engineer, user }) => (
                      <SelectItem key={engineer.id} value={engineer.id.toString()}>
                        {user?.name || engineer.employeeCode} - {engineer.department}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-originalBudget">Original Budget (USD) *</Label>
                  <Input
                    id="edit-originalBudget"
                    type="number"
                    min="0"
                    step="1000"
                    value={formData.originalBudget}
                    onChange={(e) => setFormData({ ...formData, originalBudget: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-currentBudget">Current Budget (USD) *</Label>
                  <Input
                    id="edit-currentBudget"
                    type="number"
                    min="0"
                    step="1000"
                    value={formData.currentBudget}
                    onChange={(e) => setFormData({ ...formData, currentBudget: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-startDate">Start Date</Label>
                  <Input
                    id="edit-startDate"
                    type="date"
                    value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-endDate">End Date</Label>
                  <Input
                    id="edit-endDate"
                    type="date"
                    value={formData.endDate}
                    onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                  />
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="edit-isFinalized"
                  checked={formData.isFinalized}
                  onChange={(e) => setFormData({ ...formData, isFinalized: e.target.checked })}
                  className="rounded"
                />
                <Label htmlFor="edit-isFinalized" className="cursor-pointer">
                  Mark as finalized (no new tasks can be added)
                </Label>
              </div>

              {formData.isFinalized && (
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    Finalizing a project will flag any tasks added after finalization as low performance indicators.
                  </AlertDescription>
                </Alert>
              )}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={updateProject.isPending}>
                {updateProject.isPending ? "Updating..." : "Update Project"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the project "{selectedProject?.project.projectName}" ({selectedProject?.project.projectCode}).
              This action cannot be undone and will affect all associated timesheets and data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleteProject.isPending ? "Deleting..." : "Delete Project"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
