// features/habit-tracker/hooks/useSymptoms.js
import { useState, useEffect } from "react";
import { useToast } from "../../../components/use-toast";
import { format } from "date-fns";
import {
  getSymptoms,
  createSymptom,
  deleteSymptom as apiDeleteSymptom,
} from "../../../api/habits"; 

export const useSymptoms = (token) => {
  const { toast, Toasts } = useToast();
  const today = format(new Date(), 'yyyy-MM-dd');

  const [symptoms, setSymptoms] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    const fetchLogs = async () => {
      try {
        setIsLoading(true);
        const data = await getSymptoms(token);
        setSymptoms(data);
      } catch (error) {
        toast({ title: "Failed to load symptoms", description: error.message, variant: "destructive" });
      } finally {
        setIsLoading(false);
      }
    };
    fetchLogs();
  }, []);

  const getSymptomsForDate = (date) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    return symptoms.filter(log => log.date === dateStr);
  };

  const addSymptom = async (newSymptom) => {
    if (!newSymptom.name || !newSymptom.severity) {
      toast({
        title: "Missing information",
        description: "Please fill in the symptom name and severity.",
        variant: "destructive"
      });
      return false;
    }

    try {
      const created = await createSymptom(token, { ...newSymptom, date: today });
      setSymptoms(prev => [created, ...prev]);
      toast({ title: "Symptom logged", description: `"${created.name}" has been logged.` });
      return true;
    } catch (error) {
      toast({ title: "Failed to add symptom", description: error.message, variant: "destructive" });
      return false;
    }
  };

  const deleteSymptom = async (id) => {
    try {
      await apiDeleteSymptom(token, id); 
      setSymptoms(prev => prev.filter(l => l.id !== id));
      toast({ title: "Symptom log deleted" });
    } catch (error) {
      toast({ title: "Failed to delete symptom", description: error.message, variant: "destructive" });
    }
  };

  return {
    symptoms,
    isLoading,
    Toasts,
    getSymptomsForDate,
    addSymptom,
    deleteSymptom,
  };
};