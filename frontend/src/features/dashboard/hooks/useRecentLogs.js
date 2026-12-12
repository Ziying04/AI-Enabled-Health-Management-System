// features/dashboard/hooks/useRecentLogs.js
import { useState, useEffect } from "react";
import { getTemplates, getLogs, getSymptoms } from "../../../api/habits";
import { getMedications, getMedicationLogs } from "../../../api/medications";

export const useRecentLogs = (token) => {
  const [habits, setHabits] = useState([]);
  const [medications, setMedications] = useState([]);
  const [symptoms, setSymptoms] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      if (!token) { setIsLoading(false); return; }
      try {
        setIsLoading(true);
        const today = new Date().toISOString().split("T")[0];

        // Fetch templates + logs for today's habits
        const [templates, meds, medLogs, symptomList] = await Promise.allSettled([
          getTemplates(token),
          getMedications(token),
          getMedicationLogs(token, today),
          getSymptoms(token),
        ]);

        // Process habit templates + today's progress
        if (templates.status === "fulfilled" && Array.isArray(templates.value)) {
          const tpls = templates.value;
          // For each template, try to get today's log
          const habitsWithLogs = await Promise.all(
            tpls.slice(0, 5).map(async (t) => {
              try {
                const logs = await getLogs(token, t.id);
                const todayLog = logs.find(l => l.date === today);
                return {
                  id: t.id,
                  name: t.name,
                  unit: t.unit,
                  target: t.target_value,
                  current: todayLog?.value ?? 0,
                  completed: todayLog ? todayLog.value >= t.target_value : false,
                };
              } catch {
                return {
                  id: t.id, name: t.name, unit: t.unit,
                  target: t.target_value, current: 0, completed: false,
                };
              }
            })
          );
          setHabits(habitsWithLogs);
        }

        // Process medications
        if (meds.status === "fulfilled" && Array.isArray(meds.value)) {
          const todayLogs = medLogs.status === "fulfilled" ? (medLogs.value || []) : [];
          const processed = meds.value.map(m => {
            const log = todayLogs.find(l => l.medication_id === m.id);
            return {
              id: m.id,
              name: m.name,
              dosage: m.dosage,
              status: log ? (log.taken ? "taken" : "missed") : "pending",
            };
          });
          setMedications(processed);
        }

        // Process symptoms
        if (symptomList.status === "fulfilled" && Array.isArray(symptomList.value)) {
          setSymptoms(
            symptomList.value.slice(0, 4).map(s => ({
              id: s.id,
              name: s.symptom_name || s.name,
              severity: s.severity || "mild",
              date: s.logged_at || s.date || today,
              notes: s.notes || "",
            }))
          );
        }
      } catch (err) {
        console.error("Failed to fetch recent logs:", err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchAll();
  }, [token]);

  return { habits, medications, symptoms, isLoading };
};