// features/habit-tracker/components/dialogs/SymptomLogDialog.jsx
import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../../../../components/ui/dialog";
import { Button } from "../../../../components/ui/button";
import { Input } from "../../../../components/ui/input";
import { Label } from "../../../../components/ui/label";
import { Textarea } from "../../../../components/ui/textarea";
import { Select } from "../../../../components/ui/select";
import { SYMPTOM_CATEGORIES } from "../../constants";

export default function SymptomLogDialog({ open, onOpenChange, onAdd }) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    severity: 5,
    category: "general",
    notes: ""
  });

  useEffect(() => {
    if (!open) {
      setFormData({
        name: "",
        severity: 5,
        category: "general",
        notes: ""
      });
    }
  }, [open]);

  const categoryOptions = SYMPTOM_CATEGORIES.map(cat => ({
    value: cat.value,
    label: (
      <span className="flex items-center gap-2">
        <span>{cat.icon}</span>
        {cat.label}
      </span>
    )
  }));

  const handleSubmit = async () => {
    if (!formData.name || !formData.severity) return;
    setIsSubmitting(true);
    const success = await onAdd(formData);
    setIsSubmitting(false);
    if (success) onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md bg-white">
        <DialogHeader>
          <DialogTitle>Log Symptom</DialogTitle>
          <DialogDescription>Track health symptoms to discover patterns over time</DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Symptom Name *</Label>
            <Input
              placeholder="e.g., Headache, Stomach pain"
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
            />
          </div>
          
          <div className="space-y-2">
            <Label>Severity (1-10) *</Label>
            <Input
              type="number"
              min="1"
              max="10"
              placeholder="5"
              value={formData.severity || ""}
              onChange={(e) => setFormData(prev => ({ ...prev, severity: Number(e.target.value) }))}
            />
            <p className="text-xs text-slate-500">1 = Minimal, 10 = Severe</p>
          </div>

          <div className="space-y-2">
            <Label>Category</Label>
            <Select
              value={formData.category}
              onChange={(value) => setFormData(prev => ({ ...prev, category: value }))}
              options={categoryOptions}
              placeholder="Select category"
            />
          </div>

          <div className="space-y-2">
            <Label>Notes (optional)</Label>
            <Textarea
              placeholder="Triggers, medications taken..."
              value={formData.notes}
              onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
              rows={2}
            />
          </div>
          
          <div className="flex gap-2 pt-4">
            <Button onClick={handleSubmit} disabled={isSubmitting} className="flex-1 gradient-primary shadow-health">
              {isSubmitting ? "Saving..." : "Save Symptom"}
            </Button>
            <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}