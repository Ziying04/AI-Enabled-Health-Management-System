// features/habit-tracker/components/dialogs/CreateHabitDialog.jsx
import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "../../../../components/ui/dialog";
import { Button } from "../../../../components/ui/button";
import { Input } from "../../../../components/ui/input";
import { Label } from "../../../../components/ui/label";
import { Textarea } from "../../../../components/ui/textarea";
import { Select } from "../../../../components/ui/select"; // Using the wrapper now
import { ICONS, COLORS } from "../../constants";

export default function CreateHabitDialog({ open, onOpenChange, onCreate }) {
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    frequency: "daily",
    target_value: 1,
    unit: "times",
    icon: "💧",
    color: "bg-blue-500",
  });

  // Define options for the wrapper (Value = lowercase, Label = Uppercase)
  const frequencyOptions = [
    { value: "daily", label: "Daily" },
    { value: "weekly", label: "Weekly" },
    { value: "monthly", label: "Monthly" }
  ];

  useEffect(() => {
    if (open) {
      setFormData({
        name: "",
        description: "",
        frequency: "daily",
        target_value: 1,
        unit: "times",
        icon: "💧",
        color: "bg-blue-500",
      });
    }
  }, [open]);

  const handleSubmit = () => {
    onCreate(formData);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] max-h-[85vh] flex flex-col p-0 gap-0 bg-white">
        
        <DialogHeader className="p-6 pb-4 border-b">
          <DialogTitle>Create New Habit</DialogTitle>
          <DialogDescription>
            Set up a new habit to track daily, weekly, or monthly.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          
          {/* Name & Description */}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Habit Name</Label>
              <Input 
                id="name" 
                placeholder="e.g., Drink Water" 
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="desc">Description (Optional)</Label>
              <Textarea 
                id="desc" 
                placeholder="Why do you want to build this habit?" 
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
              />
            </div>
          </div>

          {/* Targets */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Target Value</Label>
              <Input 
                type="number" 
                min="1"
                value={formData.target_value}
                onChange={(e) => setFormData({...formData, target_value: parseInt(e.target.value) || 1})}
              />
            </div>
            <div className="space-y-2">
              <Label>Unit</Label>
              <Input 
                placeholder="e.g., cups, mins" 
                value={formData.unit}
                onChange={(e) => setFormData({...formData, unit: e.target.value})}
              />
            </div>
          </div>

          {/* Frequency Dropdown - NOW USING THE WRAPPER STYLE */}
          <div className="space-y-2">
            <Label>Frequency</Label>
            <Select 
              value={formData.frequency} 
              onChange={(val) => setFormData({...formData, frequency: val})}
              options={frequencyOptions}
              placeholder="Select frequency"
            />
          </div>

          {/* Visuals: Icon & Color */}
          <div className="space-y-4 pt-2">
            <div className="space-y-2">
              <Label>Icon</Label>
              <div className="flex flex-wrap gap-2 p-2 border rounded-md bg-slate-50">
                {ICONS?.map((icon) => (
                  <button
                    key={icon}
                    onClick={() => setFormData({...formData, icon})}
                    className={`w-10 h-10 rounded-lg text-xl flex items-center justify-center transition-all ${
                      formData.icon === icon 
                        ? "bg-white shadow-md ring-2 ring-indigo-500 scale-110" 
                        : "hover:bg-white hover:shadow-sm"
                    }`}
                  >
                    {icon}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label>Color</Label>
              <div className="flex flex-wrap gap-3">
                {COLORS?.map((color) => (
                  <button
                    key={color.value}
                    onClick={() => setFormData({...formData, color: color.value})}
                    className={`w-8 h-8 rounded-full transition-all ${color.value} ${
                      formData.color === color.value 
                        ? "ring-2 ring-offset-2 ring-slate-900 scale-110" 
                        : "hover:scale-105 opacity-80 hover:opacity-100"
                    }`}
                    title={color.label}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="p-6 pt-4 border-t bg-slate-50/50">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={!formData.name} className="gradient-primary shadow-health">
            Create Habit
          </Button>
        </DialogFooter>

      </DialogContent>
    </Dialog>
  );
}