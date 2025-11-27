import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { CheckCircle, XCircle, Clock, MessageSquare, Users } from "lucide-react";

export default function TeamLeaderApprovals() {
  const [selectedAssignments, setSelectedAssignments] = useState<number[]>([]);
  const [feedbackDialog, setFeedbackDialog] = useState<{
    open: boolean;
    assignmentId: number | null;
    action: "approve" | "reject" | null;
    engineerName: string;
    projectName: string;
  }>({
    open: false,
    assignmentId: null,
    action: null,
    engineerName: "",
    projectName: "",
  });
  const [feedbackNotes, setFeedbackNotes] = useState("");

  const { data: pendingAssignments, isLoading } = trpc.assignments.getPending.useQuery();
  const utils = trpc.useUtils();

  const approveMutation = trpc.assignments.approve.useMutation({
    onSuccess: () => {
      utils.assignments.getPending.invalidate();
      toast.success("Assignment approved successfully");
      closeFeedbackDialog();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const rejectMutation = trpc.assignments.reject.useMutation({
    onSuccess: () => {
      utils.assignments.getPending.invalidate();
      toast.success("Assignment rejected");
      closeFeedbackDialog();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const handleApprove = (assignmentId: number, engineerName: string, projectName: string) => {
    setFeedbackDialog({
      open: true,
      assignmentId,
      action: "approve",
      engineerName,
      projectName,
    });
  };

  const handleReject = (assignmentId: number, engineerName: string, projectName: string) => {
    setFeedbackDialog({
      open: true,
      assignmentId,
      action: "reject",
      engineerName,
      projectName,
    });
  };

  const closeFeedbackDialog = () => {
    setFeedbackDialog({
      open: false,
      assignmentId: null,
      action: null,
      engineerName: "",
      projectName: "",
    });
    setFeedbackNotes("");
  };

  const submitFeedback = () => {
    if (!feedbackDialog.assignmentId || !feedbackDialog.action) return;

    if (feedbackDialog.action === "approve") {
      approveMutation.mutate({
        assignmentId: feedbackDialog.assignmentId,
        notes: feedbackNotes || undefined,
      });
    } else {
      if (!feedbackNotes.trim()) {
        toast.error("Please provide feedback for rejection");
        return;
      }
      rejectMutation.mutate({
        assignmentId: feedbackDialog.assignmentId,
        notes: feedbackNotes,
      });
    }
  };

  const handleBulkApprove = () => {
    if (selectedAssignments.length === 0) {
      toast.error("Please select assignments to approve");
      return;
    }

    // Approve selected assignments one by one
    Promise.all(
      selectedAssignments.map((id) =>
        approveMutation.mutateAsync({ assignmentId: id, notes: "Bulk approved" })
      )
    ).then(() => {
      setSelectedAssignments([]);
      toast.success(`${selectedAssignments.length} assignments approved`);
    });
  };

  const toggleSelection = (assignmentId: number) => {
    setSelectedAssignments((prev) =>
      prev.includes(assignmentId)
        ? prev.filter((id) => id !== assignmentId)
        : [...prev, assignmentId]
    );
  };

  const toggleSelectAll = () => {
    if (!pendingAssignments) return;
    
    if (selectedAssignments.length === pendingAssignments.length) {
      setSelectedAssignments([]);
    } else {
      setSelectedAssignments(pendingAssignments.map((a) => a.assignment.id));
    }
  };

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  const groupedByProject = pendingAssignments?.reduce((acc, item) => {
    if (!item.project) return acc;
    const projectName = item.project.projectName;
    if (!acc[projectName]) {
      acc[projectName] = [];
    }
    acc[projectName].push(item);
    return acc;
  }, {} as Record<string, typeof pendingAssignments>);

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Team Leader Approvals</h1>
          <p className="text-gray-600 mt-2">
            Review and approve engineer assignments for your projects
          </p>
        </div>
        {selectedAssignments.length > 0 && (
          <Button onClick={handleBulkApprove} disabled={approveMutation.isPending}>
            <CheckCircle className="h-4 w-4 mr-2" />
            Approve Selected ({selectedAssignments.length})
          </Button>
        )}
      </div>

      {/* Summary Card */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <div>
            <CardTitle className="text-sm font-medium">Pending Approvals</CardTitle>
            <CardDescription>Assignments waiting for your review</CardDescription>
          </div>
          <Clock className="h-8 w-8 text-orange-600" />
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold">{pendingAssignments?.length || 0}</div>
        </CardContent>
      </Card>

      {/* Pending Assignments by Project */}
      {!pendingAssignments || pendingAssignments.length === 0 ? (
        <Card>
          <CardContent className="py-12">
            <div className="text-center text-gray-500">
              <CheckCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No pending approvals</p>
              <p className="text-sm mt-2">All engineer assignments have been reviewed</p>
            </div>
          </CardContent>
        </Card>
      ) : (
        Object.entries(groupedByProject || {}).map(([projectName, assignments]) => (
          <Card key={projectName}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    {projectName}
                  </CardTitle>
                  <CardDescription>
                    {assignments[0].project?.projectCode || ""} • {assignments.length} pending assignment
                    {assignments.length !== 1 ? "s" : ""}
                  </CardDescription>
                </div>
                <Checkbox
                  checked={assignments.every((a) =>
                    selectedAssignments.includes(a.assignment.id)
                  )}
                  onCheckedChange={() => {
                    const allSelected = assignments.every((a) =>
                      selectedAssignments.includes(a.assignment.id)
                    );
                    if (allSelected) {
                      setSelectedAssignments((prev) =>
                        prev.filter((id) => !assignments.some((a) => a.assignment.id === id))
                      );
                    } else {
                      setSelectedAssignments((prev) => [
                        ...prev,
                        ...assignments
                          .map((a) => a.assignment.id)
                          .filter((id) => !prev.includes(id)),
                      ]);
                    }
                  }}
                />
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">
                      <Checkbox
                        checked={assignments.every((a) =>
                          selectedAssignments.includes(a.assignment.id)
                        )}
                        onCheckedChange={toggleSelectAll}
                      />
                    </TableHead>
                    <TableHead>Engineer</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead className="text-right">Allocated Hours</TableHead>
                    <TableHead>Assigned Date</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {assignments.map((item) => (
                    <TableRow key={item.assignment.id}>
                      <TableCell>
                        <Checkbox
                          checked={selectedAssignments.includes(item.assignment.id)}
                          onCheckedChange={() => toggleSelection(item.assignment.id)}
                        />
                      </TableCell>
                      <TableCell className="font-medium">
                        {item.user?.name || "Unknown"}
                      </TableCell>
                      <TableCell>{item.engineer?.department || "—"}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{item.assignment.role || "Engineer"}</Badge>
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        {item.assignment.allocatedHours
                          ? `${item.assignment.allocatedHours}h`
                          : "—"}
                      </TableCell>
                      <TableCell>
                        {new Date(item.assignment.assignedAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              handleApprove(
                                item.assignment.id,
                                item.user?.name || "Unknown",
                                projectName
                              )
                            }
                          >
                            <CheckCircle className="h-4 w-4 mr-1 text-green-600" />
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              handleReject(
                                item.assignment.id,
                                item.user?.name || "Unknown",
                                projectName
                              )
                            }
                          >
                            <XCircle className="h-4 w-4 mr-1 text-red-600" />
                            Reject
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        ))
      )}

      {/* Feedback Dialog */}
      <Dialog open={feedbackDialog.open} onOpenChange={closeFeedbackDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {feedbackDialog.action === "approve" ? "Approve" : "Reject"} Assignment
            </DialogTitle>
            <DialogDescription>
              {feedbackDialog.action === "approve"
                ? "Add optional notes for this approval"
                : "Please provide feedback explaining the rejection"}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <p className="text-sm text-gray-600">Engineer</p>
              <p className="font-medium">{feedbackDialog.engineerName}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Project</p>
              <p className="font-medium">{feedbackDialog.projectName}</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="feedback">
                <MessageSquare className="h-4 w-4 inline mr-2" />
                Feedback Notes {feedbackDialog.action === "reject" && "*"}
              </Label>
              <Textarea
                id="feedback"
                placeholder={
                  feedbackDialog.action === "approve"
                    ? "Optional: Add any notes or comments..."
                    : "Required: Explain why this assignment is being rejected..."
                }
                value={feedbackNotes}
                onChange={(e) => setFeedbackNotes(e.target.value)}
                rows={4}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={closeFeedbackDialog}>
              Cancel
            </Button>
            <Button
              onClick={submitFeedback}
              disabled={approveMutation.isPending || rejectMutation.isPending}
              variant={feedbackDialog.action === "approve" ? "default" : "destructive"}
            >
              {approveMutation.isPending || rejectMutation.isPending
                ? "Processing..."
                : feedbackDialog.action === "approve"
                ? "Approve"
                : "Reject"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
