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
import { Badge } from "@/components/ui/badge";
import { trpc } from "@/lib/trpc";
import { useState } from "react";
import { DateRangePicker } from "@/components/DateRangePicker";
import { DateRange } from "react-day-picker";
import { 
  AlertCircle, 
  Clock, 
  DollarSign, 
  Download,
  TrendingDown,
  Users,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";
import ExcelJS from "exceljs";

export default function WasteTimeAnalysis() {
  const { user, loading: authLoading } = useAuth();

  // Date range state
  const [dateRange, setDateRange] = useState<DateRange | undefined>();
  
  // Fetch waste time data
  const { data: wasteData, isLoading: dataLoading } = trpc.dashboard.wasteTimeAnalysis.useQuery(
    dateRange?.from && dateRange?.to
      ? {
          startDate: dateRange.from.toISOString(),
          endDate: dateRange.to.toISOString(),
        }
      : undefined
  );

  const handleExport = async () => {
    if (!wasteData) {
      toast.error("No data to export");
      return;
    }

    try {
      const workbook = new ExcelJS.Workbook();
      
      // Summary Sheet
      const summarySheet = workbook.addWorksheet("Summary");
      
      summarySheet.columns = [
        { header: "Metric", key: "metric", width: 30 },
        { header: "Value", key: "value", width: 25 },
      ];

      summarySheet.addRows([
        { metric: "Total Waste Hours", value: wasteData.kpis.totalWasteHours.toFixed(2) },
        { metric: "Total Waste Cost", value: `$${wasteData.kpis.totalWasteCost.toLocaleString()}` },
        { metric: "Affected Engineers", value: wasteData.kpis.affectedEngineers },
        { metric: "Average Waste per Engineer", value: `${wasteData.kpis.avgWastePerEngineer.toFixed(2)} hours` },
      ]);

      summarySheet.getRow(1).font = { bold: true };
      summarySheet.getRow(1).fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFFF6B35" },
      };

      // Category Breakdown Sheet
      const categoriesSheet = workbook.addWorksheet("Category Breakdown");
      
      categoriesSheet.columns = [
        { header: "Category", key: "category", width: 25 },
        { header: "Hours", key: "hours", width: 15 },
        { header: "Cost", key: "cost", width: 20 },
        { header: "Percentage", key: "percentage", width: 15 },
      ];

      wasteData.categories.forEach((cat: any) => {
        categoriesSheet.addRow({
          category: cat.category,
          hours: cat.hours.toFixed(2),
          cost: `$${cat.cost.toLocaleString()}`,
          percentage: `${cat.percentage.toFixed(1)}%`,
        });
      });

      categoriesSheet.getRow(1).font = { bold: true };
      categoriesSheet.getRow(1).fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFFF6B35" },
      };

      // Task Category Breakdown Sheet
      const taskCategoriesSheet = workbook.addWorksheet("Task Categories");
      
      taskCategoriesSheet.columns = [
        { header: "Task Category", key: "category", width: 25 },
        { header: "Hours", key: "hours", width: 15 },
        { header: "Cost", key: "cost", width: 20 },
        { header: "Percentage", key: "percentage", width: 15 },
      ];

      wasteData.taskCategories.forEach((cat: any) => {
        taskCategoriesSheet.addRow({
          category: cat.category,
          hours: cat.hours.toFixed(2),
          cost: `$${cat.cost.toLocaleString()}`,
          percentage: `${cat.percentage.toFixed(1)}%`,
        });
      });

      taskCategoriesSheet.getRow(1).font = { bold: true };
      taskCategoriesSheet.getRow(1).fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFFF6B35" },
      };

      // Engineer Breakdown Sheet
      const engineersSheet = workbook.addWorksheet("Engineer Analysis");
      
      engineersSheet.columns = [
        { header: "Employee Code", key: "employeeCode", width: 15 },
        { header: "Name", key: "name", width: 25 },
        { header: "Department", key: "department", width: 20 },
        { header: "Waste Hours", key: "wasteHours", width: 15 },
        { header: "Waste Cost", key: "wasteCost", width: 20 },
        { header: "Percentage", key: "percentage", width: 15 },
      ];

      wasteData.engineers.forEach((eng: any) => {
        engineersSheet.addRow({
          employeeCode: eng.employeeCode,
          name: eng.name,
          department: eng.department,
          wasteHours: eng.wasteHours.toFixed(2),
          wasteCost: `$${eng.wasteCost.toLocaleString()}`,
          percentage: `${eng.percentage.toFixed(1)}%`,
        });
      });

      engineersSheet.getRow(1).font = { bold: true };
      engineersSheet.getRow(1).fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFFF6B35" },
      };

      // Generate file
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `Waste_Time_Analysis_${new Date().toISOString().split("T")[0]}.xlsx`;
      link.click();
      window.URL.revokeObjectURL(url);

      toast.success("Waste time analysis exported successfully");
    } catch (error) {
      console.error("Export error:", error);
      toast.error("Failed to export waste time analysis");
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case "Leave":
        return "bg-blue-100 text-blue-800";
      case "Administrative":
        return "bg-yellow-100 text-yellow-800";
      case "Non-Billable":
        return "bg-orange-100 text-orange-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  if (authLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (!user) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <p className="text-gray-600">Please log in to view waste time analysis</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Waste Time Analysis</h1>
            <p className="text-gray-600 mt-1">
              Track non-billable hours and identify efficiency improvement opportunities
            </p>
          </div>
          <div className="flex gap-2">
            <DateRangePicker value={dateRange} onChange={setDateRange} />
            {wasteData && (
              <Button onClick={handleExport} variant="outline">
                <Download className="h-4 w-4 mr-2" />
                Export Report
              </Button>
            )}
          </div>
        </div>

        {/* Loading State */}
        {dataLoading && (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
              <p className="mt-4 text-gray-600">Loading waste time data...</p>
            </div>
          </div>
        )}

        {/* Waste Time Content */}
        {wasteData && !dataLoading && (
          <>
            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {/* Total Waste Hours */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Waste Hours</CardTitle>
                  <Clock className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-orange-600">
                    {wasteData.kpis.totalWasteHours.toFixed(1)}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Non-billable time tracked
                  </p>
                </CardContent>
              </Card>

              {/* Total Waste Cost */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Waste Cost</CardTitle>
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-red-600">
                    {formatCurrency(wasteData.kpis.totalWasteCost)}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Cost of non-billable hours
                  </p>
                </CardContent>
              </Card>

              {/* Affected Engineers */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Affected Engineers</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {wasteData.kpis.affectedEngineers}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Engineers with waste time
                  </p>
                </CardContent>
              </Card>

              {/* Average Waste per Engineer */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Avg Waste / Engineer</CardTitle>
                  <TrendingDown className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {wasteData.kpis.avgWastePerEngineer.toFixed(1)}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Hours per engineer
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Alert Card */}
            {wasteData.kpis.totalWasteCost > 50000 && (
              <Card className="border-orange-200 bg-orange-50">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <AlertTriangle className="h-6 w-6 text-orange-600" />
                    <div>
                      <CardTitle className="text-orange-900">High Waste Cost Alert</CardTitle>
                      <CardDescription className="text-orange-700">
                        Total waste cost exceeds $50,000. Consider reviewing processes and identifying efficiency improvements.
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
              </Card>
            )}

            {/* Category Breakdown */}
            <Card>
              <CardHeader>
                <CardTitle>Waste Time by Category</CardTitle>
                <CardDescription>
                  Breakdown of non-billable hours by task type
                </CardDescription>
              </CardHeader>
              <CardContent>
                {wasteData.categories.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Category</TableHead>
                        <TableHead className="text-right">Hours</TableHead>
                        <TableHead className="text-right">Cost</TableHead>
                        <TableHead className="text-right">Percentage</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {wasteData.categories.map((cat: any, idx: number) => (
                        <TableRow key={idx}>
                          <TableCell>
                            <Badge className={getCategoryColor(cat.category)}>
                              {cat.category}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right font-medium">
                            {cat.hours.toFixed(1)}
                          </TableCell>
                          <TableCell className="text-right">
                            {formatCurrency(cat.cost)}
                          </TableCell>
                          <TableCell className="text-right">
                            <span className="font-medium">{cat.percentage.toFixed(1)}%</span>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    No waste time data available
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Task Category Breakdown */}
            <Card>
              <CardHeader>
                <CardTitle>Waste Time by Task Category</CardTitle>
                <CardDescription>
                  Breakdown of non-billable hours by activity category
                </CardDescription>
              </CardHeader>
              <CardContent>
                {wasteData.taskCategories.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Task Category</TableHead>
                        <TableHead className="text-right">Hours</TableHead>
                        <TableHead className="text-right">Cost</TableHead>
                        <TableHead className="text-right">Percentage</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {wasteData.taskCategories.map((cat: any, idx: number) => (
                        <TableRow key={idx}>
                          <TableCell className="font-medium">{cat.category}</TableCell>
                          <TableCell className="text-right">{cat.hours.toFixed(1)}</TableCell>
                          <TableCell className="text-right">
                            {formatCurrency(cat.cost)}
                          </TableCell>
                          <TableCell className="text-right">
                            <span className="font-medium">{cat.percentage.toFixed(1)}%</span>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    No task category data available
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Engineer Analysis */}
            <Card>
              <CardHeader>
                <CardTitle>Engineer Waste Time Analysis</CardTitle>
                <CardDescription>
                  Individual engineer breakdown of non-billable hours and cost
                </CardDescription>
              </CardHeader>
              <CardContent>
                {wasteData.engineers.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Employee Code</TableHead>
                        <TableHead>Name</TableHead>
                        <TableHead>Department</TableHead>
                        <TableHead className="text-right">Waste Hours</TableHead>
                        <TableHead className="text-right">Waste Cost</TableHead>
                        <TableHead className="text-right">% of Total</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {wasteData.engineers.map((eng: any) => (
                        <TableRow key={eng.id}>
                          <TableCell className="font-medium">{eng.employeeCode}</TableCell>
                          <TableCell>{eng.name}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{eng.department}</Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            {eng.wasteHours.toFixed(1)}
                          </TableCell>
                          <TableCell className="text-right">
                            {formatCurrency(eng.wasteCost)}
                          </TableCell>
                          <TableCell className="text-right">
                            <span className="font-medium">{eng.percentage.toFixed(1)}%</span>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    No engineer waste time data available
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Recommendations Card */}
            <Card className="border-blue-200 bg-blue-50">
              <CardHeader>
                <CardTitle className="text-blue-900">Efficiency Improvement Recommendations</CardTitle>
              </CardHeader>
              <CardContent className="text-blue-800 space-y-2">
                <p>• Review high-waste categories to identify process improvements</p>
                <p>• Consider training programs to reduce administrative overhead</p>
                <p>• Implement automation for repetitive non-billable tasks</p>
                <p>• Set waste time reduction targets for each department</p>
                <p>• Monitor trends monthly to track improvement initiatives</p>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
