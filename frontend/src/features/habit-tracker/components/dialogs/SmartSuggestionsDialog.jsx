// features/habit-tracker/components/dialogs/SmartSuggestionsDialog.jsx
import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "../../../../components/ui/dialog";
import { Button } from "../../../../components/ui/button";
import { Card, CardContent } from "../../../../components/ui/card";
import { Badge } from "../../../../components/ui/badge";
import { Sparkles, Check, Loader2, Droplets, Activity, Moon, Heart, Brain, Apple } from "lucide-react";

const ICON_MAP = {
  water: Droplets,
  walk: Activity,
  sleep: Moon,
  heart: Heart,
  mind: Brain,
  food: Apple,
};

const COLOR_MAP = {
  water: "bg-blue-500",
  walk: "bg-green-500",
  sleep: "bg-purple-500",
  heart: "bg-red-500",
  mind: "bg-indigo-500",
  food: "bg-orange-500",
};

export default function SmartSuggestionsDialog({ open, onOpenChange, habits }) {
  const [suggestions, setSuggestions] = useState([]);
  const [addedHabits, setAddedHabits] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setSuggestions([]);
      setAddedHabits([]);
      loadSuggestions();
    }
  }, [open]);

  const loadSuggestions = async () => {
    setIsLoading(true);
    const result = await habits.fetchSmartSuggestions();
    setSuggestions(result || []);
    setIsLoading(false);
  };

  const handleAddHabit = async (suggestion, index) => {
    const success = await habits.addSuggestedHabit(suggestion);
    if (success) {
      setAddedHabits(prev => [...prev, index]);
    }
  };

  const getSuggestionIcon = (name) => {
    const lowerName = name.toLowerCase();
    if (lowerName.includes("water") || lowerName.includes("drink")) return { icon: Droplets, color: "bg-blue-500" };
    if (lowerName.includes("walk") || lowerName.includes("step") || lowerName.includes("exercise")) return { icon: Activity, color: "bg-green-500" };
    if (lowerName.includes("sleep") || lowerName.includes("rest")) return { icon: Moon, color: "bg-purple-500" };
    if (lowerName.includes("heart") || lowerName.includes("cardio")) return { icon: Heart, color: "bg-red-500" };
    if (lowerName.includes("meditat") || lowerName.includes("mind") || lowerName.includes("stress")) return { icon: Brain, color: "bg-indigo-500" };
    if (lowerName.includes("meal") || lowerName.includes("food") || lowerName.includes("nutrition")) return { icon: Apple, color: "bg-orange-500" };
    return { icon: Sparkles, color: "bg-blue-500" };
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[85vh] flex flex-col bg-white">
        <DialogHeader className="p-6 pb-4 border-b">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center shadow-md">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <DialogTitle>Smart Habit Suggestions</DialogTitle>
              <DialogDescription>
                AI-powered recommendations based on your health profile
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Loader2 className="w-10 h-10 animate-spin mb-4 text-purple-600" />
              <p className="text-slate-600 font-medium">Analyzing your health data...</p>
              <p className="text-sm text-slate-400 mt-1">Generating personalized suggestions</p>
            </div>
          ) : suggestions.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              <Sparkles className="w-12 h-12 mx-auto mb-4 text-slate-300" />
              <p>Unable to load suggestions. Please try again.</p>
            </div>
          ) : (
            suggestions.map((suggestion, index) => {
              const { icon: Icon, color } = getSuggestionIcon(suggestion.name);
              const isAdded = addedHabits.includes(index);

              return (
                <Card
                  key={index}
                  className={`border-2 transition-all duration-200 ${
                    isAdded
                      ? "border-emerald-500 bg-emerald-50/50"
                      : "border-slate-200 hover:border-purple-300 hover:shadow-md"
                  }`}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-4 flex-1">
                        <div className={`w-12 h-12 rounded-xl ${color} flex items-center justify-center shadow-sm flex-shrink-0`}>
                          <Icon className="w-6 h-6 text-white" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-slate-900 text-lg">{suggestion.name}</h3>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant="secondary" className="text-xs font-medium bg-slate-100 text-slate-600">
                              Daily
                            </Badge>
                            <span className="text-sm text-slate-500">
                              Target: <span className="font-semibold text-slate-700">{suggestion.target_value} {suggestion.unit}</span>
                            </span>
                          </div>
                        </div>
                      </div>
                      <Button
                        size="sm"
                        className={`min-w-[100px] transition-all ${
                          isAdded
                            ? "bg-emerald-500 hover:bg-emerald-600 text-white"
                            : "gradient-primary shadow-health"
                        }`}
                        onClick={() => handleAddHabit(suggestion, index)}
                        disabled={isAdded}
                      >
                        {isAdded ? (
                          <>
                            <Check className="w-4 h-4 mr-1" />
                            Added
                          </>
                        ) : (
                          "Add Habit"
                        )}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>

        <DialogFooter className="p-6 pt-4 border-t bg-slate-50/50">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button
            variant="outline"
            onClick={loadSuggestions}
            disabled={isLoading}
            className="text-purple-600 hover:text-purple-700 hover:bg-purple-50"
          >
            <Sparkles className="w-4 h-4 mr-2" />
            Refresh
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
