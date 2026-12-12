// features/habit-tracker/components/HabitsTab.jsx
import { useState } from "react";
import { Button } from "../../../components/ui/button";
import { Card, CardContent } from "../../../components/ui/card";
import { Badge } from "../../../components/ui/badge";
import { Progress } from "../../../components/ui/progress";
import {
  Plus, Target, Settings, Trash2, CheckCircle2, Flame,
  RotateCcw, Loader2, BarChart2, Sparkles, RefreshCw, ChevronRight,
} from "lucide-react";
import CreateHabitDialog from "./dialogs/CreateHabitDialog";
import EditHabitDialog from "./dialogs/EditHabitDialog";
import LogHabitDialog from "./dialogs/LogHabitDialog";
import HabitDetailDialog from "./dialogs/HabitDetailDialog";
import SuggestionDetailDialog from "./dialogs/SuggestionDetailDialog";
import AIAnalyticsDisplay from "./AIAnalyticsDisplay";

export default function HabitsTab({ habits }) {
  const [showCreateTemplate, setShowCreateTemplate] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [loggingHabit, setLoggingHabit] = useState(null);
  const [viewingTemplate, setViewingTemplate] = useState(null);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [viewingSuggestion, setViewingSuggestion] = useState(null);
  const [viewingSuggestionIndex, setViewingSuggestionIndex] = useState(null);

  const handleCreateHabit = async (newTemplate) => {
    const success = await habits.createTemplate(newTemplate);
    if (success) setShowCreateTemplate(false);
  };

  const handleUpdateHabit = async (updatedTemplate, frequencyChanged) => {
    const success = await habits.updateTemplate(updatedTemplate, frequencyChanged);
    if (success) setEditingTemplate(null);
  };

  const handleLogHabit = async (habit, value, notes) => {
    const success = await habits.logHabit(habit, value, notes);
    if (success) setLoggingHabit(null);
  };

  const handleSaveSuggestion = async (suggestion) => {
    return await habits.addSuggestedHabit(suggestion);
  };

  const handleDismissSuggestion = () => {
    if (viewingSuggestionIndex !== null) {
      habits.dismissSuggestion(viewingSuggestionIndex);
    }
  };

  const visibleSuggestions = (habits.backgroundSuggestions || []).filter(
    (_, i) => !habits.dismissedIndices?.has(i)
  );

  if (habits.isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-slate-500">
        <Loader2 className="w-8 h-8 animate-spin mb-4 text-indigo-600" />
        <p>Loading your habits...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold text-slate-900">My Habits</h2>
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
          <Button onClick={() => setShowCreateTemplate(true)} className="gradient-primary shadow-health">
            <Plus className="w-4 h-4 mr-2" />
            New Habit
          </Button>
        </div>
      </div>

      {/* Analytics — toggleable */}
      {showAnalytics && (
        <AIAnalyticsDisplay
          type="habits"
          data={habits.habitLogs}
          contextData={{ templates: habits.templates }}
        />
      )}

      {/* Two-column: habits grid + suggestions sidebar */}
      <div className="flex gap-6 items-start">

        {/* Habits grid */}
        <div className="flex-1 min-w-0">
          {habits.templates.length === 0 ? (
            <Card className="shadow-sm border-slate-200">
              <CardContent className="py-12 text-center">
                <Target className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                <h3 className="font-medium text-lg mb-2 text-slate-900">No habits yet</h3>
                <p className="text-slate-500 mb-6">Create your first habit template to start tracking.</p>
                <Button onClick={() => setShowCreateTemplate(true)} className="gradient-primary">
                  <Plus className="w-4 h-4 mr-2" />
                  Create First Habit
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {habits.templates.map(template => {
                const todayLog = habits.getTodayLog(template.id, template.frequency, template.created_at);
                const progress = habits.getProgress(template);
                const streak = habits.getStreak(template.id);
                const isComplete = progress >= 100;

                return (
                  <div
                    key={template.id}
                    className={`relative p-5 rounded-xl border transition-all duration-200 bg-white ${
                      isComplete
                        ? "border-emerald-500 shadow-md shadow-emerald-100 ring-1 ring-emerald-500/20"
                        : "border-slate-200 hover:border-indigo-300 hover:shadow-md"
                    }`}
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-xl ${template.color} flex items-center justify-center text-xl text-white shadow-sm`}>
                          {template.icon}
                        </div>
                        <div>
                          <h3 className="font-semibold text-slate-900">{template.name}</h3>
                          <p className="text-xs text-slate-500 font-medium capitalize">{template.frequency}</p>
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost" size="icon"
                          className="h-8 w-8 text-slate-400 hover:text-purple-600"
                          onClick={() => setViewingTemplate(template)}
                          title="View history"
                        >
                          <BarChart2 className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost" size="icon"
                          className="h-8 w-8 text-slate-400 hover:text-indigo-600"
                          onClick={() => setEditingTemplate(template)}
                          title="Edit"
                        >
                          <Settings className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost" size="icon"
                          className="h-8 w-8 text-slate-400 hover:text-red-600"
                          onClick={() => habits.deleteTemplate(template.id)}
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>

                    {template.description && (
                      <p className="text-sm text-slate-500 mb-4 line-clamp-2">{template.description}</p>
                    )}

                    <div className="space-y-2 mb-4">
                      <div className="flex justify-between text-xs font-medium">
                        <span className="text-slate-500">
                          {template.frequency === "daily" ? "Today's Progress"
                            : template.frequency === "weekly" ? "This Week's Progress"
                            : "This Month's Progress"}
                        </span>
                        <span className={isComplete ? "text-emerald-600 font-bold" : "text-slate-700"}>
                          {todayLog?.value || 0} / {template.target_value} {template.unit}
                        </span>
                      </div>
                      <Progress
                        value={progress}
                        className="h-2.5 bg-slate-100"
                        indicatorClassName={isComplete ? "bg-emerald-500" : "bg-indigo-600"}
                      />
                    </div>

                    <div className="flex items-center justify-between text-sm text-slate-500 mb-4">
                      <div className="flex items-center gap-1.5">
                        <Flame className={`w-4 h-4 ${streak > 0 ? "text-orange-500 fill-orange-500" : "text-slate-300"}`} />
                        <span className={streak > 0 ? "text-orange-600 font-medium" : ""}>{streak} day streak</span>
                      </div>
                      {isComplete && (
                        <Badge className="bg-emerald-500 text-white gap-1 pl-1.5 pr-2 hover:bg-emerald-600">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Done
                        </Badge>
                      )}
                    </div>

                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant={isComplete ? "outline" : "secondary"}
                        className={`flex-1 font-medium ${isComplete ? "border-emerald-200 text-emerald-700 hover:bg-emerald-50" : ""}`}
                        onClick={() => habits.quickLog(template, 1)}
                      >
                        +1
                      </Button>
                      <Button
                        variant="outline" size="sm" className="flex-1"
                        onClick={() => setLoggingHabit(template)}
                      >
                        <Plus className="w-4 h-4 mr-1" />
                        Log
                      </Button>
                      {todayLog && (
                        <Button
                          variant="ghost" size="sm"
                          onClick={() => habits.resetTodayLog(template.id, template.frequency, template.created_at)}
                          title="Reset today"
                          className="text-slate-400 hover:text-slate-600"
                        >
                          <RotateCcw className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* AI Suggestions Sidebar */}
        {(habits.isSuggestionsGenerating || habits.isSuggestionsReady) && (
          <div className="w-72 flex-shrink-0 sticky top-6">
            <div className="relative overflow-hidden rounded-2xl border border-violet-200/60 bg-gradient-to-br from-violet-50 via-purple-50 to-indigo-50 shadow-sm">
              <div className="absolute -top-6 -right-6 w-32 h-32 rounded-full bg-violet-400/10 blur-2xl pointer-events-none" />
              <div className="absolute -bottom-6 -left-6 w-24 h-24 rounded-full bg-indigo-400/10 blur-xl pointer-events-none" />

              {/* Sidebar header */}
              <div className="relative flex items-center justify-between px-4 pt-4 pb-3">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shadow-sm">
                    <Sparkles className="w-3.5 h-3.5 text-white" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-slate-800 text-sm">AI Suggestions</span>
                      <Badge className="bg-violet-100 text-violet-700 border-violet-200 text-[10px] px-1.5 py-0 font-semibold">✨</Badge>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      {habits.isSuggestionsGenerating
                        ? "Analysing your health…"
                        : `${visibleSuggestions.length} suggestion${visibleSuggestions.length !== 1 ? "s" : ""}`}
                    </p>
                  </div>
                </div>
                <Button
                  size="sm" variant="ghost"
                  onClick={habits.reloadSuggestions}
                  disabled={habits.isSuggestionsGenerating}
                  className="text-violet-600 hover:text-violet-800 hover:bg-violet-100 h-7 w-7 p-0"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${habits.isSuggestionsGenerating ? "animate-spin" : ""}`} />
                </Button>
              </div>

              {/* Suggestion cards */}
              <div className="relative px-4 pb-4 max-h-[70vh] overflow-y-auto space-y-2.5 custom-scrollbar">
                {habits.isSuggestionsGenerating ? (
                  [0, 1, 2].map(i => (
                    <div key={i} className="bg-white/60 rounded-xl p-3 border border-violet-100 animate-pulse">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-8 h-8 rounded-lg bg-slate-200 flex-shrink-0" />
                        <div className="flex-1 space-y-1">
                          <div className="h-3 bg-slate-200 rounded w-3/4" />
                          <div className="h-2 bg-slate-100 rounded w-1/2" />
                        </div>
                      </div>
                      <div className="h-2 bg-slate-100 rounded w-full" />
                    </div>
                  ))
                ) : visibleSuggestions.length === 0 ? (
                  <div className="text-center py-6 text-slate-400 text-xs">
                    <Sparkles className="w-6 h-6 mx-auto mb-1 text-slate-300" />
                    All suggestions dismissed.
                  </div>
                ) : (
                  habits.backgroundSuggestions.map((suggestion, idx) => {
                    if (habits.dismissedIndices?.has(idx)) return null;
                    return (
                      <SuggestionCard
                        key={idx}
                        suggestion={suggestion}
                        onView={() => {
                          setViewingSuggestion(suggestion);
                          setViewingSuggestionIndex(idx);
                        }}
                      />
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}

      </div>

      {/* Dialogs */}
      <CreateHabitDialog
        open={showCreateTemplate}
        onOpenChange={setShowCreateTemplate}
        onCreate={handleCreateHabit}
      />
      <EditHabitDialog
        open={!!editingTemplate}
        onOpenChange={(open) => !open && setEditingTemplate(null)}
        template={editingTemplate}
        onUpdate={handleUpdateHabit}
      />
      <LogHabitDialog
        open={!!loggingHabit}
        onOpenChange={(open) => !open && setLoggingHabit(null)}
        habit={loggingHabit}
        onLog={handleLogHabit}
      />
      <HabitDetailDialog
        open={!!viewingTemplate}
        onOpenChange={(open) => !open && setViewingTemplate(null)}
        template={viewingTemplate}
        habits={habits}
      />
      <SuggestionDetailDialog
        open={!!viewingSuggestion}
        onOpenChange={(open) => { if (!open) { setViewingSuggestion(null); setViewingSuggestionIndex(null); } }}
        suggestion={viewingSuggestion}
        onSave={handleSaveSuggestion}
        onDismiss={handleDismissSuggestion}
      />
    </div>
  );
}

// Suggestion mini-card
function SuggestionCard({ suggestion, onView }) {
  return (
    <div className="group bg-white/80 backdrop-blur-sm rounded-xl p-3 border border-violet-100 hover:border-violet-300 hover:shadow-md transition-all duration-200">
      <div className="flex items-start gap-2.5 mb-2">
        <div className={`w-9 h-9 rounded-xl ${suggestion.color || "bg-violet-500"} flex items-center justify-center text-lg shadow-sm flex-shrink-0`}>
          {suggestion.icon || "✨"}
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="font-semibold text-slate-900 text-xs leading-tight line-clamp-1">{suggestion.name}</h4>
          <p className="text-[11px] text-slate-500 mt-0.5 capitalize">
            {suggestion.frequency} · {suggestion.target_value} {suggestion.unit}
          </p>
        </div>
      </div>
      {suggestion.reason && (
        <p className="text-[11px] text-slate-500 leading-relaxed line-clamp-2 mb-2">{suggestion.reason}</p>
      )}
      <button
        onClick={onView}
        className="w-full flex items-center justify-center gap-1 text-[11px] font-semibold text-violet-600 hover:text-violet-800 bg-violet-50 hover:bg-violet-100 rounded-lg py-1.5 transition-colors"
      >
        View Details
        <ChevronRight className="w-3 h-3" />
      </button>
    </div>
  );
}