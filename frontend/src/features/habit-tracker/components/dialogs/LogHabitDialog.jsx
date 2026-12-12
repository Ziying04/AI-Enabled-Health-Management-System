// features/habit-tracker/components/dialogs/LogHabitDialog.jsx
import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../../../../components/ui/dialog";
import { Button } from "../../../../components/ui/button";
import { Input } from "../../../../components/ui/input";
import { Label } from "../../../../components/ui/label";
import { Textarea } from "../../../../components/ui/textarea";
import { CheckCircle2 } from "lucide-react";

export default function LogHabitDialog({ open, onOpenChange, habit, onLog }) {
  const [logValue, setLogValue] = useState(0);
  const [logNotes, setLogNotes] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) {
      setLogValue(0);
      setLogNotes("");
      setError("");
    }
  }, [open]);

  const handleValueChange = (val) => {
    setLogValue(val);
    if (val < 0) {
      setError("Value cannot be negative");
    } else {
      setError("");
    }
  };

  const handleSubmit = () => {
    if (logValue < 0) return;
    if (onLog(habit, logValue, logNotes)) {
      setLogValue(0);
      setLogNotes("");
      onOpenChange(false);
    }
  };

  if (!habit) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span className="text-2xl">{habit.icon}</span>
            Log {habit.name}
          </DialogTitle>
          <DialogDescription>Record your progress for today</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Value ({habit.unit})</Label>
            <Input
              type="number"
              min="0"
              placeholder={`Enter ${habit.unit}`}
              value={logValue || ""}
              onChange={(e) => handleValueChange(Number(e.target.value))}
              autoFocus
            />
            {error ? (
              <p className="text-xs text-red-500 font-semibold mt-1">{error}</p>
            ) : (
              <p className="text-xs text-muted-foreground">Target: {habit.targetValue} {habit.unit}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label>Notes (optional)</Label>
            <Textarea
              placeholder="Any notes..."
              value={logNotes}
              onChange={(e) => setLogNotes(e.target.value)}
              rows={2}
            />
          </div>
          <div className="flex gap-2">
            <Button 
              onClick={handleSubmit} 
              disabled={logValue < 0}
              className="flex-1 gradient-primary shadow-health"
            >
              <CheckCircle2 className="w-4 h-4 mr-2" />
              Log Progress
            </Button>
            <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}