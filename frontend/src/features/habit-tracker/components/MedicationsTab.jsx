// features/habit-tracker/components/MedicationsTab.jsx
import { useState } from "react";
import { Button } from "../../../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../../../components/ui/card";
import { Badge } from "../../../components/ui/badge";
import { Plus, Pill, Clock, Check, X, Trash2, BarChart2, Power } from "lucide-react";
import AddMedicationDialog from "./dialogs/AddMedicationDialog";
import AIAnalyticsDisplay from "./AIAnalyticsDisplay";

function getMedColorStyle(colorClass) {
  if (!colorClass) return { bg: "bg-slate-50", text: "text-slate-700", border: "border-slate-200", dot: "bg-slate-400" };
  if (colorClass.includes("blue"))   return { bg: "bg-blue-50",    text: "text-blue-900",    border: "border-blue-200",    dot: "bg-blue-500"    };
  if (colorClass.includes("red"))    return { bg: "bg-red-50",     text: "text-red-900",     border: "border-red-200",     dot: "bg-red-500"     };
  if (colorClass.includes("green"))  return { bg: "bg-emerald-50", text: "text-emerald-900", border: "border-emerald-200", dot: "bg-emerald-500" };
  if (colorClass.includes("yellow") || colorClass.includes("orange")) return { bg: "bg-amber-50", text: "text-amber-900", border: "border-amber-200", dot: "bg-amber-500" };
  if (colorClass.includes("purple")) return { bg: "bg-purple-50",  text: "text-purple-900",  border: "border-purple-200",  dot: "bg-purple-500"  };
  if (colorClass.includes("teal"))   return { bg: "bg-teal-50",    text: "text-teal-900",    border: "border-teal-200",    dot: "bg-teal-500"    };
  return { bg: "bg-slate-50", text: "text-slate-700", border: "border-slate-200", dot: "bg-slate-400" };
}

export default function MedicationsTab({ medications, today }) {
  const [showAddMedication, setShowAddMedication] = useState(false);
  const [showAnalytics, setShowAnalytics]         = useState(false);

  const todayMedLogs = medications.getMedLogsForDate(new Date());
  const pendingCount = todayMedLogs.filter(l => !l.taken && !l.skipped).length;
  const activeMeds   = medications.medications.filter(m => m.is_active);
  const inactiveMeds = medications.medications.filter(m => !m.is_active);

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold text-slate-900">Medications</h2>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowAnalytics(v => !v)}
            className={showAnalytics ? "border-indigo-300 bg-indigo-50 text-indigo-600" : ""}
          >
            <BarChart2 className="w-4 h-4 mr-1.5" />
            {showAnalytics ? "Hide Analytics" : "Show Analytics"}
          </Button>
          <Button onClick={() => setShowAddMedication(true)} className="gradient-primary shadow-health">
            <Plus className="w-4 h-4 mr-2" />
            Add Medication
          </Button>
        </div>
      </div>

      {/* Analytics — toggleable */}
      {showAnalytics && !medications.isLoading && (
        <AIAnalyticsDisplay
          type="medications"
          data={medications.medicationLogs}
          contextData={{ medications: medications.medications }}
        />
      )}

      {/* Two-column: schedule + medications sidebar */}
      <div className="flex gap-6 items-start">

        {/* Today's Schedule (main) */}
        <div className="flex-1 min-w-0">
          <Card className="shadow-sm border-slate-200">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-slate-900">
                <Clock className="w-5 h-5 text-purple-600" />
                Today's Schedule
                {pendingCount > 0 && (
                  <Badge variant="destructive" className="ml-1 animate-pulse">
                    {pendingCount} pending
                  </Badge>
                )}
              </CardTitle>
              <CardDescription>Track your medication intake for today</CardDescription>
            </CardHeader>
            <CardContent>
              {todayMedLogs.length === 0 ? (
                <div className="text-center py-12 text-slate-400">
                  <Pill className="w-10 h-10 mx-auto mb-2 opacity-30" />
                  <p>No medications scheduled for today.</p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-4"
                    onClick={() => setShowAddMedication(true)}
                  >
                    <Plus className="w-4 h-4 mr-1.5" /> Add your first medication
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {todayMedLogs.map(log => (
                    <div
                      key={log.id}
                      className={`flex items-center justify-between p-4 rounded-xl border transition-all ${
                        log.taken   ? "bg-green-50/60 border-green-200" :
                        log.skipped ? "bg-red-50/60 border-red-200"   :
                                      "bg-white border-slate-100 hover:border-slate-300 hover:shadow-sm"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`p-2.5 rounded-full ${log.taken ? "bg-green-100 text-green-600" : "bg-slate-100 text-slate-500"}`}>
                          <Clock className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900">{log.medication_name}</p>
                          <p className="text-xs text-slate-500 font-medium">{log.time}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {log.taken ? (
                          <Badge className="bg-green-100 text-green-800 hover:bg-green-200 border-0 px-3">Taken ✓</Badge>
                        ) : log.skipped ? (
                          <Badge variant="destructive">Skipped</Badge>
                        ) : (
                          <>
                            <Button
                              size="sm"
                              className="h-9 w-9 rounded-full bg-green-600 hover:bg-green-700 p-0"
                              onClick={() => medications.markMedicationTaken(log)}
                              title="Mark as Taken"
                            >
                              <Check className="w-4 h-4 text-white" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-9 w-9 rounded-full border-slate-300 text-slate-500 hover:text-red-600 hover:border-red-200 hover:bg-red-50 p-0"
                              onClick={() => medications.markMedicationSkipped(log)}
                              title="Skip"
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
        </div>

        {/* All Medications sidebar */}
        {medications.medications.length > 0 && (
          <div className="w-72 flex-shrink-0 sticky top-6 space-y-3">

            {/* Active medications */}
            <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span className="text-sm font-semibold text-slate-800">Active</span>
                  <Badge className="bg-emerald-100 text-emerald-700 border-0 text-xs px-1.5 py-0">{activeMeds.length}</Badge>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 w-7 p-0 text-slate-400 hover:text-indigo-600"
                  onClick={() => setShowAddMedication(true)}
                  title="Add medication"
                >
                  <Plus className="w-3.5 h-3.5" />
                </Button>
              </div>
              <div className="p-3 space-y-2 max-h-80 overflow-y-auto">
                {activeMeds.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-3">No active medications</p>
                ) : (
                  activeMeds.map(med => {
                    const style = getMedColorStyle(med.color);
                    return (
                      <div key={med.id} className={`rounded-xl p-3 border ${style.bg} ${style.border} transition-all`}>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className={`w-2 h-2 rounded-full flex-shrink-0 mt-1.5 ${style.dot}`} />
                            <div className="min-w-0">
                              <p className={`text-sm font-semibold truncate ${style.text}`}>{med.name}</p>
                              <p className="text-xs text-slate-500">{med.dosage} · {med.times?.join(", ")}</p>
                            </div>
                          </div>
                          <div className="flex gap-1 flex-shrink-0">
                            {/* Active/inactive toggle — visible always */}
                            <button
                              onClick={() => medications.toggleMedicationActive(med.id)}
                              title="Deactivate"
                              className="w-7 h-7 rounded-lg flex items-center justify-center bg-emerald-100 text-emerald-600 hover:bg-red-100 hover:text-red-600 transition-colors"
                            >
                              <Power className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => medications.deleteMedication(med.id)}
                              title="Delete"
                              className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-300 hover:bg-red-50 hover:text-red-500 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        {med.instructions && (
                          <p className="text-[11px] text-slate-500 mt-1.5 ml-4 line-clamp-1">{med.instructions}</p>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Inactive medications (only shown if any exist) */}
            {inactiveMeds.length > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-slate-300" />
                  <span className="text-sm font-semibold text-slate-500">Inactive</span>
                  <Badge className="bg-slate-100 text-slate-500 border-0 text-xs px-1.5 py-0">{inactiveMeds.length}</Badge>
                </div>
                <div className="p-3 space-y-2 max-h-48 overflow-y-auto">
                  {inactiveMeds.map(med => (
                    <div key={med.id} className="rounded-xl p-3 border border-slate-100 bg-slate-50 opacity-60 transition-all hover:opacity-80">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-2 h-2 rounded-full flex-shrink-0 bg-slate-300" />
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-slate-500 truncate">{med.name}</p>
                            <p className="text-xs text-slate-400">{med.dosage}</p>
                          </div>
                        </div>
                        <div className="flex gap-1 flex-shrink-0">
                          {/* Reactivate */}
                          <button
                            onClick={() => medications.toggleMedicationActive(med.id)}
                            title="Reactivate"
                            className="w-7 h-7 rounded-lg flex items-center justify-center bg-slate-100 text-slate-400 hover:bg-emerald-100 hover:text-emerald-600 transition-colors"
                          >
                            <Power className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => medications.deleteMedication(med.id)}
                            title="Delete"
                            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-300 hover:bg-red-50 hover:text-red-500 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>
        )}

      </div>

      <AddMedicationDialog
        open={showAddMedication}
        onOpenChange={setShowAddMedication}
        onAdd={medications.addMedication}
      />
    </div>
  );
}