import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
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
import { toast } from "sonner";
import { Shield, UserCog, AlertCircle, Download } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { exportToExcel, formatDateForExport } from "@/lib/exportUtils";

type UserRole = "admin" | "executive" | "project_manager" | "engineer";

const ROLE_COLORS: Record<UserRole, string> = {
  admin: "bg-red-100 text-red-800 border-red-200",
  executive: "bg-purple-100 text-purple-800 border-purple-200",
  project_manager: "bg-blue-100 text-blue-800 border-blue-200",
  engineer: "bg-green-100 text-green-800 border-green-200",
};

const ROLE_NAMES: Record<UserRole, string> = {
  admin: "Administrator",
  executive: "Executive",
  project_manager: "Project Manager",
  engineer: "Engineer",
};

const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  admin: "Full system access with user management capabilities",
  executive: "High-level management with dashboard access and approval authority",
  project_manager: "Project and team management with timesheet approval",
  engineer: "Individual contributor with timesheet and project access",
};

export default function UserManagement() {
  const { user } = useAuth();
  const utils = trpc.useUtils();
  
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [newRole, setNewRole] = useState<UserRole | "">("");
  const [showRoleDialog, setShowRoleDialog] = useState(false);

  // Fetch all users
  const { data: users, isLoading } = trpc.users.list.useQuery();

  // Update role mutation
  const updateRole = trpc.users.updateRole.useMutation({
    onSuccess: () => {
      toast.success("User role updated successfully");
      utils.users.list.invalidate();
      setShowRoleDialog(false);
      setSelectedUser(null);
      setNewRole("");
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const handleUpdateRole = () => {
    if (!selectedUser || !newRole) {
      toast.error("Please select a role");
      return;
    }

    updateRole.mutate({
      userId: selectedUser.id,
      role: newRole as UserRole,
    });
  };

  if (user?.role !== "admin") {
    return (
      <div className="space-y-6">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Access Denied</AlertTitle>
          <AlertDescription>
            You don't have permission to access user management. Only administrators can manage user roles.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  const handleExport = () => {
    if (!users || users.length === 0) {
      toast.error("No data to export");
      return;
    }
    const exportData = users.map((user) => ({
      name: user.name || "",
      email: user.email || "",
      role: ROLE_NAMES[user.role as UserRole] || user.role,
      loginMethod: user.loginMethod || "",
      lastSignedIn: user.lastSignedIn ? formatDateForExport(user.lastSignedIn) : "",
      createdAt: formatDateForExport(user.createdAt),
    }));
    const columns = [
      { header: "Name", key: "name", width: 25 },
      { header: "Email", key: "email", width: 30 },
      { header: "Role", key: "role", width: 20 },
      { header: "Login Method", key: "loginMethod", width: 15 },
      { header: "Last Signed In", key: "lastSignedIn", width: 20 },
      { header: "Created At", key: "createdAt", width: 20 },
    ];
    exportToExcel(exportData, columns, "Users_List");
    toast.success("Users exported successfully");
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Shield className="h-8 w-8" />
          User Management
        </h1>
        <p className="text-muted-foreground">
          Manage user roles and permissions
        </p>
      </div>

      {/* Role Information */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {(Object.keys(ROLE_NAMES) as UserRole[]).map((role) => (
          <Card key={role} className="border-l-4" style={{ borderLeftColor: ROLE_COLORS[role].split(" ")[0].replace("bg-", "") }}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">{ROLE_NAMES[role]}</CardTitle>
              <CardDescription className="text-xs">{ROLE_DESCRIPTIONS[role]}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {users?.filter((u) => u.role === role).length || 0}
              </div>
              <p className="text-xs text-muted-foreground">users</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Users Table */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>All Users</CardTitle>
              <CardDescription>
                Manage roles and permissions for all system users
              </CardDescription>
            </div>
            {users && users.length > 0 && (
              <Button onClick={handleExport} variant="outline" size="sm">
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {!users || users.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No users found
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Login Method</TableHead>
                  <TableHead>Current Role</TableHead>
                  <TableHead>Last Sign In</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell className="font-medium">{u.name || "N/A"}</TableCell>
                    <TableCell>{u.email || "N/A"}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{u.loginMethod || "Unknown"}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge className={ROLE_COLORS[u.role as UserRole]}>
                        {ROLE_NAMES[u.role as UserRole]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {u.lastSignedIn ? new Date(u.lastSignedIn).toLocaleDateString() : "Never"}
                    </TableCell>
                    <TableCell>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setSelectedUser(u);
                          setNewRole(u.role as UserRole);
                          setShowRoleDialog(true);
                        }}
                        disabled={u.id === user?.id}
                      >
                        <UserCog className="h-4 w-4 mr-1" />
                        Change Role
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Change Role Dialog */}
      <Dialog open={showRoleDialog} onOpenChange={setShowRoleDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change User Role</DialogTitle>
            <DialogDescription>
              Update the role for {selectedUser?.name || "this user"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <p className="text-sm font-medium mb-2">Current Role:</p>
              <Badge className={ROLE_COLORS[selectedUser?.role as UserRole]}>
                {ROLE_NAMES[selectedUser?.role as UserRole]}
              </Badge>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">New Role:</label>
              <Select value={newRole} onValueChange={(value) => setNewRole(value as UserRole)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a role" />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(ROLE_NAMES) as UserRole[]).map((role) => (
                    <SelectItem key={role} value={role}>
                      <div className="flex flex-col">
                        <span className="font-medium">{ROLE_NAMES[role]}</span>
                        <span className="text-xs text-muted-foreground">
                          {ROLE_DESCRIPTIONS[role]}
                        </span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {newRole && (
              <Alert>
                <AlertDescription className="text-sm">
                  <strong>{ROLE_NAMES[newRole as UserRole]}:</strong> {ROLE_DESCRIPTIONS[newRole as UserRole]}
                </AlertDescription>
              </Alert>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRoleDialog(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleUpdateRole}
              disabled={!newRole || newRole === selectedUser?.role || updateRole.isPending}
            >
              Update Role
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
