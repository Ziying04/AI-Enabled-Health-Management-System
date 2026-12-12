// features/habit-tracker/components/dialogs/SuggestionDetailDialog.jsx
import { useState } from "react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "../../../../components/ui/dialog";
import { Button } from "../../../../components/ui/button";
import { Badge } from "../../../../components/ui/badge";
import { Input } from "../../../../components/ui/input";
import { Label } from "../../../../components/ui/label";
import {
  Sparkles, Check, X, PenLine, Target, Repeat, Lightbulb,
} from "lucide-react";

export default function SuggestionDetailDialog({ open, onOpenChange, suggestion, onSave, onDismiss }) {
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editedSuggestion, setEditedSuggestion] = useState(null);

  if (!suggestion) return null;

  const current = isEditing ? editedSuggestion : suggestion;

  const handleOpenEdit = () => {
    setEditedSuggestion({ ...suggestion });
    setIsEditing(true);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const success = await onSave(current);
      if (success) {
        setIsEditing(false);
        onOpenChange(false);
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleDismiss = () => {
    onDismiss?.();
    onOpenChange(false);
  };

  const FREQUENCY_COLORS = {
    daily: "bg-blue-100 text-blue-700",
    weekly: "bg-violet-100 text-violet-700",
    monthly: "bg-amber-100 text-amber-700",
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px] p-0 overflow-hidden bg-white">
        {/* ── Hero Header ── */}
        <div className="relative bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-700 p-6 pb-8">
          {/* Background sparkle pattern */}
          <div className="absolute inset-0 opacity-10 pointer-events-none"
            style={{ backgroundImage: "radial-gradient(circle at 20% 20%, white 1px, transparent 1px), radial-gradient(circle at 80% 80%, white 1px, transparent 1px)", backgroundSize: "40px 40px" }}
          />
          <div className="relative flex items-start gap-4">
            {/* Icon bubble */}
            <div className={`w-16 h-16 rounded-2xl ${current.color || "bg-white/20"} flex items-center justify-center text-3xl shadow-lg border-2 border-white/30 flex-shrink-0`}>
              {current.icon || "✨"}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <Badge className="bg-white/20 text-white border-white/30 text-xs px-2 py-0.5 backdrop-blur-sm">
                  <Sparkles className="w-3 h-3 mr-1" />
                  AI Suggestion
                </Badge>
              </div>
              {isEditing ? (
                <Input
                  value={editedSuggestion.name}
                  onChange={e => setEditedSuggestion(p => ({ ...p, name: e.target.value }))}
                  className="text-white bg-white/20 border-white/30 placeholder-white/60 font-bold text-xl h-auto py-1 mt-1"
                  placeholder="Habit name"
                />
              ) : (
                <h2 className="text-xl font-bold text-white leading-tight">{current.name}</h2>
              )}
              <Badge className={`mt-2 text-xs font-semibold capitalize ${FREQUENCY_COLORS[current.frequency] || "bg-blue-100 text-blue-700"}`}>
                <Repeat className="w-3 h-3 mr-1" />
                {current.frequency || "daily"}
              </Badge>
            </div>
          </div>
        </div>

        {/* ── Body ── */}
        <div className="px-6 py-5 space-y-5">
          {/* Target */}
          <div className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <div className="w-9 h-9 rounded-lg bg-violet-100 flex items-center justify-center flex-shrink-0">
              <Target className="w-4 h-4 text-violet-600" />
            </div>
            <div className="flex-1">
              <p className="text-xs text-slate-500 font-medium uppercase tracking-wide">Daily Target</p>
              {isEditing ? (
                <div className="flex items-center gap-2 mt-0.5">
                  <Input
                    type="number"
                    value={editedSuggestion.target_value}
                    onChange={e => setEditedSuggestion(p => ({ ...p, target_value: parseInt(e.target.value) || 0 }))}
                    className="w-24 h-7 text-sm font-semibold"
                  />
                  <Input
                    value={editedSuggestion.unit}
                    onChange={e => setEditedSuggestion(p => ({ ...p, unit: e.target.value }))}
                    className="w-28 h-7 text-sm"
                    placeholder="unit"
                  />
                </div>
              ) : (
                <p className="font-bold text-slate-900 text-lg">
                  {current.target_value} <span className="font-normal text-slate-500 text-base">{current.unit}</span>
                </p>
              )}
            </div>
          </div>

          {/* Description */}
          <div>
            <Label className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5 flex items-center gap-1.5">
              <PenLine className="w-3.5 h-3.5" /> Description
            </Label>
            {isEditing ? (
              <textarea
                value={editedSuggestion.description || ""}
                onChange={e => setEditedSuggestion(p => ({ ...p, description: e.target.value }))}
                rows={3}
                className="w-full text-sm text-slate-700 rounded-lg border border-slate-200 p-3 resize-none focus:outline-none focus:ring-2 focus:ring-violet-400"
              />
            ) : (
              <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 rounded-lg p-3 border border-slate-100">
                {current.description || "No description provided."}
              </p>
            )}
          </div>

          {/* AI Reason */}
          {current.reason && (
            <div className="flex items-start gap-3 p-3.5 rounded-xl bg-amber-50 border border-amber-200">
              <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                <Lightbulb className="w-4 h-4 text-amber-600" />
              </div>
              <div>
                <p className="text-xs font-semibold text-amber-700 uppercase tracking-wide mb-0.5">Why this habit?</p>
                <p className="text-sm text-amber-800 leading-relaxed">{current.reason}</p>
              </div>
            </div>
          )}
        </div>

        {/* ── Footer ── */}
        <DialogFooter className="px-6 py-4 border-t bg-slate-50 flex flex-col sm:flex-row gap-2">
          {isEditing ? (
            <>
              <Button variant="outline" size="sm" onClick={() => setIsEditing(false)} className="flex-1">
                Cancel Edit
              </Button>
              <Button
                size="sm"
                onClick={handleSave}
                disabled={isSaving}
                className="flex-1 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white"
              >
                {isSaving ? "Saving…" : (
                  <><Check className="w-4 h-4 mr-1.5" />Save Habit</>
                )}
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleDismiss}
                className="text-slate-500 hover:text-red-600 hover:bg-red-50"
              >
                <X className="w-4 h-4 mr-1.5" />
                Dismiss
              </Button>
              <Button variant="outline" size="sm" onClick={handleOpenEdit} className="flex-1 border-violet-200 text-violet-700 hover:bg-violet-50">
                <PenLine className="w-4 h-4 mr-1.5" />
                Edit then Save
              </Button>
              <Button
                size="sm"
                onClick={handleSave}
                disabled={isSaving}
                className="flex-1 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white"
              >
                {isSaving ? "Saving…" : (
                  <><Check className="w-4 h-4 mr-1.5" />Save as Habit</>
                )}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
