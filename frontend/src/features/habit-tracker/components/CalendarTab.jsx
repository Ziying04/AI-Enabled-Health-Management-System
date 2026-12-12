// features/habit-tracker/components/CalendarTab.jsx
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "../../../components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../../components/ui/select";
import { Calendar } from "../../../components/ui/calendar";
import { CalendarDays, Target, Pill, PenLine, Clock, Check, X, Activity } from "lucide-react";
import { format } from "date-fns";
import { SYMPTOM_CATEGORIES } from "../constants";

export default function CalendarTab({ habits, medications, symptoms }) {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [calendarFilter, setCalendarFilter] = useState("all");

  const hasActivity = (date) => {
    return (
      habits.getLogsForDate(date).length > 0 || 
      medications.getMedLogsForDate(date).length > 0 || 
      symptoms.getSymptomsForDate(date).length > 0
    );
  };

  const habitLogsForDate = habits.getLogsForDate(selectedDate);
  const medLogsForDate = medications.getMedLogsForDate(selectedDate);
  const symptomsForDate = symptoms.getSymptomsForDate(selectedDate);

  const showHabits = calendarFilter === "all" || calendarFilter === "habits";
  const showMeds = calendarFilter === "all" || calendarFilter === "medications";
  const showSymptoms = calendarFilter === "all" || calendarFilter === "symptoms";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-xl font-semibold flex items-center gap-2 text-slate-900">
          <CalendarDays className="w-5 h-5" />
          Calendar View
        </h2>
        <Select value={calendarFilter} onValueChange={setCalendarFilter}>
          <SelectTrigger className="w-full sm:w-[200px] bg-white">
            <SelectValue placeholder="Filter by type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Activity</SelectItem>
            <SelectItem value="habits">Habits Only</SelectItem>
            <SelectItem value="medications">Medications Only</SelectItem>
            <SelectItem value="symptoms">Symptoms Only</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Main Content - Flex Layout to fix sizing issues */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        
        {/* Left Column: Calendar Widget */}
        {/* We wrap the Card in a div with fixed width to prevent squashing */}
        <div className="w-full lg:w-auto flex-none">
            <Card className="shadow-sm border-slate-200">
            <CardContent className="p-4 flex justify-center">
                <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={setSelectedDate}
                modifiers={{ hasActivity }}
                modifiersStyles={{
                    hasActivity: {
                    fontWeight: 'bold',
                    color: 'var(--primary)',
                    }
                }}
                components={{
                    DayContent: ({ date, ...props }) => (
                    <div className="relative flex items-center justify-center w-9 h-9 text-sm">
                        <span className="z-10">{date.getDate()}</span>
                        {hasActivity(date) && !props.selected && (
                        <div className="absolute bottom-1.5 w-1 h-1 rounded-full bg-blue-500" />
                        )}
                    </div>
                    )
                }}
                className="rounded-md border"
                />
            </CardContent>
            {/* Legend */}
            <div className="px-6 pb-4 border-t border-slate-100 mt-0 pt-3">
                <div className="flex items-center justify-center gap-2 text-xs text-slate-500">
                <div className="w-2 h-2 rounded-full bg-blue-500" />
                <span>Has Activity</span>
                </div>
            </div>
            </Card>
        </div>

        {/* Right Column: Activity Feed */}
        <Card className="shadow-sm border-slate-200 flex-1 w-full min-h-[500px]">
          <CardHeader className="pb-4 border-b border-slate-100">
            <CardTitle className="text-lg text-slate-900">
              {selectedDate ? format(selectedDate, 'MMMM d, yyyy') : 'Select a date'}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            {selectedDate && (
              <div className="space-y-8">
                
                {/* 1. Habits Section */}
                {showHabits && habitLogsForDate.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                      <Target className="w-4 h-4 text-slate-500" />
                      Habits
                    </h4>
                    <div className="space-y-2">
                      {habitLogsForDate.map(log => {
                        const template = habits.templates.find(t => t.id === log.templateId);
                        if (!template) return null;
                        return (
                          <div key={log.id} className="flex items-center gap-4 p-3 rounded-2xl bg-slate-50 border border-slate-100">
                            <div className={`w-10 h-10 rounded-xl ${template.color} flex items-center justify-center text-white text-lg shadow-sm`}>
                              {template.icon}
                            </div>
                            <div className="flex-1">
                              <p className="font-semibold text-slate-900 text-sm">{template.name}</p>
                              <p className="text-xs text-slate-500 font-medium">{log.value} {template.unit}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 2. Medications Section */}
                {showMeds && medLogsForDate.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                      <Pill className="w-4 h-4 text-slate-500" />
                      Medications
                    </h4>
                    <div className="space-y-2">
                      {medLogsForDate.map(log => (
                        <div 
                          key={log.id} 
                          className={`flex items-center gap-4 p-3 rounded-2xl border ${
                            log.taken ? 'bg-green-50 border-green-100' : 'bg-slate-50 border-slate-100'
                          }`}
                        >
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-sm ${
                            log.taken ? 'bg-green-500 text-white' : 'bg-white text-slate-400'
                          }`}>
                            {log.taken ? <Check className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
                          </div>
                          <div className="flex-1">
                            <p className="font-semibold text-slate-900 text-sm">{log.medication_name}</p>
                            <div className="flex items-center gap-2 text-xs">
                              <span className="font-medium text-slate-500">{log.time}</span>
                              <span className="text-slate-300">•</span>
                              <span className={log.taken ? "text-green-600 font-medium" : "text-slate-400"}>
                                {log.taken ? 'Taken' : log.skipped ? 'Skipped' : 'Pending'}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 3. Symptoms Section */}
                {showSymptoms && symptomsForDate.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                      <Activity className="w-4 h-4 text-blue-500" />
                      Symptoms Log
                    </h4>
                    <div className="space-y-2">
                      {symptomsForDate.map(log => (
                        <div key={log.id} className="flex items-center gap-4 p-3 rounded-2xl bg-slate-50 border border-slate-100">
                          <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-lg shadow-sm">
                            {SYMPTOM_CATEGORIES.find(c => c.value === log.category)?.icon || '🤒'}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <p className="font-semibold text-slate-900 text-sm">{log.name}</p>
                              <span className={`text-[10px] px-1.5 py-0 rounded border-0 ${log.severity >= 8 ? 'bg-red-100 text-red-800' : log.severity >= 5 ? 'bg-orange-100 text-orange-800' : 'bg-yellow-100 text-yellow-800'}`}>
                                Sev {log.severity}/10
                              </span>
                            </div>
                            {log.notes && (
                              <p className="text-xs text-slate-500 font-medium truncate mt-0.5">{log.notes}</p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Empty State */}
                {habitLogsForDate.length === 0 && 
                 medLogsForDate.length === 0 && 
                 symptomsForDate.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-12 text-slate-400">
                    <div className="w-16 h-16 rounded-full bg-slate-50 flex items-center justify-center mb-4">
                      <Activity className="w-8 h-8 opacity-20" />
                    </div>
                    <p className="text-sm font-medium">No activity recorded for this date</p>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}