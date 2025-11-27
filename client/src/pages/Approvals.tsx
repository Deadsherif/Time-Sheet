import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { CheckCircle, XCircle, Eye, Download } from "lucide-react";
import { format } from "date-fns";
import { exportToExcel, formatDateForExport } from "@/lib/exportUtils";

export default function Approvals() {
  const { user } = useAuth();
  const utils = trpc.useUtils();
  
  const [selectedTimesheet, setSelectedTimesheet] = useState<any>(null);
  const [showApproveDialog, setShowApproveDialog] = useState(false);
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [comments, setComments] = useState("");
  const [selectedTimesheets, setSelectedTimesheets] = useState<Set<number>>(new Set());
  const [showBulkApproveDialog, setShowBulkApproveDialog] = useState(false);

  // Fetch engineer profile to check if user is team leader
  const { data: engineerProfile } = trpc.engineers.getMyProfile.useQuery();
  
  // Fetch pending timesheets based on role
  const { data: teamLeaderPending, refetch: refetchTeamLeader } = trpc.timesheets.pendingForTeamLeader.useQuery(
    undefined,
    { enabled: engineerProfile?.position === "Team Leader" }
  );
  
  const { data: managementPending, refetch: refetchManagement } = trpc.timesheets.pendingForManagement.useQuery(
    undefined,
    { enabled: user?.role === "admin" }
  );

  // Mutations
  const approveByTeamLeader = trpc.timesheets.approveByTeamLeader.useMutation({
    onSuccess: () => {
      toast.success("Timesheet approved");
      refetchTeamLeader();
      setShowApproveDialog(false);
      setSelectedTimesheet(null);
      setComments("");
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const rejectByTeamLeader = trpc.timesheets.rejectByTeamLeader.useMutation({
    onSuccess: () => {
      toast.success("Timesheet rejected");
      refetchTeamLeader();
      setShowRejectDialog(false);
      setSelectedTimesheet(null);
      setComments("");
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const approveByManagement = trpc.timesheets.approveByManagement.useMutation({
    onSuccess: () => {
      toast.success("Timesheet approved");
      refetchManagement();
      setShowApproveDialog(false);
      setSelectedTimesheet(null);
      setComments("");
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const rejectByManagement = trpc.timesheets.rejectByManagement.useMutation({
    onSuccess: () => {
      toast.success("Timesheet rejected");
      refetchManagement();
      setShowRejectDialog(false);
      setSelectedTimesheet(null);
      setComments("");
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const bulkApproveByTeamLeader = trpc.timesheets.bulkApproveByTeamLeader.useMutation({
    onSuccess: (data) => {
      if (data.success) {
        toast.success(`Successfully approved ${data.successCount} timesheet(s)`);
      } else {
        toast.warning(`Approved ${data.successCount}, failed ${data.failCount}`);
      }
      refetchTeamLeader();
      setSelectedTimesheets(new Set());
      setShowBulkApproveDialog(false);
      setComments("");
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const bulkApproveByManagement = trpc.timesheets.bulkApproveByManagement.useMutation({
    onSuccess: (data) => {
      if (data.success) {
        toast.success(`Successfully approved ${data.successCount} timesheet(s)`);
      } else {
        toast.warning(`Approved ${data.successCount}, failed ${data.failCount}`);
      }
      refetchManagement();
      setSelectedTimesheets(new Set());
      setShowBulkApproveDialog(false);
      setComments("");
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const handleApprove = () => {
    if (!selectedTimesheet) return;

    if (engineerProfile?.position === "Team Leader") {
      approveByTeamLeader.mutate({
        id: selectedTimesheet.timesheet.id,
        comments: comments || undefined,
      });
    } else if (user?.role === "admin") {
      approveByManagement.mutate({
        id: selectedTimesheet.timesheet.id,
        comments: comments || undefined,
      });
    }
  };

  const handleReject = () => {
    if (!selectedTimesheet || !comments.trim()) {
      toast.error("Please provide a reason for rejection");
      return;
    }

    if (engineerProfile?.position === "Team Leader") {
      rejectByTeamLeader.mutate({
        id: selectedTimesheet.timesheet.id,
        comments,
      });
    } else if (user?.role === "admin") {
      rejectByManagement.mutate({
        id: selectedTimesheet.timesheet.id,
        comments,
      });
    }
  };

  const isTeamLeader = engineerProfile?.position === "Team Leader";
  const isManagement = user?.role === "admin";

  if (!isTeamLeader && !isManagement) {
    return (
      <div className="space-y-6">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-8">
              <p className="text-muted-foreground">
                You don't have permission to approve timesheets.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const handleExportTeamLeader = () => {
    if (!teamLeaderPending || teamLeaderPending.length === 0) {
      toast.error("No data to export");
      return;
    }
    const exportData = teamLeaderPending.map((item) => ({
      engineer: item.user?.name || "Unknown",
      weekStarting: formatDateForExport(item.timesheet.weekStartDate),
      totalHours: item.timesheet.totalHours || 0,
      submitted: item.timesheet.submittedAt ? formatDateForExport(item.timesheet.submittedAt) : "-",
      status: item.timesheet.status,
    }));
    const columns = [
      { header: "Engineer", key: "engineer", width: 25 },
      { header: "Week Starting", key: "weekStarting", width: 15 },
      { header: "Total Hours", key: "totalHours", width: 12 },
      { header: "Submitted", key: "submitted", width: 15 },
      { header: "Status", key: "status", width: 12 },
    ];
    exportToExcel(exportData, columns, "Pending_Team_Leader_Approvals");
    toast.success("Data exported successfully");
  };

  const handleToggleTimesheet = (id: number) => {
    const newSelected = new Set(selectedTimesheets);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedTimesheets(newSelected);
  };

  const handleToggleAll = (timesheets: any[]) => {
    if (selectedTimesheets.size === timesheets.length) {
      setSelectedTimesheets(new Set());
    } else {
      setSelectedTimesheets(new Set(timesheets.map(item => item.timesheet.id)));
    }
  };

  const handleBulkApprove = () => {
    if (selectedTimesheets.size === 0) {
      toast.error("Please select at least one timesheet");
      return;
    }
    setShowBulkApproveDialog(true);
  };

  const confirmBulkApprove = () => {
    const ids = Array.from(selectedTimesheets);
    if (engineerProfile?.position === "Team Leader") {
      bulkApproveByTeamLeader.mutate({
        ids,
        comments: comments || undefined,
      });
    } else if (user?.role === "admin") {
      bulkApproveByManagement.mutate({
        ids,
        comments: comments || undefined,
      });
    }
  };

  const handleExportManagement = () => {
    if (!managementPending || managementPending.length === 0) {
      toast.error("No data to export");
      return;
    }
    const exportData = managementPending.map((item) => ({
      engineer: item.user?.name || "Unknown",
      weekStarting: formatDateForExport(item.timesheet.weekStartDate),
      totalHours: item.timesheet.totalHours || 0,
      submitted: item.timesheet.submittedAt ? formatDateForExport(item.timesheet.submittedAt) : "-",
      tlApproval: item.timesheet.teamLeaderApproval || "Pending",
      status: item.timesheet.status,
    }));
    const columns = [
      { header: "Engineer", key: "engineer", width: 25 },
      { header: "Week Starting", key: "weekStarting", width: 15 },
      { header: "Total Hours", key: "totalHours", width: 12 },
      { header: "Submitted", key: "submitted", width: 15 },
      { header: "TL Approval", key: "tlApproval", width: 15 },
      { header: "Status", key: "status", width: 12 },
    ];
    exportToExcel(exportData, columns, "Pending_Management_Approvals");
    toast.success("Data exported successfully");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Timesheet Approvals</h1>
        <p className="text-muted-foreground">
          Review and approve pending timesheets
        </p>
      </div>

      {/* Team Leader Approvals */}
      {isTeamLeader && (
        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <div>
                <CardTitle>Pending Team Leader Approval</CardTitle>
                <CardDescription>
                  Timesheets waiting for your approval as Team Leader
                </CardDescription>
              </div>
              {teamLeaderPending && teamLeaderPending.length > 0 && (
                <Button onClick={handleExportTeamLeader} variant="outline" size="sm">
                  <Download className="h-4 w-4 mr-2" />
                  Export
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {!teamLeaderPending || teamLeaderPending.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No pending timesheets for approval
              </div>
            ) : (
              <>
                <div className="flex justify-between items-center mb-4">
                  <div className="text-sm text-muted-foreground">
                    {selectedTimesheets.size > 0 && `${selectedTimesheets.size} selected`}
                  </div>
                  {selectedTimesheets.size > 0 && (
                    <Button onClick={handleBulkApprove} size="sm">
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Approve Selected ({selectedTimesheets.size})
                    </Button>
                  )}
                </div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12">
                        <Checkbox
                          checked={teamLeaderPending.length > 0 && selectedTimesheets.size === teamLeaderPending.length}
                          onCheckedChange={() => handleToggleAll(teamLeaderPending)}
                        />
                      </TableHead>
                      <TableHead>Engineer</TableHead>
                      <TableHead>Week Starting</TableHead>
                      <TableHead>Total Hours</TableHead>
                      <TableHead>Submitted</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {teamLeaderPending.map((item) => (
                      <TableRow key={item.timesheet.id}>
                        <TableCell>
                          <Checkbox
                            checked={selectedTimesheets.has(item.timesheet.id)}
                            onCheckedChange={() => handleToggleTimesheet(item.timesheet.id)}
                          />
                        </TableCell>
                        <TableCell className="font-medium">
                          {item.user?.name || "Unknown"}
                        </TableCell>
                      <TableCell>
                        {format(new Date(item.timesheet.weekStartDate), "MMM dd, yyyy")}
                      </TableCell>
                      <TableCell>{item.timesheet.totalHours}h</TableCell>
                      <TableCell>
                        {item.timesheet.submittedAt
                          ? format(new Date(item.timesheet.submittedAt), "MMM dd, yyyy")
                          : "-"}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-green-600 hover:text-green-700"
                            onClick={() => {
                              setSelectedTimesheet(item);
                              setShowApproveDialog(true);
                            }}
                          >
                            <CheckCircle className="h-4 w-4 mr-1" />
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-red-600 hover:text-red-700"
                            onClick={() => {
                              setSelectedTimesheet(item);
                              setShowRejectDialog(true);
                            }}
                          >
                            <XCircle className="h-4 w-4 mr-1" />
                            Reject
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
                </Table>
              </>
            )}
          </CardContent>
        </Card>
      )}

      {/* Management Approvals */}
      {isManagement && (
        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <div>
                <CardTitle>Pending Management Approval</CardTitle>
                <CardDescription>
                  Timesheets approved by Team Leaders, waiting for final approval
                </CardDescription>
              </div>
              {managementPending && managementPending.length > 0 && (
                <Button onClick={handleExportManagement} variant="outline" size="sm">
                  <Download className="h-4 w-4 mr-2" />
                  Export
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {!managementPending || managementPending.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No pending timesheets for approval
              </div>
            ) : (
              <>
                <div className="flex justify-between items-center mb-4">
                  <div className="text-sm text-muted-foreground">
                    {selectedTimesheets.size > 0 && `${selectedTimesheets.size} selected`}
                  </div>
                  {selectedTimesheets.size > 0 && (
                    <Button onClick={handleBulkApprove} size="sm">
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Approve Selected ({selectedTimesheets.size})
                    </Button>
                  )}
                </div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12">
                        <Checkbox
                          checked={managementPending.length > 0 && selectedTimesheets.size === managementPending.length}
                          onCheckedChange={() => handleToggleAll(managementPending)}
                        />
                      </TableHead>
                      <TableHead>Engineer</TableHead>
                      <TableHead>Week Starting</TableHead>
                      <TableHead>Total Hours</TableHead>
                      <TableHead>Submitted</TableHead>
                      <TableHead>Team Leader</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {managementPending.map((item) => (
                      <TableRow key={item.timesheet.id}>
                        <TableCell>
                          <Checkbox
                            checked={selectedTimesheets.has(item.timesheet.id)}
                            onCheckedChange={() => handleToggleTimesheet(item.timesheet.id)}
                          />
                        </TableCell>
                        <TableCell className="font-medium">
                          {item.user?.name || "Unknown"}
                        </TableCell>
                      <TableCell>
                        {format(new Date(item.timesheet.weekStartDate), "MMM dd, yyyy")}
                      </TableCell>
                      <TableCell>{item.timesheet.totalHours}h</TableCell>
                      <TableCell>
                        {item.timesheet.submittedAt
                          ? format(new Date(item.timesheet.submittedAt), "MMM dd, yyyy")
                          : "-"}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="bg-green-100 text-green-800">
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Approved
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-green-600 hover:text-green-700"
                            onClick={() => {
                              setSelectedTimesheet(item);
                              setShowApproveDialog(true);
                            }}
                          >
                            <CheckCircle className="h-4 w-4 mr-1" />
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-red-600 hover:text-red-700"
                            onClick={() => {
                              setSelectedTimesheet(item);
                              setShowRejectDialog(true);
                            }}
                          >
                            <XCircle className="h-4 w-4 mr-1" />
                            Reject
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
                </Table>
              </>
            )}
          </CardContent>
        </Card>
      )}

      {/* Approve Dialog */}
      <Dialog open={showApproveDialog} onOpenChange={setShowApproveDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approve Timesheet</DialogTitle>
            <DialogDescription>
              Approve timesheet for {selectedTimesheet?.user?.name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <p className="text-sm text-muted-foreground mb-2">
                Week: {selectedTimesheet && format(new Date(selectedTimesheet.timesheet.weekStartDate), "MMM dd, yyyy")}
              </p>
              <p className="text-sm text-muted-foreground">
                Total Hours: {selectedTimesheet?.timesheet.totalHours}h
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="approve-comments">Comments (Optional)</Label>
              <Textarea
                id="approve-comments"
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                placeholder="Add any comments..."
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowApproveDialog(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleApprove}
              disabled={approveByTeamLeader.isPending || approveByManagement.isPending}
            >
              <CheckCircle className="h-4 w-4 mr-2" />
              Approve
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject Dialog */}
      <Dialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Timesheet</DialogTitle>
            <DialogDescription>
              Reject timesheet for {selectedTimesheet?.user?.name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <p className="text-sm text-muted-foreground mb-2">
                Week: {selectedTimesheet && format(new Date(selectedTimesheet.timesheet.weekStartDate), "MMM dd, yyyy")}
              </p>
              <p className="text-sm text-muted-foreground">
                Total Hours: {selectedTimesheet?.timesheet.totalHours}h
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="reject-comments">Reason for Rejection *</Label>
              <Textarea
                id="reject-comments"
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                placeholder="Please provide a reason for rejection..."
                rows={3}
                required
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRejectDialog(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleReject}
              disabled={!comments.trim() || rejectByTeamLeader.isPending || rejectByManagement.isPending}
            >
              <XCircle className="h-4 w-4 mr-2" />
              Reject
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bulk Approve Dialog */}
      <Dialog open={showBulkApproveDialog} onOpenChange={setShowBulkApproveDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Bulk Approve Timesheets</DialogTitle>
            <DialogDescription>
              You are about to approve {selectedTimesheets.size} timesheet(s)
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="bulk-comments">Comments (Optional)</Label>
              <Textarea
                id="bulk-comments"
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                placeholder="Add comments for all selected timesheets..."
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowBulkApproveDialog(false)}>
              Cancel
            </Button>
            <Button
              onClick={confirmBulkApprove}
              disabled={bulkApproveByTeamLeader.isPending || bulkApproveByManagement.isPending}
            >
              <CheckCircle className="h-4 w-4 mr-2" />
              Approve {selectedTimesheets.size} Timesheet(s)
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
