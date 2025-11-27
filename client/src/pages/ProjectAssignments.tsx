import { useState } from "react";
import { useParams } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";
import { Plus, Trash2, Settings, CheckCircle, XCircle, Clock } from "lucide-react";

export default function ProjectAssignments() {
  const params = useParams();
  const projectId = parseInt(params.id as string);
  
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [selectedEngineerId, setSelectedEngineerId] = useState<string>("");
  const [allocatedHours, setAllocatedHours] = useState<string>("");
  const [role, setRole] = useState<string>("Engineer");

  const utils = trpc.useUtils();

  // Fetch project details
  const { data: project } = trpc.projects.getById.useQuery({ id: projectId });

  // Fetch assignments
  const { data: assignments, isLoading } = trpc.assignments.getByProject.useQuery({
    projectId,
  });

  // Fetch all engineers
  const { data: engineers } = trpc.engineers.list.useQuery();

  // Mutations
  const assignMutation = trpc.assignments.bulkAssign.useMutation({
    onSuccess: () => {
      toast.success("Engineer assigned successfully");
      utils.assignments.getByProject.invalidate({ projectId });
      setIsAddDialogOpen(false);
      setSelectedEngineerId("");
      setAllocatedHours("");
      setRole("Engineer");
    },
    onError: (error) => {
      toast.error(`Failed to assign engineer: ${error.message}`);
    },
  });

  const deleteMutation = trpc.assignments.delete.useMutation({
    onSuccess: () => {
      toast.success("Assignment removed");
      utils.assignments.getByProject.invalidate({ projectId });
    },
    onError: (error) => {
      toast.error(`Failed to remove assignment: ${error.message}`);
    },
  });

  const handleAssignEngineer = () => {
    if (!selectedEngineerId || !allocatedHours) {
      toast.error("Please fill in all fields");
      return;
    }

    assignMutation.mutate({
      projectId,
      assignments: [
        {
          engineerId: parseInt(selectedEngineerId),
          allocatedHours: parseInt(allocatedHours),
          role,
        },
      ],
    });
  };

  const handleDeleteAssignment = (assignmentId: number) => {
    if (confirm("Are you sure you want to remove this assignment?")) {
      deleteMutation.mutate({ assignmentId });
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "approved":
        return (
          <Badge className="bg-green-100 text-green-800">
            <CheckCircle className="h-3 w-3 mr-1" />
            Approved
          </Badge>
        );
      case "rejected":
        return (
          <Badge className="bg-red-100 text-red-800">
            <XCircle className="h-3 w-3 mr-1" />
            Rejected
          </Badge>
        );
      default:
        return (
          <Badge className="bg-yellow-100 text-yellow-800">
            <Clock className="h-3 w-3 mr-1" />
            Pending
          </Badge>
        );
    }
  };

  // Filter out already assigned engineers
  const availableEngineers = engineers?.filter(
    (eng) => !assignments?.some((a) => a.assignment.engineerId === eng.engineer.id)
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Engineer Assignments</CardTitle>
              <CardDescription>
                {project?.project.projectName} - Manage engineer assignments and hour allocations
              </CardDescription>
            </div>
            <Button onClick={() => setIsAddDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Assign Engineer
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {assignments && assignments.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Engineer</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Allocated Hours</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Assigned Date</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {assignments.map((item) => (
                  <TableRow key={item.assignment.id}>
                    <TableCell className="font-medium">
                      {item.user?.name || "Unknown"}
                    </TableCell>
                    <TableCell>{item.engineer?.department || "—"}</TableCell>
                    <TableCell>{item.assignment.role || "Engineer"}</TableCell>
                    <TableCell>
                      {item.assignment.allocatedHours
                        ? `${item.assignment.allocatedHours}h`
                        : "—"}
                    </TableCell>
                    <TableCell>{getStatusBadge(item.assignment.approvalStatus)}</TableCell>
                    <TableCell>
                      {new Date(item.assignment.assignedAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            // TODO: Open task allocation dialog
                            toast.info("Task allocation coming soon");
                          }}
                        >
                          <Settings className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteAssignment(item.assignment.id)}
                        >
                          <Trash2 className="h-4 w-4 text-red-600" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-12">
              <p className="text-muted-foreground mb-4">
                No engineers assigned to this project yet
              </p>
              <Button onClick={() => setIsAddDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Assign First Engineer
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add Engineer Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign Engineer to Project</DialogTitle>
            <DialogDescription>
              Select an engineer and allocate hours for this project
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="engineer">Engineer</Label>
              <Select value={selectedEngineerId} onValueChange={setSelectedEngineerId}>
                <SelectTrigger id="engineer">
                  <SelectValue placeholder="Select an engineer" />
                </SelectTrigger>
                <SelectContent>
                  {availableEngineers?.map((eng) => (
                    <SelectItem key={eng.engineer.id} value={eng.engineer.id.toString()}>
                      {eng.user?.name || "Unknown"} - {eng.engineer.department}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="hours">Allocated Hours</Label>
              <Input
                id="hours"
                type="number"
                placeholder="e.g., 120"
                value={allocatedHours}
                onChange={(e) => setAllocatedHours(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="role">Role</Label>
              <Input
                id="role"
                placeholder="e.g., Engineer, Senior Engineer"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleAssignEngineer} disabled={assignMutation.isPending}>
              {assignMutation.isPending ? "Assigning..." : "Assign Engineer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
