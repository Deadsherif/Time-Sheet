import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { CheckCircle, XCircle, Clock, MessageSquare, Users, Filter } from "lucide-react";

export default function ManagementApprovals() {
  const [selectedAssignments, setSelectedAssignments] = useState<number[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("pending");
  const [projectFilter, setProjectFilter] = useState<string>("all");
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

  const { data: allAssignments, isLoading } = trpc.assignments.getPending.useQuery();
  const { data: projects } = trpc.projects.list.useQuery();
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

  // Filter assignments
  const filteredAssignments = allAssignments?.filter((item) => {
    if (projectFilter !== "all" && item.project?.id !== Number(projectFilter)) {
      return false;
    }
    if (statusFilter !== "all" && item.assignment.approvalStatus !== statusFilter) {
      return false;
    }
    return true;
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

    Promise.all(
      selectedAssignments.map((id) =>
        approveMutation.mutateAsync({ assignmentId: id, notes: "Bulk approved by management" })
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
    if (!filteredAssignments) return;
    
    if (selectedAssignments.length === filteredAssignments.length) {
      setSelectedAssignments([]);
    } else {
      setSelectedAssignments(filteredAssignments.map((a) => a.assignment.id));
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

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Management Approvals</h1>
          <p className="text-gray-600 mt-2">
            Review and approve engineer assignments across all projects
          </p>
        </div>
        {selectedAssignments.length > 0 && (
          <Button onClick={handleBulkApprove} disabled={approveMutation.isPending}>
            <CheckCircle className="h-4 w-4 mr-2" />
            Approve Selected ({selectedAssignments.length})
          </Button>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending</CardTitle>
            <Clock className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {allAssignments?.filter((a) => a.assignment.approvalStatus === "pending").length || 0}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Approved</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {allAssignments?.filter((a) => a.assignment.approvalStatus === "approved").length || 0}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Rejected</CardTitle>
            <XCircle className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {allAssignments?.filter((a) => a.assignment.approvalStatus === "rejected").length || 0}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Project</Label>
              <Select value={projectFilter} onValueChange={setProjectFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Projects</SelectItem>
                  {projects?.map((p) => (
                    <SelectItem key={p.project.id} value={p.project.id.toString()}>
                      {p.project.projectCode}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Assignments Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Engineer Assignments
          </CardTitle>
          <CardDescription>
            {filteredAssignments?.length || 0} assignment{filteredAssignments?.length !== 1 ? "s" : ""}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!filteredAssignments || filteredAssignments.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No assignments found</p>
              <p className="text-sm mt-2">Try adjusting your filters</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">
                    <Checkbox
                      checked={
                        filteredAssignments.length > 0 &&
                        filteredAssignments.every((a) =>
                          selectedAssignments.includes(a.assignment.id)
                        )
                      }
                      onCheckedChange={toggleSelectAll}
                    />
                  </TableHead>
                  <TableHead>Engineer</TableHead>
                  <TableHead>Project</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead className="text-right">Hours</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAssignments.map((item) => (
                  <TableRow key={item.assignment.id}>
                    <TableCell>
                      <Checkbox
                        checked={selectedAssignments.includes(item.assignment.id)}
                        onCheckedChange={() => toggleSelection(item.assignment.id)}
                        disabled={item.assignment.approvalStatus !== "pending"}
                      />
                    </TableCell>
                    <TableCell className="font-medium">
                      {item.user?.name || "Unknown"}
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">{item.project?.projectCode || "—"}</div>
                        <div className="text-sm text-gray-500">{item.project?.projectName || ""}</div>
                      </div>
                    </TableCell>
                    <TableCell>{item.engineer?.department || "—"}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{item.assignment.role || "Engineer"}</Badge>
                    </TableCell>
                    <TableCell className="text-right font-semibold">
                      {item.assignment.allocatedHours ? `${item.assignment.allocatedHours}h` : "—"}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          item.assignment.approvalStatus === "approved"
                            ? "default"
                            : item.assignment.approvalStatus === "rejected"
                            ? "destructive"
                            : "secondary"
                        }
                      >
                        {item.assignment.approvalStatus}
                      </Badge>
                    </TableCell>
                    <TableCell>{new Date(item.assignment.assignedAt).toLocaleDateString()}</TableCell>
                    <TableCell className="text-right">
                      {item.assignment.approvalStatus === "pending" && (
                        <div className="flex justify-end gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              handleApprove(
                                item.assignment.id,
                                item.user?.name || "Unknown",
                                item.project?.projectName || "Unknown"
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
                                item.project?.projectName || "Unknown"
                              )
                            }
                          >
                            <XCircle className="h-4 w-4 mr-1 text-red-600" />
                            Reject
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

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
