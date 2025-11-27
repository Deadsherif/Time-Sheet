import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Plus, Trash2, Save, Send, ArrowLeft } from "lucide-react";
import { Link, useLocation } from "wouter";
import { format, addDays, startOfWeek } from "date-fns";

interface TimesheetEntryProps {
  timesheetId?: number;
}

export default function TimesheetEntry({ timesheetId }: TimesheetEntryProps) {
  const [, setLocation] = useLocation();
  const utils = trpc.useUtils();
  
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
  const [selectedTaskId, setSelectedTaskId] = useState<string>("");
  const [hours, setHours] = useState<string>("");
  const [sheetName, setSheetName] = useState<string>("");
  const [lod, setLod] = useState<string>("none");
  const [aim, setAim] = useState<string>("none");
  const [taskDescription, setTaskDescription] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [currentTimesheetId, setCurrentTimesheetId] = useState<number | undefined>(timesheetId);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  // Fetch data
  const { data: projects } = trpc.projects.list.useQuery();
  const { data: tasks } = trpc.tasks.list.useQuery();
  const { data: timesheetData, refetch: refetchTimesheet } = trpc.timesheets.getById.useQuery(
    { id: currentTimesheetId! },
    { enabled: !!currentTimesheetId }
  );

  // Mutations
  const createTimesheet = trpc.timesheets.create.useMutation({
    onSuccess: (data) => {
      setCurrentTimesheetId(data[0].insertId);
      toast.success("Timesheet created");
      refetchTimesheet();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const addEntry = trpc.timesheets.addEntry.useMutation({
    onSuccess: () => {
      toast.success("Entry added");
      refetchTimesheet();
      resetForm();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const deleteEntry = trpc.timesheets.deleteEntry.useMutation({
    onSuccess: () => {
      toast.success("Entry deleted");
      refetchTimesheet();
    },
  });

  const submitTimesheet = trpc.timesheets.submit.useMutation({
    onSuccess: () => {
      toast.success("Timesheet submitted for approval");
      setLocation("/timesheets");
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  // Get Monday of current week
  const getMonday = (date: Date) => {
    return startOfWeek(date, { weekStartsOn: 1 });
  };

  // Initialize timesheet if needed
  useEffect(() => {
    if (!currentTimesheetId && !createTimesheet.isPending) {
      const monday = getMonday(new Date());
      createTimesheet.mutate({ weekStartDate: monday });
    }
  }, []);

  const resetForm = () => {
    setSelectedProjectId("none");
    setSelectedTaskId("");
    setHours("");
    setSheetName("");
    setLod("none");
    setAim("none");
    setTaskDescription("");
    setNotes("");
  };

  const handleAddEntry = () => {
    if (!currentTimesheetId) {
      toast.error("Please wait for timesheet to be created");
      return;
    }

    if (!selectedTaskId) {
      toast.error("Please select a task");
      return;
    }

    if (!hours || parseFloat(hours) <= 0 || parseFloat(hours) > 24) {
      toast.error("Please enter valid hours (0-24)");
      return;
    }

    // Run validation
    if (!validateEntry()) {
      validationErrors.forEach(error => toast.error(error));
      return;
    }

    addEntry.mutate({
      timesheetId: currentTimesheetId,
      entryDate: selectedDate,
      projectId: selectedProjectId && selectedProjectId !== "none" ? parseInt(selectedProjectId) : undefined,
      taskId: parseInt(selectedTaskId),
      taskDescription,
      hours: parseFloat(hours),
      sheetName: sheetName || undefined,
      lod: (lod && lod !== "none" ? lod : undefined) as any,
      aim: (aim && aim !== "none" ? aim : undefined) as any,
      notes: notes || undefined,
    });
  };

  const handleDeleteEntry = (entryId: number) => {
    if (confirm("Are you sure you want to delete this entry?")) {
      deleteEntry.mutate({ id: entryId });
    }
  };

  const handleSubmit = () => {
    if (!currentTimesheetId) return;
    
    if (!timesheetData?.entries || timesheetData.entries.length === 0) {
      toast.error("Please add at least one entry before submitting");
      return;
    }

    if (confirm("Submit timesheet for approval? You won't be able to edit it after submission.")) {
      submitTimesheet.mutate({ id: currentTimesheetId });
    }
  };

  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const monday = timesheetData?.timesheet ? getMonday(new Date(timesheetData.timesheet.weekStartDate)) : getMonday(new Date());
    return addDays(monday, i);
  });

  const getDailyTotal = (date: Date) => {
    if (!timesheetData?.entries) return 0;
    return timesheetData.entries
      .filter(e => format(new Date(e.entry.entryDate), "yyyy-MM-dd") === format(date, "yyyy-MM-dd"))
      .reduce((sum, e) => sum + e.entry.hours, 0);
  };

  // Validation functions
  const validateEntry = (): boolean => {
    const errors: string[] = [];

    // Check for duplicate date
    if (timesheetData?.entries) {
      const existingEntry = timesheetData.entries.find(
        e => format(new Date(e.entry.entryDate), "yyyy-MM-dd") === format(selectedDate, "yyyy-MM-dd") &&
             e.entry.taskId === parseInt(selectedTaskId)
      );
      if (existingEntry) {
        errors.push("An entry for this task and date already exists");
      }
    }

    // Check daily hour limit
    const currentDailyTotal = getDailyTotal(selectedDate);
    const newHours = parseFloat(hours);
    if (currentDailyTotal + newHours > 24) {
      errors.push(`Daily hour limit exceeded: ${currentDailyTotal.toFixed(1)}h already logged + ${newHours}h = ${(currentDailyTotal + newHours).toFixed(1)}h (max 24h)`);
    }

    setValidationErrors(errors);
    return errors.length === 0;
  };

  // Real-time validation on input change
  useEffect(() => {
    if (hours && selectedTaskId && selectedDate) {
      validateEntry();
    } else {
      setValidationErrors([]);
    }
  }, [hours, selectedTaskId, selectedDate, timesheetData?.entries]);

  const isReadOnly = timesheetData?.timesheet?.status !== "Draft";

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Link href="/timesheets">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
            </Link>
          </div>
          <h1 className="text-3xl font-bold">Weekly Timesheet</h1>
          <p className="text-muted-foreground">
            Week of {timesheetData?.timesheet ? format(getMonday(new Date(timesheetData.timesheet.weekStartDate)), "MMM dd, yyyy") : format(getMonday(new Date()), "MMM dd, yyyy")}
          </p>
        </div>
        {timesheetData?.timesheet && (
          <div className="flex gap-2">
            <Badge variant={timesheetData.timesheet.status === "Draft" ? "outline" : "default"}>
              {timesheetData.timesheet.status}
            </Badge>
            {timesheetData.timesheet.status === "Draft" && (
              <Button onClick={handleSubmit} disabled={submitTimesheet.isPending}>
                <Send className="h-4 w-4 mr-2" />
                Submit for Approval
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Week Overview */}
      <Card>
        <CardHeader>
          <CardTitle>Week Overview</CardTitle>
          <CardDescription>Daily hours summary</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-7 gap-2">
            {weekDays.map((day, idx) => {
              const dailyTotal = getDailyTotal(day);
              const isToday = format(day, "yyyy-MM-dd") === format(new Date(), "yyyy-MM-dd");
              const isOverLimit = dailyTotal > 24;
              const isNearLimit = dailyTotal > 20 && dailyTotal <= 24;
              
              return (
                <div
                  key={idx}
                  className={`p-3 rounded-lg border text-center ${
                    isOverLimit 
                      ? "border-red-500 bg-red-50" 
                      : isNearLimit 
                      ? "border-yellow-500 bg-yellow-50"
                      : isToday 
                      ? "border-primary bg-primary/5" 
                      : "border-border"
                  }`}
                >
                  <div className="text-xs text-muted-foreground mb-1">
                    {format(day, "EEE")}
                  </div>
                  <div className="text-sm font-medium mb-1">
                    {format(day, "MMM dd")}
                  </div>
                  <div className={`text-lg font-bold ${
                    isOverLimit ? "text-red-700" : isNearLimit ? "text-yellow-700" : ""
                  }`}>
                    {dailyTotal.toFixed(1)}h
                  </div>
                  {isOverLimit && (
                    <div className="text-xs text-red-600 mt-1 font-semibold">
                      Over limit!
                    </div>
                  )}
                  {isNearLimit && (
                    <div className="text-xs text-yellow-600 mt-1">
                      Near limit
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <div className="mt-4 text-right">
            <span className="text-muted-foreground">Total Week: </span>
            <span className="text-2xl font-bold">{timesheetData?.timesheet?.totalHours || 0}h</span>
          </div>
        </CardContent>
      </Card>

      {/* Add Entry Form */}
      {!isReadOnly && (
        <Card>
          <CardHeader>
            <CardTitle>Add Time Entry</CardTitle>
            <CardDescription>Record your daily work</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="date">Date</Label>
                <Select value={format(selectedDate, "yyyy-MM-dd")} onValueChange={(val) => setSelectedDate(new Date(val))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {weekDays.map((day, idx) => (
                      <SelectItem key={idx} value={format(day, "yyyy-MM-dd")}>
                        {format(day, "EEE, MMM dd, yyyy")}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="project">Project (Optional)</Label>
                <Select value={selectedProjectId} onValueChange={setSelectedProjectId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select project" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No Project</SelectItem>
                    {projects?.map((p) => (
                      <SelectItem key={p.project.id} value={p.project.id.toString()}>
                        {p.project.projectCode} - {p.project.projectName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="task">Task *</Label>
                <Select value={selectedTaskId} onValueChange={setSelectedTaskId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select task" />
                  </SelectTrigger>
                  <SelectContent>
                    {tasks?.map((task) => (
                      <SelectItem key={task.id} value={task.id.toString()}>
                        {task.taskName} ({task.category})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="hours">Hours *</Label>
                <Input
                  id="hours"
                  type="number"
                  min="0"
                  max="24"
                  step="0.5"
                  value={hours}
                  onChange={(e) => setHours(e.target.value)}
                  placeholder="8"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="sheetName">Sheet Name</Label>
                <Input
                  id="sheetName"
                  value={sheetName}
                  onChange={(e) => setSheetName(e.target.value)}
                  placeholder="S-101"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="lod">LOD</Label>
                <Select value={lod} onValueChange={setLod}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select LOD" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    <SelectItem value="LOD 200">LOD 200</SelectItem>
                    <SelectItem value="LOD 300">LOD 300</SelectItem>
                    <SelectItem value="LOD 350">LOD 350</SelectItem>
                    <SelectItem value="LOD 400">LOD 400</SelectItem>
                    <SelectItem value="LOD 500">LOD 500</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="aim">AIM</Label>
                <Select value={aim} onValueChange={setAim}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select AIM" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    <SelectItem value="AIM-Brief">AIM-Brief</SelectItem>
                    <SelectItem value="AIM-Concept">AIM-Concept</SelectItem>
                    <SelectItem value="AIM-Design">AIM-Design</SelectItem>
                    <SelectItem value="AIM-Build">AIM-Build</SelectItem>
                    <SelectItem value="AIM-Handover">AIM-Handover</SelectItem>
                    <SelectItem value="AIM-Operation">AIM-Operation</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="taskDescription">Task Description</Label>
              <Input
                id="taskDescription"
                value={taskDescription}
                onChange={(e) => setTaskDescription(e.target.value)}
                placeholder="Additional details about the task"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any additional notes"
                rows={2}
              />
            </div>

            {/* Validation Feedback */}
            {validationErrors.length > 0 && (
              <div className="bg-red-50 border border-red-200 rounded-md p-3 space-y-1">
                {validationErrors.map((error, idx) => (
                  <div key={idx} className="flex items-start gap-2 text-sm text-red-700">
                    <span className="font-semibold">⚠</span>
                    <span>{error}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Daily Hours Info */}
            {hours && selectedDate && (
              <div className={`text-sm p-2 rounded-md ${
                getDailyTotal(selectedDate) + parseFloat(hours || "0") > 24 
                  ? "bg-red-50 text-red-700 border border-red-200" 
                  : getDailyTotal(selectedDate) + parseFloat(hours || "0") > 20
                  ? "bg-yellow-50 text-yellow-700 border border-yellow-200"
                  : "bg-blue-50 text-blue-700 border border-blue-200"
              }`}>
                <strong>Daily Total:</strong> {getDailyTotal(selectedDate).toFixed(1)}h logged + {parseFloat(hours || "0").toFixed(1)}h = {(getDailyTotal(selectedDate) + parseFloat(hours || "0")).toFixed(1)}h / 24h
              </div>
            )}

            <Button 
              onClick={handleAddEntry} 
              disabled={addEntry.isPending || validationErrors.length > 0}
              className={validationErrors.length > 0 ? "opacity-50 cursor-not-allowed" : ""}
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Entry
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Entries List */}
      <Card>
        <CardHeader>
          <CardTitle>Time Entries</CardTitle>
          <CardDescription>All entries for this week</CardDescription>
        </CardHeader>
        <CardContent>
          {!timesheetData?.entries || timesheetData.entries.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No entries yet. Add your first entry above.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Project</TableHead>
                  <TableHead>Task</TableHead>
                  <TableHead>Sheet</TableHead>
                  <TableHead>LOD</TableHead>
                  <TableHead>AIM</TableHead>
                  <TableHead>Hours</TableHead>
                  {!isReadOnly && <TableHead>Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {timesheetData.entries.map((entry) => (
                  <TableRow key={entry.entry.id}>
                    <TableCell>{format(new Date(entry.entry.entryDate), "MMM dd")}</TableCell>
                    <TableCell>
                      {entry.project ? `${entry.project.projectCode}` : "-"}
                    </TableCell>
                    <TableCell>{entry.task?.taskName || "-"}</TableCell>
                    <TableCell>{entry.entry.sheetName || "-"}</TableCell>
                    <TableCell>{entry.entry.lod || "-"}</TableCell>
                    <TableCell>{entry.entry.aim || "-"}</TableCell>
                    <TableCell className="font-medium">{entry.entry.hours}h</TableCell>
                    {!isReadOnly && (
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteEntry(entry.entry.id)}
                          disabled={deleteEntry.isPending}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </TableCell>
                    )}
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
