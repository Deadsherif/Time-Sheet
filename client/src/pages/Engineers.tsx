import { useState } from "react";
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
import { toast } from "sonner";
import { 
  Plus, 
  Pencil, 
  Trash2, 
  Search, 
  Users,
  TrendingUp,
  DollarSign,
  FileText,
  Download
} from "lucide-react";
import { exportToExcel, formatCurrencyForExport } from "@/lib/exportUtils";

type EngineerFormData = {
  userId: string;
  employeeCode: string;
  department: "Structural" | "Mechanical" | "Electrical" | "Civil" | "Architectural";
  position: "Junior" | "Senior" | "Team Leader";
  hourlyRate: string;
  sheetProductionsYTD: string;
};

export default function Engineers() {
  const [searchTerm, setSearchTerm] = useState("");
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedEngineerId, setSelectedEngineerId] = useState<number | null>(null);
  const [formData, setFormData] = useState<EngineerFormData>({
    userId: "",
    employeeCode: "",
    department: "Structural",
    position: "Junior",
    hourlyRate: "0",
    sheetProductionsYTD: "0",
  });

  const utils = trpc.useUtils();
  const { data: engineers, isLoading } = trpc.engineers.list.useQuery();
  const { data: users } = trpc.users.list.useQuery();

  const createEngineer = trpc.engineers.createProfile.useMutation({
    onSuccess: () => {
      utils.engineers.list.invalidate();
      utils.dashboard.executive.invalidate();
      setIsCreateDialogOpen(false);
      resetForm();
      toast.success("Engineer profile created successfully");
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const updateEngineer = trpc.engineers.update.useMutation({
    onSuccess: () => {
      utils.engineers.list.invalidate();
      utils.dashboard.executive.invalidate();
      setIsEditDialogOpen(false);
      setSelectedEngineerId(null);
      toast.success("Engineer profile updated successfully");
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const deleteEngineer = trpc.engineers.delete.useMutation({
    onSuccess: () => {
      utils.engineers.list.invalidate();
      utils.dashboard.executive.invalidate();
      setIsDeleteDialogOpen(false);
      setSelectedEngineerId(null);
      toast.success("Engineer profile deleted successfully");
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const resetForm = () => {
    setFormData({
      userId: "",
      employeeCode: "",
      department: "Structural",
      position: "Junior",
      hourlyRate: "0",
      sheetProductionsYTD: "0",
    });
  };

  const handleCreate = () => {
    setIsCreateDialogOpen(true);
    resetForm();
  };

  const handleEdit = (engineerData: any) => {
    const { engineer } = engineerData;
    setSelectedEngineerId(engineer.id);
    setFormData({
      userId: engineer.userId?.toString() || "",
      employeeCode: engineer.employeeCode,
      department: engineer.department,
      position: engineer.position,
      hourlyRate: engineer.hourlyRate.toString(),
      sheetProductionsYTD: engineer.sheetProductionsYTD.toString(),
    });
    setIsEditDialogOpen(true);
  };

  const handleDelete = (engineerData: any) => {
    setSelectedEngineerId(engineerData.engineer.id);
    setIsDeleteDialogOpen(true);
  };

  const handleSubmitCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.userId) {
      toast.error("Please select a user");
      return;
    }
    createEngineer.mutate({
      userId: parseInt(formData.userId),
      employeeCode: formData.employeeCode,
      department: formData.department,
      position: formData.position,
      hourlyRate: parseInt(formData.hourlyRate),
      sheetProductionsYTD: parseInt(formData.sheetProductionsYTD),
    });
  };

  const handleSubmitEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEngineerId) return;
    
    updateEngineer.mutate({
      id: selectedEngineerId,
      data: {
        department: formData.department,
        position: formData.position,
        hourlyRate: parseInt(formData.hourlyRate),
        sheetProductionsYTD: parseInt(formData.sheetProductionsYTD),
      },
    });
  };

  const handleConfirmDelete = () => {
    if (!selectedEngineerId) return;
    deleteEngineer.mutate({ id: selectedEngineerId });
  };

  const getPositionColor = (position: string) => {
    switch (position) {
      case 'Team Leader':
        return 'bg-purple-100 text-purple-800';
      case 'Senior':
        return 'bg-blue-100 text-blue-800';
      case 'Junior':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const filteredEngineers = engineers?.filter(({ engineer, user }) =>
    engineer.employeeCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (user?.name && user.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
    engineer.department.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
    }).format(value);
  };

  const selectedEngineer = engineers?.find(e => e.engineer.id === selectedEngineerId);

  // Get users without engineer profiles for the create dialog
  const usersWithoutProfiles = users?.filter(user => 
    !engineers?.some(e => e.engineer.userId === user.id)
  ) || [];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading engineers...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Engineers</h1>
          <p className="text-gray-600 mt-2">Manage engineer profiles and performance tracking</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => {
              if (!engineers || engineers.length === 0) return;
              const exportData = engineers.map(({ engineer }) => ({
                employeeCode: engineer.employeeCode,
                department: engineer.department,
                position: engineer.position,
                hourlyRate: formatCurrencyForExport(engineer.hourlyRate),
                sheetProductionsYTD: engineer.sheetProductionsYTD,
                isActive: engineer.isActive ? "Yes" : "No",
              }));
              exportToExcel(
                exportData,
                [
                  { header: "Employee Code", key: "employeeCode", width: 15 },
                  { header: "Department", key: "department", width: 15 },
                  { header: "Position", key: "position", width: 15 },
                  { header: "Hourly Rate", key: "hourlyRate", width: 12 },
                  { header: "Sheets YTD", key: "sheetProductionsYTD", width: 12 },
                  { header: "Active", key: "isActive", width: 10 },
                ],
                `Engineers_${new Date().toISOString().split("T")[0]}`,
                "Engineers"
              );
            }}
          >
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
          <Button onClick={handleCreate}>
            <Plus className="h-4 w-4 mr-2" />
            New Engineer
          </Button>
        </div>
      </div>

      {/* Search */}
      <Card>
        <CardContent className="pt-6">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search by employee code, name, or department..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Engineers List */}
      <div className="grid grid-cols-1 gap-4">
        {filteredEngineers.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Users className="h-12 w-12 text-gray-400 mb-4" />
              <p className="text-gray-600 text-center">
                {searchTerm ? "No engineers found matching your search" : "No engineers yet. Create your first engineer profile!"}
              </p>
            </CardContent>
          </Card>
        ) : (
          filteredEngineers.map((engineerData) => {
            const { engineer, user } = engineerData;
            return (
              <Card key={engineer.id} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <CardTitle className="text-xl">{engineer.employeeCode}</CardTitle>
                        <div className={`px-2 py-1 rounded-full text-xs font-medium ${getPositionColor(engineer.position)}`}>
                          {engineer.position}
                        </div>
                      </div>
                      <CardDescription className="text-base font-medium text-gray-900">
                        {user?.name || "No user linked"}
                      </CardDescription>
                      {user?.email && (
                        <p className="text-sm text-gray-600 mt-1">{user.email}</p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => handleEdit(engineerData)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => handleDelete(engineerData)}>
                        <Trash2 className="h-4 w-4 text-red-600" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <p className="text-sm text-gray-600">Department</p>
                      <p className="font-medium">{engineer.department}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <DollarSign className="h-4 w-4 text-green-600" />
                      <div>
                        <p className="text-sm text-gray-600">Hourly Rate</p>
                        <p className="font-medium">{formatCurrency(engineer.hourlyRate)}/hr</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-blue-600" />
                      <div>
                        <p className="text-sm text-gray-600">Sheets Produced (YTD)</p>
                        <p className="font-medium">{engineer.sheetProductionsYTD}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <TrendingUp className="h-4 w-4 text-purple-600" />
                      <div>
                        <p className="text-sm text-gray-600">Performance</p>
                        <p className="font-medium">
                          {engineer.sheetProductionsYTD > 100 ? "Excellent" : 
                           engineer.sheetProductionsYTD > 50 ? "Good" : "Developing"}
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* Create Engineer Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Create Engineer Profile</DialogTitle>
            <DialogDescription>
              Add a new engineer profile to the system
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitCreate}>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="userId">User Account *</Label>
                <Select
                  value={formData.userId}
                  onValueChange={(value) => setFormData({ ...formData, userId: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select user account" />
                  </SelectTrigger>
                  <SelectContent>
                    {usersWithoutProfiles.length === 0 ? (
                      <SelectItem value="none" disabled>All users have profiles</SelectItem>
                    ) : (
                      usersWithoutProfiles.map((user) => (
                        <SelectItem key={user.id} value={user.id.toString()}>
                          {user.name || user.email || `User ${user.id}`}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="employeeCode">Employee Code *</Label>
                  <Input
                    id="employeeCode"
                    value={formData.employeeCode}
                    onChange={(e) => setFormData({ ...formData, employeeCode: e.target.value })}
                    required
                    placeholder="e.g., ENG001"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="position">Position *</Label>
                  <Select
                    value={formData.position}
                    onValueChange={(value: any) => setFormData({ ...formData, position: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Junior">Junior</SelectItem>
                      <SelectItem value="Senior">Senior</SelectItem>
                      <SelectItem value="Team Leader">Team Leader</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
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

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="hourlyRate">Hourly Rate (USD) *</Label>
                  <Input
                    id="hourlyRate"
                    type="number"
                    min="0"
                    step="10"
                    value={formData.hourlyRate}
                    onChange={(e) => setFormData({ ...formData, hourlyRate: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="sheetProductionsYTD">Sheets Produced (YTD)</Label>
                  <Input
                    id="sheetProductionsYTD"
                    type="number"
                    min="0"
                    value={formData.sheetProductionsYTD}
                    onChange={(e) => setFormData({ ...formData, sheetProductionsYTD: e.target.value })}
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createEngineer.isPending}>
                {createEngineer.isPending ? "Creating..." : "Create Engineer"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Engineer Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Engineer Profile</DialogTitle>
            <DialogDescription>
              Update engineer profile information
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitEdit}>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-employeeCode">Employee Code *</Label>
                  <Input
                    id="edit-employeeCode"
                    value={formData.employeeCode}
                    onChange={(e) => setFormData({ ...formData, employeeCode: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-position">Position *</Label>
                  <Select
                    value={formData.position}
                    onValueChange={(value: any) => setFormData({ ...formData, position: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Junior">Junior</SelectItem>
                      <SelectItem value="Senior">Senior</SelectItem>
                      <SelectItem value="Team Leader">Team Leader</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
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

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-hourlyRate">Hourly Rate (USD) *</Label>
                  <Input
                    id="edit-hourlyRate"
                    type="number"
                    min="0"
                    step="10"
                    value={formData.hourlyRate}
                    onChange={(e) => setFormData({ ...formData, hourlyRate: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-sheetProductionsYTD">Sheets Produced (YTD)</Label>
                  <Input
                    id="edit-sheetProductionsYTD"
                    type="number"
                    min="0"
                    value={formData.sheetProductionsYTD}
                    onChange={(e) => setFormData({ ...formData, sheetProductionsYTD: e.target.value })}
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={updateEngineer.isPending}>
                {updateEngineer.isPending ? "Updating..." : "Update Engineer"}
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
              This will permanently delete the engineer profile for "{selectedEngineer?.engineer.employeeCode}".
              This action cannot be undone and will affect all associated timesheets and data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleteEngineer.isPending ? "Deleting..." : "Delete Engineer"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
