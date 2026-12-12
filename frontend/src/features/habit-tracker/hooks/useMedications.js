// features/habit-tracker/hooks/useMedications.js
import { useState, useEffect } from "react";
import { useToast } from "../../../components/use-toast";
import { format, subDays } from "date-fns";
import * as api from "../../../api/medications";

export const useMedications = (token) => {
  const { toast, Toasts } = useToast();
  const today = format(new Date(), 'yyyy-MM-dd');

  const [medications, setMedications] = useState([]);
  const [medicationLogs, setMedicationLogs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Initial Fetch
  useEffect(() => {
    if (!token) return;
    
    const fetchAll = async () => {
      try {
        setIsLoading(true);
        const [medsData, logsData] = await Promise.all([
          api.getMedications(token),
          api.getMedicationLogs(token, format(subDays(new Date(), 30), 'yyyy-MM-dd')) // Last 30 days
        ]);
        
        setMedications(medsData);
        setMedicationLogs(logsData);
        
        // Auto-generation is handled by the UI using `getMedLogsForDate`.
        // However, if we need missing logs generated per day, we can do it lazily when viewing that day.
      } catch (error) {
        console.error("Failed to fetch medications", error);
        toast({ title: "Failed to load medications", description: error.message, variant: "destructive" });
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchAll();
  }, [token]);

  const getMedLogsForDate = (date) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    
    // First, find all logs already present in the database for this date
    const dbLogs = medicationLogs.filter(log => log.date === dateStr);
    
    // Then, for any active medication started on or before this date, guarantee a log exists for each time
    const activeMeds = medications.filter(m => m.is_active && m.start_date <= dateStr);
    
    const generatedLogs = [];
    
    activeMeds.forEach(med => {
      med.times.forEach(time => {
        // Find if this log already exists in dbLogs
        const existing = dbLogs.find(l => l.medication_id === med.id && l.time === time);
        if (existing) {
          generatedLogs.push(existing);
        } else {
          // Provide a transient mock log so the UI shows it as pending
          generatedLogs.push({
            id: `temp-${med.id}-${time}-${dateStr}`,
            medication_id: med.id,
            medication_name: `${med.name} ${med.dosage}`,
            time,
            date: dateStr,
            taken: false,
            skipped: false,
            isTransient: true
          });
        }
      });
    });
    
    return generatedLogs;
  };

  const addMedication = async (newMedication) => {
    if (!newMedication.name || !newMedication.dosage) {
      toast({ 
        title: "Missing information", 
        description: "Please provide medication name and dosage.", 
        variant: "destructive" 
      });
      return false;
    }

    try {
      const payload = {
        name: newMedication.name,
        dosage: newMedication.dosage,
        frequency: newMedication.frequency === "once" 
          ? "Once daily" 
          : newMedication.frequency === "twice" 
          ? "Twice daily" 
          : "As needed",
        times: newMedication.times.filter(t => t.trim() !== ""),
        start_date: today,
        is_active: true,
        color: newMedication.color || "blue",
        instructions: newMedication.instructions || ""
      };

      const created = await api.createMedication(token, payload);
      setMedications(prev => [...prev, created]);
      
      toast({ 
        title: "Medication added", 
        description: "Your medication has been added to your schedule." 
      });
      return true;
    } catch (error) {
      toast({ title: "Failed to add medication", description: error.message, variant: "destructive" });
      return false;
    }
  };

  const syncLog = async (logData, taken, skipped) => {
    try {
      const dbPayload = {
        medication_id: logData.medication_id,
        medication_name: logData.medication_name,
        time: logData.time,
        date: logData.date,
        taken,
        skipped
      };
      const updatedLog = await api.createOrUpdateMedicationLog(token, dbPayload);
      
      setMedicationLogs(prev => {
        // If it was transient, it won't be in prev by actual ID, but we filter out any existing matching composite
        const filtered = prev.filter(l => !(l.medication_id === updatedLog.medication_id && l.time === updatedLog.time && l.date === updatedLog.date));
        return [...filtered, updatedLog];
      });
      return true;
    } catch (err) {
      toast({ title: "Failed to update log", description: err.message, variant: "destructive" });
      return false;
    }
  };

  const markMedicationTaken = async (logData) => {
    const success = await syncLog(logData, true, false);
    if (success) toast({ title: "Medication taken" });
  };

  const markMedicationSkipped = async (logData) => {
    const success = await syncLog(logData, false, true);
    if (success) toast({ title: "Medication skipped", variant: "destructive" });
  };

  const deleteMedication = async (id) => {
    try {
      await api.deleteMedication(token, id);
      setMedications(prev => prev.filter(m => m.id !== id));
      // Logs will be cascade deleted on backend, filter from UI
      setMedicationLogs(prev => prev.filter(l => l.medication_id !== id));
      toast({ title: "Medication removed" });
    } catch (err) {
      toast({ title: "Failed to remove medication", description: err.message, variant: "destructive" });
    }
  };

  const toggleMedicationActive = async (id) => {
    try {
      const updated = await api.toggleMedicationStatus(token, id);
      setMedications(prev => prev.map(m => m.id === id ? updated : m));
    } catch (err) {
      toast({ title: "Failed to alter status", description: err.message, variant: "destructive" });
    }
  };

  return {
    medications,
    medicationLogs,
    isLoading,
    Toasts,
    getMedLogsForDate,
    addMedication,
    markMedicationTaken,
    markMedicationSkipped,
    deleteMedication,
    toggleMedicationActive,
  };
};