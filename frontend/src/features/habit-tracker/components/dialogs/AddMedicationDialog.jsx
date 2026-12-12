// features/habit-tracker/components/dialogs/AddMedicationDialog.jsx
import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../../../../components/ui/dialog";
import { Button } from "../../../../components/ui/button";
import { Input } from "../../../../components/ui/input";
import { Label } from "../../../../components/ui/label";
import { Select } from "../../../../components/ui/select"; 
import { COLORS } from "../../constants";

export default function AddMedicationDialog({ open, onOpenChange, onAdd }) {
  const [formData, setFormData] = useState({
    name: "",
    dosage: "",
    frequency: "once",
    times: [""],
    color: "bg-blue-500" // 2. Update default to match the new format
  });

  useEffect(() => {
    if (!open) {
      setFormData({
        name: "",
        dosage: "",
        frequency: "once",
        times: [""],
        color: "bg-blue-500"
      });
    }
  }, [open]);

  const frequencyOptions = [
    { value: "once", label: "Once daily" },
    { value: "twice", label: "Twice daily" },
    { value: "asNeeded", label: "As needed" }
  ];

  const handleSubmit = () => {
    if (onAdd(formData)) {
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md bg-white">
        <DialogHeader>
          <DialogTitle>Add Medication</DialogTitle>
          <DialogDescription>Set up medication tracking and reminders</DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          {/* Name & Dosage */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Medication Name *</Label>
              <Input
                placeholder="e.g., Lisinopril"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Dosage *</Label>
              <Input
                placeholder="e.g., 10mg"
                value={formData.dosage}
                onChange={(e) => setFormData(prev => ({ ...prev, dosage: e.target.value }))}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Frequency</Label>
            <Select
              value={formData.frequency}
              onChange={(value) => {
                const timesCount = value === "once" ? 1 : value === "twice" ? 2 : 0;
                setFormData(prev => ({ ...prev, frequency: value, times: Array(timesCount).fill("") }));
              }}
              options={frequencyOptions}
              placeholder="Select frequency"
            />
          </div>
            
          {/* 3. New Color Picker UI (Matching CreateHabitDialog) */}
          <div className="space-y-2">
            <Label>Color Tag</Label>
            <div className="flex flex-wrap gap-3 p-1">
              {COLORS?.map((color) => (
                <button
                  key={color.value}
                  onClick={() => setFormData(prev => ({...prev, color: color.value}))}
                  className={`w-8 h-8 rounded-full transition-all ${color.value} ${
                    formData.color === color.value 
                      ? "ring-2 ring-offset-2 ring-slate-900 scale-110" 
                      : "hover:scale-105 opacity-80 hover:opacity-100"
                  }`}
                  title={color.label}
                  type="button" // Prevent form submission
                />
              )) || <p className="text-sm text-muted-foreground">No colors available</p>}
            </div>
          </div>

          {/* Reminder Times Input */}
          {formData.times.length > 0 && (
            <div className="space-y-2">
              <Label>Reminder Times</Label>
              <div className="grid grid-cols-2 gap-2">
                {formData.times.map((time, index) => (
                  <Input
                    key={index}
                    type="time"
                    value={time}
                    onChange={(e) => {
                      const newTimes = [...formData.times];
                      newTimes[index] = e.target.value;
                      setFormData(prev => ({ ...prev, times: newTimes }));
                    }}
                  />
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-2 pt-4">
            <Button onClick={handleSubmit} className="flex-1 gradient-primary shadow-health">Add Medication</Button>
            <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}