import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { FileText, TrendingUp, Users, Clock, Filter, X } from "lucide-react";

export default function SheetProduction() {
  const [projectId, setProjectId] = useState<number | undefined>();
  const [engineerId, setEngineerId] = useState<number | undefined>();
  const [sheetName, setSheetName] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const { data: projects } = trpc.projects.list.useQuery();
  const { data: engineers } = trpc.engineers.list.useQuery();

  const filters = {
    projectId,
    engineerId,
    sheetName: sheetName || undefined,
    startDate: startDate ? new Date(startDate) : undefined,
    endDate: endDate ? new Date(endDate) : undefined,
  };

  const { data, isLoading } = trpc.dashboard.sheetProduction.useQuery(filters);

  const clearFilters = () => {
    setProjectId(undefined);
    setEngineerId(undefined);
    setSheetName("");
    setStartDate("");
    setEndDate("");
  };

  const hasFilters = projectId || engineerId || sheetName || startDate || endDate;

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString();
  };

  const formatHours = (hours: number) => {
    return hours.toFixed(1) + "h";
  };

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="h-32 bg-gray-200 rounded"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  const stats = data?.stats;
  const sheets = data?.sheets || [];

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Sheet Production Tracking</h1>
        <p className="text-gray-600 mt-2">
          Track shop drawing production hours and efficiency metrics
        </p>
      </div>

      {/* Statistics Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Sheets</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalSheets}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Hours</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatHours(stats.totalHours)}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Avg Hours/Sheet</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatHours(stats.averageHoursPerSheet)}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Engineers</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalEngineers}</div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filters */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Filter className="h-5 w-5" />
                Filters
              </CardTitle>
              <CardDescription>Filter sheet production data</CardDescription>
            </div>
            {hasFilters && (
              <Button variant="outline" size="sm" onClick={clearFilters}>
                <X className="h-4 w-4 mr-2" />
                Clear Filters
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="space-y-2">
              <Label>Project</Label>
              <Select
                value={projectId?.toString() || "all"}
                onValueChange={(value) => setProjectId(value === "all" ? undefined : Number(value))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All Projects" />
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

            <div className="space-y-2">
              <Label>Engineer</Label>
              <Select
                value={engineerId?.toString() || "all"}
                onValueChange={(value) => setEngineerId(value === "all" ? undefined : Number(value))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All Engineers" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Engineers</SelectItem>
                  {engineers?.map((e) => (
                    <SelectItem key={e.engineer.id} value={e.engineer.id.toString()}>
                      {e.user?.name || "Unknown"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Sheet Name</Label>
              <Input
                placeholder="Search sheet name..."
                value={sheetName}
                onChange={(e) => setSheetName(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label>Start Date</Label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label>End Date</Label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Sheet Production Table */}
      <Card>
        <CardHeader>
          <CardTitle>Sheet Production Details</CardTitle>
          <CardDescription>
            {sheets.length} sheet{sheets.length !== 1 ? "s" : ""} found
          </CardDescription>
        </CardHeader>
        <CardContent>
          {sheets.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No sheet production data found</p>
              <p className="text-sm mt-2">Try adjusting your filters or add timesheet entries with sheet names</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Sheet Name</TableHead>
                    <TableHead>Project</TableHead>
                    <TableHead className="text-right">Total Hours</TableHead>
                    <TableHead className="text-right">Entries</TableHead>
                    <TableHead className="text-right">Avg Hours/Entry</TableHead>
                    <TableHead>Engineers</TableHead>
                    <TableHead>Date Range</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sheets.map((sheet, index) => (
                    <TableRow key={index}>
                      <TableCell className="font-medium">{sheet.sheetName}</TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{sheet.projectCode}</div>
                          <div className="text-sm text-gray-500">{sheet.projectName}</div>
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        {formatHours(sheet.totalHours)}
                      </TableCell>
                      <TableCell className="text-right">{sheet.entryCount}</TableCell>
                      <TableCell className="text-right">
                        {formatHours(sheet.averageHoursPerEntry)}
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          {sheet.engineers.slice(0, 3).map((eng) => (
                            <div key={eng.id} className="text-sm">
                              {eng.name}: {formatHours(eng.hours)}
                            </div>
                          ))}
                          {sheet.engineers.length > 3 && (
                            <div className="text-sm text-gray-500">
                              +{sheet.engineers.length - 3} more
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <div>{formatDate(sheet.firstEntry)}</div>
                          <div className="text-gray-500">to {formatDate(sheet.lastEntry)}</div>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
