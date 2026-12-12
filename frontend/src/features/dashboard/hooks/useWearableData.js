// features/dashboard/hooks/useWearableData.js
import { useState, useEffect } from "react";
import { get_step, get_summary, check_fitbit_status, syncData } from "../../../api/wearable";

export const useWearableData = (token) => {
  const [wearableData, setWearableData] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [lastSynced, setLastSynced] = useState(null);

  useEffect(() => {
    const fetchWearableData = async () => {
      if (!token) {
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        
        // Check if Fitbit is connected
        const connected = await check_fitbit_status(token);
        setIsConnected(connected);

        if (connected) {
          // Auto-sync from Fitbit API silently
          try {
            await syncData(token);
          } catch (syncErr) {
            console.warn("Background auto-sync failed, using cached DB data", syncErr);
          }

          // Fetch both steps and full summary in parallel
          const [stepData, summaryData] = await Promise.allSettled([
            get_step(token),
            get_summary(token)
          ]);

          const steps = stepData.status === "fulfilled" ? stepData.value : null;
          const summaryResponse = summaryData.status === "fulfilled" ? summaryData.value : null;
          
          const summary = Array.isArray(summaryResponse) && summaryResponse.length > 0 ? summaryResponse[0] : (summaryResponse || {});
          const summariesArray = Array.isArray(summaryResponse) ? summaryResponse : [];

          // Merge step + summary into a unified vitals object
          setWearableData({
            steps: steps?.steps ?? summary?.steps ?? 0,
            heartRate: summary?.resting_heart_rate ?? summary?.heartRate ?? null,
            calories: summary?.calories ?? summary?.caloriesOut ?? 0,
            sleepHours: summary?.sleep_hours ?? summary?.sleepHours ?? null,
            activeMinutes: summary?.active_minutes ?? summary?.activeMinutes ?? 0,
            // 7-day trends (may not exist, that's fine)
            stepsTrend: summary?.steps_trend ?? summariesArray.map(s => s.steps).reverse(),
            heartTrend: summary?.heart_trend ?? summariesArray.map(s => s.resting_heart_rate).reverse(),
            caloriesTrend: summary?.calories_trend ?? summariesArray.map(s => s.calories).reverse(),
            sleepTrend: summary?.sleep_trend ?? summariesArray.map(s => s.sleep_hours).reverse(),
          });
          setLastSynced(new Date().toISOString());
        }
      } catch (err) {
        console.error("Failed to fetch wearable data:", err);
        setIsConnected(false);
        setWearableData(null);
      } finally {
        setIsLoading(false);
      }
    };

    fetchWearableData();
  }, [token]);

  const refreshData = async () => {
    if (!token || !isConnected) return;

    try {
      const [stepData, summaryData] = await Promise.allSettled([
        get_step(token),
        get_summary(token)
      ]);
      const steps = stepData.status === "fulfilled" ? stepData.value : null;
      const summaryResponse = summaryData.status === "fulfilled" ? summaryData.value : null;
      
      const summary = Array.isArray(summaryResponse) && summaryResponse.length > 0 ? summaryResponse[0] : (summaryResponse || {});
      const summariesArray = Array.isArray(summaryResponse) ? summaryResponse : [];

      setWearableData({
        steps: steps?.steps ?? summary?.steps ?? 0,
        heartRate: summary?.resting_heart_rate ?? summary?.heartRate ?? null,
        calories: summary?.calories ?? summary?.caloriesOut ?? 0,
        sleepHours: summary?.sleep_hours ?? summary?.sleepHours ?? null,
        activeMinutes: summary?.active_minutes ?? summary?.activeMinutes ?? 0,
        stepsTrend: summary?.steps_trend ?? summariesArray.map(s => s.steps).reverse(),
        heartTrend: summary?.heart_trend ?? summariesArray.map(s => s.resting_heart_rate).reverse(),
        caloriesTrend: summary?.calories_trend ?? summariesArray.map(s => s.calories).reverse(),
        sleepTrend: summary?.sleep_trend ?? summariesArray.map(s => s.sleep_hours).reverse(),
      });
      setLastSynced(new Date().toISOString());
    } catch (err) {
      console.error("Failed to refresh wearable data:", err);
    }
  };

  return {
    wearableData,
    isConnected,
    isLoading,
    lastSynced,
    refreshData
  };
};