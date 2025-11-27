import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Clock, CheckCircle, XCircle, AlertCircle, Download } from "lucide-react";
import { exportToExcel, formatDateForExport } from "@/lib/exportUtils";
import { Link } from "wouter";
import { format } from "date-fns";

export default function MyTimesheets() {
  const { data: timesheets, isLoading } = trpc.timesheets.myTimesheets.useQuery({ limit: 20 });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Draft":
        return <Badge variant="outline" className="bg-gray-100"><Clock className="h-3 w-3 mr-1" />Draft</Badge>;
      case "Submitted":
        return <Badge variant="outline" className="bg-blue-100 text-blue-800"><AlertCircle className="h-3 w-3 mr-1" />Submitted</Badge>;
      case "Approved":
        return <Badge variant="outline" className="bg-green-100 text-green-800"><CheckCircle className="h-3 w-3 mr-1" />Approved</Badge>;
      case "Rejected":
        return <Badge variant="outline" className="bg-red-100 text-red-800"><XCircle className="h-3 w-3 mr-1" />Rejected</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">My Timesheets</h1>
          <p className="text-muted-foreground">View and manage your weekly timesheets</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => {
              if (!timesheets || timesheets.length === 0) return;
              const exportData = timesheets.map((ts) => ({
                weekStarting: formatDateForExport(ts.weekStartDate),
                status: ts.status,
                totalHours: ts.totalHours || 0,
                submittedAt: ts.submittedAt ? formatDateForExport(ts.submittedAt) : "",
                tlApproval: ts.teamLeaderApproval || "Pending",
                mgmtApproval: ts.managementApproval || "Pending",
              }));
              exportToExcel(
                exportData,
                [
                  { header: "Week Starting", key: "weekStarting", width: 15 },
                  { header: "Status", key: "status", width: 12 },
                  { header: "Total Hours", key: "totalHours", width: 12 },
                  { header: "Submitted At", key: "submittedAt", width: 15 },
                  { header: "TL Approval", key: "tlApproval", width: 12 },
                  { header: "Mgmt Approval", key: "mgmtApproval", width: 12 },
                ],
                `My_Timesheets_${new Date().toISOString().split("T")[0]}`,
                "Timesheets"
              );
            }}
          >
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
          <Link href="/timesheets/entry">
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              New Timesheet
            </Button>
          </Link>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Timesheets</CardTitle>
          <CardDescription>Your timesheet submission history</CardDescription>
        </CardHeader>
        <CardContent>
          {!timesheets || timesheets.length === 0 ? (
            <div className="text-center py-12">
              <Clock className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No timesheets yet</h3>
              <p className="text-muted-foreground mb-4">Create your first timesheet to get started</p>
              <Link href="/timesheets/entry">
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Timesheet
                </Button>
              </Link>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Week Starting</TableHead>
                  <TableHead>Total Hours</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Team Leader</TableHead>
                  <TableHead>Management</TableHead>
                  <TableHead>Submitted</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {timesheets.map((timesheet) => (
                  <TableRow key={timesheet.id}>
                    <TableCell className="font-medium">
                      {format(new Date(timesheet.weekStartDate), "MMM dd, yyyy")}
                    </TableCell>
                    <TableCell>{timesheet.totalHours}h</TableCell>
                    <TableCell>{getStatusBadge(timesheet.status)}</TableCell>
                    <TableCell>
                      {timesheet.teamLeaderApproval === "Approved" && (
                        <Badge variant="outline" className="bg-green-100 text-green-800">
                          <CheckCircle className="h-3 w-3 mr-1" />Approved
                        </Badge>
                      )}
                      {timesheet.teamLeaderApproval === "Rejected" && (
                        <Badge variant="outline" className="bg-red-100 text-red-800">
                          <XCircle className="h-3 w-3 mr-1" />Rejected
                        </Badge>
                      )}
                      {timesheet.teamLeaderApproval === "Pending" && (
                        <Badge variant="outline" className="bg-gray-100">Pending</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {timesheet.managementApproval === "Approved" && (
                        <Badge variant="outline" className="bg-green-100 text-green-800">
                          <CheckCircle className="h-3 w-3 mr-1" />Approved
                        </Badge>
                      )}
                      {timesheet.managementApproval === "Rejected" && (
                        <Badge variant="outline" className="bg-red-100 text-red-800">
                          <XCircle className="h-3 w-3 mr-1" />Rejected
                        </Badge>
                      )}
                      {timesheet.managementApproval === "Pending" && (
                        <Badge variant="outline" className="bg-gray-100">Pending</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {timesheet.submittedAt ? format(new Date(timesheet.submittedAt), "MMM dd, yyyy") : "-"}
                    </TableCell>
                    <TableCell>
                      <Link href={`/timesheets/entry/${timesheet.id}`}>
                        <Button variant="outline" size="sm">
                          {timesheet.status === "Draft" ? "Edit" : "View"}
                        </Button>
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
