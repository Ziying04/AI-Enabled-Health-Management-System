// features/habit-tracker/components/SymptomsTab.jsx
import { useState } from "react";
import { Button } from "../../../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../../../components/ui/card";
import { Badge } from "../../../components/ui/badge";
import { Plus, ActivitySquare, AlertCircle, Trash2, ChevronDown, ChevronUp } from "lucide-react";
import { format } from "date-fns";
import { SYMPTOM_CATEGORIES } from "../constants/index";
import SymptomLogDialog from "./dialogs/SymptomLogDialog";

const SEVERITY_GROUPS = [
  { label: "Severe",   min: 8, max: 10, color: "bg-red-100 text-red-800",    dot: "bg-red-500"    },
  { label: "Moderate", min: 5, max: 7,  color: "bg-orange-100 text-orange-800", dot: "bg-orange-500" },
  { label: "Mild",     min: 1, max: 4,  color: "bg-yellow-100 text-yellow-800", dot: "bg-yellow-500" },
];

function severityStyle(s) {
  if (s >= 8) return "bg-red-100 text-red-800";
  if (s >= 5) return "bg-orange-100 text-orange-800";
  return "bg-yellow-100 text-yellow-800";
}

export default function SymptomsTab({ symptoms, today }) {
  const [showDialog, setShowDialog]       = useState(false);
  const [filterCategory, setFilterCategory] = useState("all");
  const [showAll, setShowAll]             = useState(false);

  const allSymptoms = symptoms.symptoms || [];

  const filtered = filterCategory === "all"
    ? allSymptoms
    : allSymptoms.filter(s => s.category === filterCategory);

  const displayed = showAll ? filtered : filtered.slice(0, 8);
  const todayCount = allSymptoms.filter(s => s.date === today).length;

  // Summary counts by severity
  const severe   = allSymptoms.filter(s => s.severity >= 8).length;
  const moderate = allSymptoms.filter(s => s.severity >= 5 && s.severity < 8).length;
  const mild     = allSymptoms.filter(s => s.severity < 5).length;

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold text-slate-900">Symptoms Log</h2>
        <Button onClick={() => setShowDialog(true)} className="gradient-primary shadow-health">
          <Plus className="w-4 h-4 mr-2" />
          Log Symptom
        </Button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <p className="text-xs text-slate-500 font-medium mb-1">Total Logged</p>
          <p className="text-2xl font-bold text-slate-900">{allSymptoms.length}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <p className="text-xs text-slate-500 font-medium mb-1">Today</p>
          <p className="text-2xl font-bold text-indigo-600">{todayCount}</p>
        </div>
        <div className="bg-red-50 border border-red-100 rounded-xl p-4 shadow-sm">
          <p className="text-xs text-red-600 font-medium mb-1">Severe (8–10)</p>
          <p className="text-2xl font-bold text-red-700">{severe}</p>
        </div>
        <div className="bg-orange-50 border border-orange-100 rounded-xl p-4 shadow-sm">
          <p className="text-xs text-orange-600 font-medium mb-1">Moderate (5–7)</p>
          <p className="text-2xl font-bold text-orange-700">{moderate}</p>
        </div>
      </div>

      {/* Category filter pills */}
      <div className="flex gap-2 flex-wrap">
        <button
          onClick={() => setFilterCategory("all")}
          className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
            filterCategory === "all"
              ? "gradient-primary text-white border-transparent"
              : "bg-white text-slate-600 border-slate-200 hover:border-indigo-300"
          }`}
        >
          All
        </button>
        {SYMPTOM_CATEGORIES.map(cat => (
          <button
            key={cat.value}
            onClick={() => setFilterCategory(cat.value)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all flex items-center gap-1.5 ${
              filterCategory === cat.value
                ? "gradient-primary text-white border-transparent"
                : "bg-white text-slate-600 border-slate-200 hover:border-indigo-300"
            }`}
          >
            <span>{cat.icon}</span> {cat.label}
          </button>
        ))}
      </div>

      {/* Symptoms list */}
      <Card className="shadow-sm border-slate-200">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-slate-900">
            <ActivitySquare className="w-5 h-5 text-indigo-600" />
            {filterCategory === "all" ? "All Symptoms" : SYMPTOM_CATEGORIES.find(c => c.value === filterCategory)?.label}
            {filtered.length > 0 && (
              <Badge variant="outline" className="ml-1 text-xs">{filtered.length}</Badge>
            )}
          </CardTitle>
          <CardDescription>Sorted by most recent</CardDescription>
        </CardHeader>
        <CardContent>
          {filtered.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <AlertCircle className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p>No symptoms logged yet.</p>
              <Button
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={() => setShowDialog(true)}
              >
                <Plus className="w-4 h-4 mr-1.5" /> Log your first symptom
              </Button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {displayed.map(log => (
                <div
                  key={log.id}
                  className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-100 hover:border-slate-200 hover:bg-white transition-all"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xl bg-white p-2 rounded-lg border border-slate-100 shadow-sm flex items-center justify-center w-10 h-10 flex-shrink-0">
                      {SYMPTOM_CATEGORIES.find(c => c.value === log.category)?.icon || "🤒"}
                    </span>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-slate-900 text-sm">{log.name}</p>
                        <Badge
                          variant="outline"
                          className={`text-xs px-1.5 py-0 border-0 ${severityStyle(log.severity)}`}
                        >
                          Severity {log.severity}/10
                        </Badge>
                        {log.date === today && (
                          <Badge className="text-[10px] px-1.5 py-0 bg-indigo-100 text-indigo-700 border-0">Today</Badge>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {format(new Date(log.created_at), "MMM d, h:mm a")}
                        {log.notes && <span className="text-slate-400"> · {log.notes}</span>}
                      </p>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-slate-300 hover:text-red-500 hover:bg-red-50 h-8 w-8 p-0 flex-shrink-0"
                    onClick={() => symptoms.deleteSymptom(log.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}

              {/* Show more / less */}
              {filtered.length > 8 && (
                <button
                  onClick={() => setShowAll(v => !v)}
                  className="w-full flex items-center justify-center gap-1.5 py-2.5 text-sm text-slate-500 hover:text-indigo-600 transition-colors"
                >
                  {showAll ? (
                    <><ChevronUp className="w-4 h-4" /> Show less</>
                  ) : (
                    <><ChevronDown className="w-4 h-4" /> Show {filtered.length - 8} more</>
                  )}
                </button>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <SymptomLogDialog
        open={showDialog}
        onOpenChange={setShowDialog}
        onAdd={symptoms.addSymptom}
      />
    </div>
  );
}