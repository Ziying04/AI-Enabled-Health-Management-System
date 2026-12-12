// features/habit-tracker/components/dialogs/EditHabitDialog.jsx
import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../../../../components/ui/dialog";
import { Button } from "../../../../components/ui/button";
import { Input } from "../../../../components/ui/input";
import { Label } from "../../../../components/ui/label";
import { Textarea } from "../../../../components/ui/textarea";
import { AlertTriangle, Loader2 } from "lucide-react";

const FREQUENCIES = ["daily", "weekly", "monthly"];

export default function EditHabitDialog({ open, onOpenChange, template, onUpdate }) {
  const [formData, setFormData] = useState(null);
  const [originalFrequency, setOriginalFrequency] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (template) {
      setFormData({ ...template });
      setOriginalFrequency(template.frequency);
    }
  }, [template]);

  const set = (k, v) => setFormData(prev => ({ ...prev, [k]: v }));

  const frequencyChanged = formData?.frequency !== originalFrequency;

  const handleSubmit = async () => {
    setIsSubmitting(true);
    await onUpdate(formData, frequencyChanged);
    setIsSubmitting(false);
  };

  if (!formData) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Habit Template</DialogTitle>
          <DialogDescription>Update your habit settings</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">

          {/* Name */}
          <div className="space-y-2">
            <Label htmlFor="edit-name">Habit Name</Label>
            <Input
              id="edit-name"
              value={formData.name}
              onChange={e => set("name", e.target.value)}
              placeholder="e.g. Morning Run"
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="edit-desc">Description</Label>
            <Textarea
              id="edit-desc"
              value={formData.description || ""}
              onChange={e => set("description", e.target.value)}
              rows={2}
              placeholder="Optional notes about this habit"
            />
          </div>

          {/* Frequency */}
          <div className="space-y-2">
            <Label>Frequency</Label>
            <div className="flex gap-2">
              {FREQUENCIES.map(freq => (
                <button
                  key={freq}
                  type="button"
                  onClick={() => set("frequency", freq)}
                  className={`flex-1 py-2 rounded-lg text-sm font-medium border transition-all capitalize ${
                    formData.frequency === freq
                      ? "gradient-primary text-white border-transparent shadow-sm"
                      : "bg-white text-slate-600 border-slate-200 hover:border-indigo-300 hover:text-indigo-600"
                  }`}
                >
                  {freq}
                </button>
              ))}
            </div>
          </div>

          {/* Frequency change warning */}
          {frequencyChanged && (
            <div className="flex gap-2.5 p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-800">
              <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-500" />
              <p className="text-xs leading-relaxed">
                Changing frequency will reset this habit's current progress so the period is recalculated correctly. Historical logs are kept.
              </p>
            </div>
          )}

          {/* Target + Unit */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="edit-target">
                Target&nbsp;
                <span className="text-slate-400 font-normal text-xs capitalize">
                  (per {formData.frequency})
                </span>
              </Label>
              <Input
                id="edit-target"
                type="number"
                min={1}
                value={formData.target_value}
                onChange={e => set("target_value", Number(e.target.value))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-unit">Unit</Label>
              <Input
                id="edit-unit"
                value={formData.unit}
                onChange={e => set("unit", e.target.value)}
                placeholder="e.g. steps, minutes"
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-2">
            <Button
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="flex-1 gradient-primary shadow-health"
            >
              {isSubmitting
                ? <><Loader2 className="w-4 h-4 animate-spin mr-2" />Saving…</>
                : "Save Changes"}
            </Button>
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
              Cancel
            </Button>
          </div>

        </div>
      </DialogContent>
    </Dialog>
  );
}