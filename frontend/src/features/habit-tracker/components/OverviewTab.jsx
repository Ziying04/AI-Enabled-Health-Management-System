// features/habit-tracker/components/OverviewTab.jsx
import { useState } from "react";
import { Button } from "../../../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../../../components/ui/card";
import { Badge } from "../../../components/ui/badge";
import { Progress } from "../../../components/ui/progress";
import { 
  Plus, Target, Pill, PenLine, RefreshCw, Link2, 
  CheckCircle2, Clock, Check, X, Trash2, Activity,
  Footprints, Heart, Flame, Trophy
} from "lucide-react";
import { format } from "date-fns";
import { SYMPTOM_CATEGORIES } from "../constants";
import CreateHabitDialog from "./dialogs/CreateHabitDialog";
import LogHabitDialog from "./dialogs/LogHabitDialog";
import SymptomLogDialog from "./dialogs/SymptomLogDialog";
import AddMedicationDialog from "./dialogs/AddMedicationDialog";

export default function OverviewTab({ habits, medications, wearables, symptoms, today }) {
  const [showCreateTemplate, setShowCreateTemplate] = useState(false);
  const [showSymptomLogDialog, setShowSymptomLogDialog] = useState(false);
  const [showAddMedication, setShowAddMedication] = useState(false);
  const [loggingHabit, setLoggingHabit] = useState(null);

  const todayMedLogs = medications.getMedLogsForDate(new Date());
  const pendingMeds = todayMedLogs.filter(l => !l.taken && !l.skipped).length;

  const {
    fitbitConnected,
    fitbitData,
    isSyncing,
    connectToFitbit,
    syncFitbitData,
  } = wearables;

  return (
    <div className="space-y-6">
      {/* Action Buttons */}
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => setShowCreateTemplate(true)} className="gradient-primary shadow-health">
          <Plus className="w-4 h-4 mr-2" />
          New Habit
        </Button>
        <Button onClick={() => setShowSymptomLogDialog(true)} variant="outline">
          <Activity className="w-4 h-4 mr-2" />
          Log Symptom
        </Button>
        <Button onClick={() => setShowAddMedication(true)} variant="outline">
          <Pill className="w-4 h-4 mr-2" />
          Add Medication
        </Button>
        {fitbitConnected ? (
          fitbitData ? (
            <Button 
              onClick={syncFitbitData} 
              disabled={isSyncing} 
              variant="outline"
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${isSyncing ? 'animate-spin' : ''}`} />
              {isSyncing ? 'Syncing...' : 'Sync Fitbit'}
            </Button>
          ) : (
            <Button 
              onClick={syncFitbitData} 
              disabled={isSyncing}
              className="bg-[#00B0B9] hover:bg-[#0099A3]"
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${isSyncing ? 'animate-spin' : ''}`} />
              {isSyncing ? 'Syncing...' : 'Sync Fitbit Data'}
            </Button>
          )
        ) : (
          <Button onClick={connectToFitbit} variant="outline">
            <Link2 className="w-4 h-4 mr-2" />
            Connect Fitbit
          </Button>
        )}
      </div>

      {/* Today's Habits Grid */}
      <Card className="shadow-sm border-slate-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="w-5 h-5 text-indigo-600" />
            Today's Habits
          </CardTitle>
        </CardHeader>
        <CardContent>
          {habits.templates.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Target className="w-10 h-10 mx-auto mb-2 opacity-50" />
              <p>No habits yet. Create your first habit template!</p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {habits.templates.map(template => {
                const todayLog = habits.getTodayLog(template.id);
                const progress = habits.getProgress(template);
                const isComplete = progress >= 100;

                return (
                  <div
                    key={template.id}
                    className={`relative p-4 rounded-xl border transition-all duration-200 ${
                      isComplete 
                        ? 'bg-white border-emerald-500 shadow-md shadow-emerald-100 ring-1 ring-emerald-500/20' 
                        : 'bg-white border-slate-200 hover:border-indigo-300 hover:shadow-md'
                    }`}
                  >
                    {/* Header Section */}
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`w-10 h-10 rounded-xl ${template.color} flex items-center justify-center text-lg text-white shadow-sm`}>
                          {template.icon}
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-semibold text-slate-900 truncate">{template.name}</h4>
                          <p className="text-xs text-muted-foreground font-medium">
                            Target: {template.targetValue} {template.unit}
                          </p>
                        </div>
                      </div>
                      
                      {/* Completion Badge */}
                      {isComplete && (
                        <div className="flex-shrink-0">
                          <Badge className="bg-emerald-500 hover:bg-emerald-600 text-white gap-1 pl-1.5 pr-2">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span className="text-[10px] font-bold uppercase tracking-wider">Done</span>
                          </Badge>
                        </div>
                      )}
                    </div>

                    {/* Progress Bar */}
                    <div className="mb-4">
                      <div className="flex justify-between text-xs mb-1.5">
                        <span className="font-medium text-slate-700">
                          {todayLog?.value || 0} <span className="text-muted-foreground">/ {template.targetValue} {template.unit}</span>
                        </span>
                        <span className={`font-bold ${isComplete ? 'text-emerald-600' : 'text-slate-600'}`}>
                          {Math.min(Math.round(progress), 100)}%
                        </span>
                      </div>
                      <Progress 
                        value={progress} 
                        className="h-2.5 bg-slate-100" 
                        // Customizing the indicator color based on completion
                        indicatorClassName={isComplete ? "bg-emerald-500" : "bg-indigo-600"}
                      />
                    </div>

                    {/* Buttons */}
                    <div className="flex gap-2">
                      <Button 
                        size="sm" 
                        variant={isComplete ? "outline" : "secondary"}
                        className={`flex-1 font-medium ${isComplete ? 'border-emerald-200 text-emerald-700 hover:bg-emerald-50' : ''}`}
                        onClick={() => habits.quickLog(template, 1)}
                      >
                        +1
                      </Button>
                      <Button 
                        size="sm" 
                        variant="outline" 
                        className="flex-1" 
                        onClick={() => setLoggingHabit(template)}
                      >
                        Log
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Today's Medications */}
      <Card className="shadow-sm border-slate-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Pill className="w-5 h-5 text-purple-600" />
            Today's Medications
            {pendingMeds > 0 && (
              <Badge variant="destructive" className="ml-2 animate-pulse">
                {pendingMeds} Pending
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {todayMedLogs.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Pill className="w-10 h-10 mx-auto mb-2 opacity-50" />
              <p>No medications scheduled for today.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {todayMedLogs.map(log => (
                <div
                  key={log.id}
                  className={`flex items-center justify-between p-3 rounded-xl border transition-colors ${
                    log.taken ? 'bg-green-50/50 border-green-200' : 
                    log.skipped ? 'bg-red-50/50 border-red-200' : 'bg-white border-slate-100 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-full ${log.taken ? 'bg-green-100 text-green-600' : 'bg-slate-100 text-slate-500'}`}>
                      <Clock className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900">{log.medication_name}</p>
                      <p className="text-xs text-muted-foreground font-medium">{log.time}</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {log.taken ? (
                      <Badge className="bg-green-100 text-green-800 hover:bg-green-200 border-0">Taken</Badge>
                    ) : log.skipped ? (
                      <Badge variant="destructive">Skipped</Badge>
                    ) : (
                      <>
                        <Button 
                          size="sm" 
                          className="h-8 w-8 rounded-full bg-green-600 hover:bg-green-700 p-0"
                          onClick={() => medications.markMedicationTaken(log.id)}
                        >
                          <Check className="w-4 h-4 text-white" />
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="h-8 w-8 rounded-full border-slate-300 text-slate-500 hover:text-red-600 hover:border-red-200 hover:bg-red-50 p-0"
                          onClick={() => medications.markMedicationSkipped(log.id)}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Symptoms Logs */}
      <Card className="shadow-sm border-slate-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-indigo-600" />
            Today's Symptoms
          </CardTitle>
        </CardHeader>
        <CardContent>
          {symptoms.symptoms.filter(l => l.date === today).length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Activity className="w-10 h-10 mx-auto mb-2 opacity-50" />
              <p>No symptoms logged today.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {symptoms.symptoms.filter(l => l.date === today).map(log => (
                <div key={log.id} className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-100 hover:border-slate-300 transition-colors">
                  <div className="flex items-center gap-3">
                    <span className="text-xl bg-white p-2 rounded-md shadow-sm border border-slate-100">
                      {SYMPTOM_CATEGORIES.find(c => c.value === log.category)?.icon || '🤒'}
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                         <p className="font-semibold text-slate-900">{log.name}</p>
                         <Badge variant="outline" className={`text-xs px-1.5 py-0 border-0 ${log.severity >= 8 ? 'bg-red-100 text-red-800' : log.severity >= 5 ? 'bg-orange-100 text-orange-800' : 'bg-yellow-100 text-yellow-800'}`}>
                          Severity {log.severity}/10
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(log.created_at), 'h:mm a')} 
                        {log.notes && ` • ${log.notes}`}
                      </p>
                    </div>
                  </div>
                  <Button 
                    size="sm" 
                    variant="ghost" 
                    className="text-slate-400 hover:text-red-500 hover:bg-red-50"
                    onClick={() => symptoms.deleteSymptom(log.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Fitbit Data - Only show when connected and data available */}
      {fitbitConnected && fitbitData && (
        <Card className="shadow-sm border-teal-100 bg-teal-50/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-teal-900">
              <Activity className="w-5 h-5 text-teal-600" />
              Today's Fitbit Data
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {fitbitData.steps !== undefined && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-white border border-slate-100 shadow-sm">
                  <div className="p-2 bg-indigo-50 rounded-full">
                    <Footprints className="w-4 h-4 text-indigo-500" />
                  </div>
                  <div>
                    <p className="text-[10px] uppercase font-bold text-slate-400">Steps</p>
                    <p className="font-bold text-slate-900">
                      {typeof fitbitData.steps === 'number' 
                        ? fitbitData.steps.toLocaleString() 
                        : fitbitData.steps}
                    </p>
                  </div>
                </div>
              )}
              {fitbitData.heartRate !== undefined && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-white border border-slate-100 shadow-sm">
                   <div className="p-2 bg-red-50 rounded-full">
                    <Heart className="w-4 h-4 text-red-500" />
                  </div>
                  <div>
                    <p className="text-[10px] uppercase font-bold text-slate-400">Heart Rate</p>
                    <p className="font-bold text-slate-900">{fitbitData.heartRate} bpm</p>
                  </div>
                </div>
              )}
              {fitbitData.calories !== undefined && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-white border border-slate-100 shadow-sm">
                   <div className="p-2 bg-orange-50 rounded-full">
                    <Flame className="w-4 h-4 text-orange-500" />
                  </div>
                  <div>
                    <p className="text-[10px] uppercase font-bold text-slate-400">Calories</p>
                    <p className="font-bold text-slate-900">
                      {typeof fitbitData.calories === 'number'
                        ? fitbitData.calories.toLocaleString()
                        : fitbitData.calories}
                    </p>
                  </div>
                </div>
              )}
              {fitbitData.activeMinutes !== undefined && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-white border border-slate-100 shadow-sm">
                  <div className="p-2 bg-green-50 rounded-full">
                    <Activity className="w-4 h-4 text-green-500" />
                  </div>
                  <div>
                    <p className="text-[10px] uppercase font-bold text-slate-400">Active</p>
                    <p className="font-bold text-slate-900">{fitbitData.activeMinutes} min</p>
                  </div>
                </div>
              )}
              {fitbitData.sleepHours !== undefined && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-white border border-slate-100 shadow-sm">
                  <div className="p-2 bg-purple-50 rounded-full">
                    <span className="text-sm">😴</span>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase font-bold text-slate-400">Sleep</p>
                    <p className="font-bold text-slate-900">{fitbitData.sleepHours} hrs</p>
                  </div>
                </div>
              )}
              {fitbitData.distance !== undefined && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-white border border-slate-100 shadow-sm">
                  <div className="p-2 bg-teal-50 rounded-full">
                    <span className="text-sm">🏃</span>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase font-bold text-slate-400">Distance</p>
                    <p className="font-bold text-slate-900">{fitbitData.distance} km</p>
                  </div>
                </div>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-3 text-center">
              Synced from Fitbit • Just now
            </p>
          </CardContent>
        </Card>
      )}

      {/* Dialogs */}
      <CreateHabitDialog 
        open={showCreateTemplate}
        onOpenChange={setShowCreateTemplate}
        onCreate={habits.createTemplate}
      />
      
      <LogHabitDialog 
        open={!!loggingHabit}
        onOpenChange={(open) => !open && setLoggingHabit(null)}
        habit={loggingHabit}
        onLog={habits.logHabit}
      />
      
      <SymptomLogDialog 
        open={showSymptomLogDialog}
        onOpenChange={setShowSymptomLogDialog}
        onAdd={symptoms.addSymptom}
      />
      
      <AddMedicationDialog 
        open={showAddMedication}
        onOpenChange={setShowAddMedication}
        onAdd={medications.addMedication}
      />
    </div>
  );
}