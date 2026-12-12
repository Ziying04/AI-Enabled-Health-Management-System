// features/habit-tracker/components/dialogs/HabitDetailDialog.jsx
import { useMemo } from "react";
import { format, subDays, eachDayOfInterval } from "date-fns";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../../../../components/ui/dialog";
import { Button } from "../../../../components/ui/button";
import { Progress } from "../../../../components/ui/progress";
import { Badge } from "../../../../components/ui/badge";
import { Flame, CheckCircle2, RotateCcw, Archive } from "lucide-react";

export default function HabitDetailDialog({ open, onOpenChange, template, habits }) {
  if (!template) return null;

  const todayLog   = habits.getTodayLog(template.id, template.frequency, template.created_at);
  const progress   = habits.getProgress(template);
  const streak     = habits.getStreak(template.id);
  const isComplete = progress >= 100;

  // --- All logs for this template, newest first ---
  const allLogs = useMemo(() =>
    habits.habitLogs
      .filter(l => l.habit_id === template.id)
      .sort((a, b) => b.date.localeCompare(a.date)),
    [habits.habitLogs, template.id]
  );

  // --- Total completions (periods where value >= target) ---
  const completionCount = useMemo(() => {
    if (template.frequency === 'daily') {
      return allLogs.filter(l => l.value >= template.target_value).length;
    }
    // For weekly/monthly, group by period and sum
    const periodMap = {};
    allLogs.forEach(log => {
      const key = template.frequency === 'weekly'
        ? `${new Date(log.date).getFullYear()}-W${Math.ceil(new Date(log.date).getDate() / 7)}`
        : log.date.slice(0, 7); // YYYY-MM
      periodMap[key] = (periodMap[key] || 0) + log.value;
    });
    return Object.values(periodMap).filter(v => v >= template.target_value).length;
  }, [allLogs, template]);

  // --- Heatmap: last 28 days ---
  const heatmapDays = useMemo(() => {
    const days = eachDayOfInterval({ start: subDays(new Date(), 27), end: new Date() });
    const created = new Date(template.created_at);
    created.setHours(0, 0, 0, 0);

    return days.map(day => {
      const dayClean = new Date(day);
      dayClean.setHours(0, 0, 0, 0);
      const dateStr = format(day, 'yyyy-MM-dd');
      let value = 0;

      if (template.frequency === 'daily') {
        const log = allLogs.find(l => l.date === dateStr);
        value = log?.value || 0;

      } else {
        const cycleLength = template.frequency === 'weekly' ? 7 : 30;
        const daysSinceCreation = Math.floor((dayClean - created) / (1000 * 60 * 60 * 24));
        const cyclesElapsed = Math.floor(daysSinceCreation / cycleLength);
        const periodStart = new Date(created);
        periodStart.setDate(created.getDate() + cyclesElapsed * cycleLength);
        const periodStartStr = format(periodStart, 'yyyy-MM-dd');
        const log = allLogs.find(l => l.date === periodStartStr);
        value = log?.value || 0;
      }

      const ratio = value / template.target_value;
      const level = ratio === 0 ? 0 : ratio < 0.33 ? 1 : ratio < 0.66 ? 2 : ratio < 1 ? 3 : 4;
      return { dateStr, value, level, label: format(day, 'MMM d') };
    });
  }, [allLogs, template]);


  const periodLabel = template.frequency === 'daily' ? "Today"
    : template.frequency === 'weekly' ? "This week"
    : "This month";

  // --- Completion action handlers ---
  const handleNewCycle = async () => {
    await habits.resetTodayLog(template.id, template.frequency, template.created_at);
  };

  const handleArchive = async () => {
    await habits.deleteTemplate(template.id);
    onOpenChange(false);
  };

  const heatmapColors = ["bg-slate-100", "bg-emerald-100", "bg-emerald-200", "bg-emerald-400", "bg-emerald-500"];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg p-0 overflow-hidden">

        {/* Header */}
        <DialogHeader className="px-6 pt-6 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3 mb-4">
            <div className={`w-11 h-11 rounded-xl ${template.color} flex items-center justify-center text-xl shadow-sm`}>
              {template.icon}
            </div>
            <div>
              <DialogTitle className="text-base font-semibold text-slate-900">{template.name}</DialogTitle>
              <DialogDescription className="text-xs text-slate-400 capitalize mt-0.5">
                {template.frequency} · target {template.target_value} {template.unit}
              </DialogDescription>
            </div>
          </div>

          {/* Stats row */}
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: "Current streak", value: streak, unit: "days" },
              { label: periodLabel, value: `${todayLog?.value || 0}`, unit: template.unit },
              { label: "Completions", value: completionCount, unit: "times" },
            ].map(({ label, value, unit }) => (
              <div key={label} className="bg-slate-50 rounded-lg p-3">
                <p className="text-xs text-slate-400 mb-1">{label}</p>
                <p className="text-lg font-semibold text-slate-800">
                  {value} <span className="text-xs font-normal text-slate-400">{unit}</span>
                </p>
              </div>
            ))}
          </div>
        </DialogHeader>

        <div className="px-6 py-4 space-y-5 max-h-[65vh] overflow-y-auto">

          {/* Current period progress */}
          <div>
            <div className="flex justify-between text-xs font-medium text-slate-500 mb-1.5">
              <span>{periodLabel}'s progress</span>
              <span className={isComplete ? "text-emerald-600 font-bold" : "text-slate-700"}>
                {todayLog?.value || 0} / {template.target_value} {template.unit}
              </span>
            </div>
            <Progress
              value={progress}
              className="h-2.5 bg-slate-100"
              indicatorClassName={isComplete ? "bg-emerald-500" : "bg-blue-500"}
            />
          </div>

          {/* Heatmap */}
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wide mb-2">Last 28 days</p>
            <div className="flex gap-1 mb-1">
              {["M","T","W","T","F","S","S"].map((d, i) => (
                <span key={i} className="flex-1 text-center text-[9px] text-slate-400">{d}</span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {heatmapDays.map(({ dateStr, level, label, value }) => (
                <div
                  key={dateStr}
                  title={`${label}: ${value} ${template.unit}`}
                  className={`aspect-square rounded-sm ${heatmapColors[level]}`}
                />
              ))}
            </div>
            <div className="flex items-center gap-1.5 mt-2 justify-end">
              <span className="text-[10px] text-slate-400">Less</span>
              {heatmapColors.map((c, i) => (
                <div key={i} className={`w-3 h-3 rounded-sm ${c}`} />
              ))}
              <span className="text-[10px] text-slate-400">More</span>
            </div>
          </div>

          {/* Log history */}
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wide mb-2">Log history</p>
            {allLogs.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-4">No logs yet.</p>
            ) : (
              <div className="space-y-1.5">
                {allLogs.map(log => {
                  const done = log.value >= template.target_value;
                  return (
                    <div key={log.id} className="flex items-center justify-between px-3 py-2.5 bg-slate-50 rounded-lg">
                      <span className="text-sm text-slate-500">{format(new Date(log.date), 'MMM d, yyyy')}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-slate-800">{log.value} {template.unit}</span>
                        {done && (
                          <Badge className="text-[10px] px-2 py-0 bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-50">
                            <CheckCircle2 className="w-3 h-3 mr-1" /> Done
                          </Badge>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Completion banner */}
          {isComplete && (
            <div className="border border-emerald-300 bg-emerald-50 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-1">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <p className="text-sm font-semibold text-emerald-800">Target reached!</p>
              </div>
              <p className="text-xs text-emerald-700 mb-3">
                You've completed your {template.frequency} goal. Want to start a fresh cycle or archive this habit?
              </p>
              <div className="flex gap-2">
                <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white" onClick={handleNewCycle}>
                  <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
                  Start new cycle
                </Button>
                <Button size="sm" variant="outline" className="border-emerald-300 text-emerald-700 hover:bg-emerald-100" onClick={handleArchive}>
                  <Archive className="w-3.5 h-3.5 mr-1.5" />
                  Archive habit
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-100 flex justify-end">
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>Close</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}