// features/habit-tracker/hooks/useHabits.js
import { useState, useEffect, useRef } from "react";
import { useToast } from "../../../components/use-toast";
import { format } from "date-fns";
import {
  getTemplates,
  createTemplate as apiCreateTemplate,
  updateTemplate as apiUpdateTemplate,
  deleteTemplate as apiDeleteTemplate,
  getLogs,
  logHabit as apiLogHabit,
  resetTodayLog as apiResetTodayLog,
} from "../../../api/habits"; 

import {
  triggerBackgroundSuggestions,
  getCachedSuggestions,
  getSmartSuggestions as apiGetSmartSuggestions,
} from "../../../api/aichat";

export const useHabits = (token) => {
  const { toast, Toasts } = useToast();
  const today = format(new Date(), 'yyyy-MM-dd');

  const [templates, setTemplates] = useState([]);
  const [habitLogs, setHabitLogs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // --- Smart Suggestions State ---
  const [backgroundSuggestions, setBackgroundSuggestions] = useState([]);
  const [isSuggestionsGenerating, setIsSuggestionsGenerating] = useState(false);
  const [isSuggestionsReady, setIsSuggestionsReady] = useState(false);
  // Session-level memory: names of every suggestion the user has seen this session
  const [seenSuggestionNames, setSeenSuggestionNames] = useState(new Set());
  // Track which suggestion indices have been dismissed
  const [dismissedIndices, setDismissedIndices] = useState(new Set());
  const pollIntervalRef = useRef(null);
  const mountedRef = useRef(true);

  // Keep track of mounted status to prevent async race conditions
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    };
  }, []);

  // --- 1. Fetch initial data + trigger background suggestions ---
  useEffect(() => {
    const fetchData = async () => {
      if (!token) return; 
      
      try {
        setIsLoading(true);
        
        const fetchedTemplates = await getTemplates(token);
        setTemplates(fetchedTemplates); 

        if (fetchedTemplates && fetchedTemplates.length > 0) {
          const logPromises = fetchedTemplates.map((template) => 
            getLogs(token, template.id)
          );
          const logsArrays = await Promise.all(logPromises);
          const allLogs = logsArrays.flat();
          setHabitLogs(allLogs);
        } else {
          setHabitLogs([]); 
        }
        
      } catch (error) {
        toast({
          title: "Error loading habits",
          description: error.message || "Could not connect to server.",
          variant: "destructive"
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  // --- 2. Background Suggestions: fire on mount, poll until ready ---
  useEffect(() => {
    if (!token) return;
    _kickOffBackgroundSuggestions([]);
  }, [token]);

  const _kickOffBackgroundSuggestions = async (excludeNames) => {
    try {
      setIsSuggestionsReady(false);
      setIsSuggestionsGenerating(true);
      setDismissedIndices(new Set());
      const res = await triggerBackgroundSuggestions(token, excludeNames);
      
      if (!mountedRef.current) return;

      // If backend says we already have fresh cached suggestions (e.g. tab switch), 
      // fetch them immediately instead of waiting for the 3s polling interval.
      if (res.status === "already_cached") {
        await _checkCacheOnce();
      } else {
        _startPolling();
      }
    } catch (err) {
      if (!mountedRef.current) return;
      console.error("[SmartSuggestions] Failed to trigger background generation:", err);
      setIsSuggestionsGenerating(false);
    }
  };

  const _checkCacheOnce = async () => {
    try {
      const result = await getCachedSuggestions(token);
      if (result.status === "ready") {
        if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
        
        const newSuggestions = result.suggestions || [];
        setBackgroundSuggestions(newSuggestions);
        
        setSeenSuggestionNames(prev => {
          const updated = new Set(prev);
          newSuggestions.forEach(s => updated.add(s.name));
          return updated;
        });
        
        setIsSuggestionsGenerating(false);
        setIsSuggestionsReady(true);
        return true; // indicates success
      }
    } catch (err) {
      console.error("[SmartSuggestions] Cache check error:", err);
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
      setIsSuggestionsGenerating(false);
      return true; // abort polling on error
    }
    return false; // still pending
  };

  const _startPolling = () => {
    if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    
    pollIntervalRef.current = setInterval(async () => {
      if (!mountedRef.current) {
        if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
        return;
      }
      await _checkCacheOnce();
    }, 3000);
  };




  // --- 2. Helper functions (Local State Calculations) ---
  // Helper to get the start of the current period based on frequency
  const getPeriodStartDate = (frequency, createdAt) => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    // ✅ fallback to today if createdAt is missing or invalid
    const created = createdAt ? new Date(createdAt) : now;
    if (isNaN(created.getTime())) return format(now, 'yyyy-MM-dd');
    created.setHours(0, 0, 0, 0);

    const daysSinceCreation = Math.floor((now - created) / (1000 * 60 * 60 * 24));

    if (frequency === 'daily') {
      return format(now, 'yyyy-MM-dd');
    }

    if (frequency === 'weekly') {
      const cyclesElapsed = Math.floor(daysSinceCreation / 7);
      const periodStart = new Date(created);
      periodStart.setDate(created.getDate() + cyclesElapsed * 7);
      return format(periodStart, 'yyyy-MM-dd');
    }

    if (frequency === 'monthly') {
      const cyclesElapsed = Math.floor(daysSinceCreation / 30);
      const periodStart = new Date(created);
      periodStart.setDate(created.getDate() + cyclesElapsed * 30);
      return format(periodStart, 'yyyy-MM-dd');
    }
  };

  // Get the log entry relevant to the current period for this template
  const getCurrentPeriodLog = (templateId, frequency, createdAt) => {
    const periodStart = getPeriodStartDate(frequency, createdAt);
    const periodLogs = habitLogs.filter(log =>
      log.habit_id === templateId && log.date >= periodStart
    );
    if (periodLogs.length === 0) return null;
    const totalValue = periodLogs.reduce((sum, log) => sum + log.value, 0);
    return { ...periodLogs[0], value: totalValue };
  };


  const getTodayLog = (templateId, frequency = 'daily', createdAt) => {
    return getCurrentPeriodLog(templateId, frequency, createdAt);
  };


  const getProgress = (template) => {
    const currentLog = getCurrentPeriodLog(template.id, template.frequency, template.created_at);
    if (!currentLog) return 0;
    return Math.min((currentLog.value / template.target_value) * 100, 100);
  };


  const getStreak = (templateId) => {
    const logs = habitLogs
      .filter(log => log.habit_id === templateId)
      .map(log => log.date)
      .sort()
      .reverse();

    let streak = 0;
    let current = new Date();
    for (const dateStr of logs) {
      const expected = format(current, 'yyyy-MM-dd');
      if (dateStr === expected) {
        streak++;
        current.setDate(current.getDate() - 1);
      } else break;
    }
    return streak;
  };

  

  const getLogsForDate = (date) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    return habitLogs.filter(log => log.date === dateStr);
  };

  // --- 3. Async CRUD operations (Talking to the DB) ---
  const createTemplate = async (newTemplate) => {
    if (!newTemplate.name || !newTemplate.target_value || !newTemplate.unit) {
      toast({ 
        title: "Missing information", 
        description: "Please fill in name, target value, and unit.", 
        variant: "destructive" 
      });
      return false;
    }

    try {
      // Notice how token is the first parameter now, matching your api file!
      const createdTemplate = await apiCreateTemplate(token, newTemplate);
      
      setTemplates(prev => [...prev, createdTemplate]);
      toast({ title: "Habit created", description: `"${createdTemplate.name}" added.` });
      return true;
    } catch (error) {
      toast({ title: "Failed to create habit", description: error.message, variant: "destructive" });
      return false;
    }
  };

  const updateTemplate = async (editingTemplate, frequencyChanged = false) => {
    if (!editingTemplate) return false;
    try {
      const updated = await apiUpdateTemplate(token, editingTemplate.id, editingTemplate);
      setTemplates(prev => prev.map(t => t.id === updated.id ? updated : t));

      if (frequencyChanged) {
        toast({ title: "Template updated", description: "Frequency changed." });
      } else {
        toast({ title: "Template updated" });
      }
      return true;
    } catch (error) {
      toast({ title: "Update failed", description: error.message, variant: "destructive" });
      return false;
    }
  };

  const deleteTemplate = async (id) => {
    try {
      await apiDeleteTemplate(token, id);
      setTemplates(prev => prev.filter(t => t.id !== id));
      setHabitLogs(prev => prev.filter(l => l.habit_id !== id)); 
      toast({ title: "Template deleted" });
    } catch (error) {
      toast({ title: "Deletion failed", description: error.message, variant: "destructive" });
    }
  };

  const logHabit = async (loggingHabit, logValue, logNotes) => {
    if (!loggingHabit || logValue <= 0) return false;
    try {
      const logDate = loggingHabit.frequency === 'daily'
        ? today
        : getPeriodStartDate(loggingHabit.frequency, loggingHabit.created_at); // ✅
      
      const logData = { date: logDate, value: logValue, notes: logNotes };
      const updatedLog = await apiLogHabit(token, loggingHabit.id, logData);

      setHabitLogs(prev => {
        const existingIndex = prev.findIndex(l => l.id === updatedLog.id);
        if (existingIndex >= 0) {
          const newLogs = [...prev];
          newLogs[existingIndex] = updatedLog;
          return newLogs;
        }
        return [...prev, updatedLog];
      });

      toast({ title: "Logged successfully" });
      return true;
    } catch (error) {
      toast({ title: "Failed to log", description: error.message, variant: "destructive" });
      return false;
    }
  };

  const quickLog = (template, value) => logHabit(template, value, "");

  const resetTodayLog = async (templateId, frequency = 'daily', createdAt) => {
    try {
      const periodStart = getPeriodStartDate(frequency, createdAt); // ✅
      await apiResetTodayLog(token, templateId, periodStart);
      setHabitLogs(prev => prev.filter(log =>
        !(log.habit_id === templateId && log.date >= periodStart)
      ));
      toast({ title: "Log reset" });
    } catch (error) {
      toast({ title: "Reset failed", description: error.message, variant: "destructive" });
    }
  };

  const fetchSmartSuggestions = async () => {
    // Legacy: not used in new flow, kept for compatibility
    return backgroundSuggestions;
  };

  /** Reload: fire on-demand LLM call with seen names excluded */
  const reloadSuggestions = async () => {
    const excludeList = Array.from(seenSuggestionNames);
    setIsSuggestionsReady(false);
    setIsSuggestionsGenerating(true);
    setDismissedIndices(new Set());
    try {
      const newSuggestions = await apiGetSmartSuggestions(token, excludeList);
      // Track these new suggestion names too
      setSeenSuggestionNames(prev => {
        const updated = new Set(prev);
        newSuggestions.forEach(s => updated.add(s.name));
        return updated;
      });
      setBackgroundSuggestions(newSuggestions);
      setIsSuggestionsReady(true);
    } catch (err) {
      toast({
        title: "Reload failed",
        description: err.message || "Could not refresh suggestions.",
        variant: "destructive"
      });
    } finally {
      setIsSuggestionsGenerating(false);
    }
  };

  const dismissSuggestion = (index) => {
    setDismissedIndices(prev => new Set([...prev, index]));
  };


  const addSuggestedHabit = async (suggestion) => {
    const newTemplate = {
      name: suggestion.name,
      description: suggestion.description || `AI-suggested habit based on your health profile`,
      frequency: suggestion.frequency || "daily",
      target_value: suggestion.target_value,
      unit: suggestion.unit,
      icon: suggestion.icon || "💡",
      color: suggestion.color || "bg-blue-500",
    };
    return await createTemplate(newTemplate);
  };

  return {
    templates,
    habitLogs,
    isLoading,
    Toasts,
    backgroundSuggestions,
    isSuggestionsGenerating,
    isSuggestionsReady,
    dismissedIndices,
    getTodayLog,
    getStreak,
    getProgress,
    getLogsForDate,
    getPeriodStartDate,
    createTemplate,
    updateTemplate,
    deleteTemplate,
    logHabit,
    quickLog,
    resetTodayLog,
    fetchSmartSuggestions,
    reloadSuggestions,
    dismissSuggestion,
    addSuggestedHabit,
  };
};