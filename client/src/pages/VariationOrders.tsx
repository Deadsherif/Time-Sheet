import { useState } from "react";
import { useParams } from "wouter";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import { FileText, Plus, TrendingUp, TrendingDown } from "lucide-react";

export default function VariationOrders() {
  const params = useParams();
  const projectId = params.projectId ? Number(params.projectId) : undefined;

  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    voNumber: "",
    description: "",
    reason: "Scope Change" as const,
    budgetImpact: "0",
    hoursImpact: "0",
  });

  const { data: project } = trpc.projects.getById.useQuery(
    { id: projectId! },
    { enabled: !!projectId }
  );

  const { data: variationOrders, isLoading } = trpc.variationOrders.getByProject.useQuery(
    { projectId: projectId! },
    { enabled: !!projectId }
  );

  const utils = trpc.useUtils();

  const createVO = trpc.variationOrders.create.useMutation({
    onSuccess: () => {
      utils.variationOrders.getByProject.invalidate({ projectId: projectId! });
      utils.projects.getById.invalidate({ id: projectId! });
      utils.dashboard.allProjectsBudget.invalidate();
      setIsCreateDialogOpen(false);
      resetForm();
      toast.success("Variation order created successfully");
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const resetForm = () => {
    setFormData({
      voNumber: "",
      description: "",
      reason: "Scope Change",
      budgetImpact: "0",
      hoursImpact: "0",
    });
  };

  const handleSubmit = () => {
    if (!projectId) return;

    if (!formData.voNumber || !formData.description) {
      toast.error("Please fill in all required fields");
      return;
    }

    createVO.mutate({
      projectId,
      voNumber: formData.voNumber,
      description: formData.description,
      reason: formData.reason,
      budgetImpact: Number(formData.budgetImpact),
      hoursImpact: Number(formData.hoursImpact),
    });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString();
  };

  if (!projectId) {
    return (
      <div className="p-8">
        <div className="text-center py-12">
          <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p className="text-gray-500">No project selected</p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="h-32 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  const totalBudgetImpact = variationOrders?.reduce((sum, vo) => sum + vo.budgetImpact, 0) || 0;
  const totalHoursImpact = variationOrders?.reduce((sum, vo) => sum + vo.hoursImpact, 0) || 0;

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Variation Orders</h1>
          <p className="text-gray-600 mt-2">
            {project?.project.projectCode} - {project?.project.projectName}
          </p>
        </div>
        <Button onClick={() => setIsCreateDialogOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          New Variation Order
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total VOs</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{variationOrders?.length || 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Budget Impact</CardTitle>
            {totalBudgetImpact >= 0 ? (
              <TrendingUp className="h-4 w-4 text-green-600" />
            ) : (
              <TrendingDown className="h-4 w-4 text-red-600" />
            )}
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${totalBudgetImpact >= 0 ? "text-green-600" : "text-red-600"}`}>
              {formatCurrency(totalBudgetImpact)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Hours Impact</CardTitle>
            {totalHoursImpact >= 0 ? (
              <TrendingUp className="h-4 w-4 text-green-600" />
            ) : (
              <TrendingDown className="h-4 w-4 text-red-600" />
            )}
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${totalHoursImpact >= 0 ? "text-green-600" : "text-red-600"}`}>
              {totalHoursImpact > 0 ? "+" : ""}{totalHoursImpact}h
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Variation Orders Table */}
      <Card>
        <CardHeader>
          <CardTitle>Variation Orders History</CardTitle>
          <CardDescription>
            Track all budget and scope changes for this project
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!variationOrders || variationOrders.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No variation orders found</p>
              <p className="text-sm mt-2">Create a new VO to track budget adjustments</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>VO Number</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead className="text-right">Budget Impact</TableHead>
                    <TableHead className="text-right">Hours Impact</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {variationOrders.map((vo) => (
                    <TableRow key={vo.id}>
                      <TableCell className="font-medium">{vo.voNumber}</TableCell>
                      <TableCell>{vo.description}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{vo.reason}</Badge>
                      </TableCell>
                      <TableCell className={`text-right font-semibold ${vo.budgetImpact >= 0 ? "text-green-600" : "text-red-600"}`}>
                        {vo.budgetImpact >= 0 ? "+" : ""}{formatCurrency(vo.budgetImpact)}
                      </TableCell>
                      <TableCell className={`text-right font-semibold ${vo.hoursImpact >= 0 ? "text-green-600" : "text-red-600"}`}>
                        {vo.hoursImpact > 0 ? "+" : ""}{vo.hoursImpact}h
                      </TableCell>
                      <TableCell>{formatDate(vo.createdAt)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Create Variation Order</DialogTitle>
            <DialogDescription>
              Add a new variation order to adjust project budget and hours
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="voNumber">VO Number *</Label>
              <Input
                id="voNumber"
                placeholder="e.g., VO-001"
                value={formData.voNumber}
                onChange={(e) => setFormData({ ...formData, voNumber: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description *</Label>
              <Textarea
                id="description"
                placeholder="Describe the scope change or adjustment..."
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="reason">Reason</Label>
              <Select
                value={formData.reason}
                onValueChange={(value) => setFormData({ ...formData, reason: value as any })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Scope Change">Scope Change</SelectItem>
                  <SelectItem value="Technical">Technical</SelectItem>
                  <SelectItem value="Regulatory">Regulatory</SelectItem>
                  <SelectItem value="Client Request">Client Request</SelectItem>
                  <SelectItem value="Design Change">Design Change</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="budgetImpact">Budget Impact ($)</Label>
                <Input
                  id="budgetImpact"
                  type="number"
                  placeholder="0"
                  value={formData.budgetImpact}
                  onChange={(e) => setFormData({ ...formData, budgetImpact: e.target.value })}
                />
                <p className="text-xs text-gray-500">Use negative for reductions</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="hoursImpact">Hours Impact</Label>
                <Input
                  id="hoursImpact"
                  type="number"
                  placeholder="0"
                  value={formData.hoursImpact}
                  onChange={(e) => setFormData({ ...formData, hoursImpact: e.target.value })}
                />
                <p className="text-xs text-gray-500">Use negative for reductions</p>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={createVO.isPending}>
              {createVO.isPending ? "Creating..." : "Create VO"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
