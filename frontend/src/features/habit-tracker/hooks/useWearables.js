// features/habit-tracker/hooks/useWearables.js
import { useState, useEffect } from "react";
import { useToast } from "../../../components/use-toast";
import { format } from "date-fns";
import { connectFitbit, syncData, get_step, check_fitbit_status, disconnect_fitbit, get_summary, get_devices } from "../../../api/wearable";

export const useWearables = (token) => {
  const { toast } = useToast();

  const [fitbitConnected, setFitbitConnected] = useState(false);
  const [fitbitData, setFitbitData] = useState(null);
  const [fitbitSummaries, setFitbitSummaries] = useState([]); // Array of all historical summaries
  const [fitbitDevices, setFitbitDevices] = useState([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isCheckingStatus, setIsCheckingStatus] = useState(true);

  // Check Fitbit connection status on mount
  useEffect(() => {
    const checkStatus = async () => {
      if (!token) {
        setIsCheckingStatus(false);
        setFitbitConnected(false);
        return;
      }
      
      try {
        setIsCheckingStatus(true);
        const status = await check_fitbit_status(token);
        console.log("Fitbit connected:", status);
        setFitbitConnected(status);
        if (status) {
          try {
            const [summaries, devices] = await Promise.all([
              get_summary(token).catch(e => { console.error("Summary error", e); return null; }),
              get_devices(token).catch(e => { console.error("Devices error", e); return []; })
            ]);
            
            if (summaries && summaries.length > 0) {
              setFitbitSummaries(summaries); // Save the entire array for historical charts
              const data = summaries[0];
              setFitbitData({
                steps: data.steps,
                heartRate: data.resting_heart_rate,
                calories: data.calories,
                activeMinutes: data.active_minutes,
                sleepHours: data.sleep_hours,
                distance: data.distance_km
              });
            }
            
            if (devices && Array.isArray(devices)) {
              setFitbitDevices(devices);
            }
          } catch (e) {
            console.error("Failed to load initial fitbit data", e);
          }
        }
      } catch (err) {
        console.error("Failed to check Fitbit status:", err);
        setFitbitConnected(false);
      } finally {
        setIsCheckingStatus(false);
      }
    };
    
    checkStatus();
  }, [token]);


  const connectToFitbit = async () => {
    if (!token) {
      toast({ 
        title: "Authentication required", 
        description: "Please log in to connect Fitbit.", 
        variant: "destructive" 
      });
      return;
    }

    try {
      await connectFitbit(token);
    } catch (err) {
      console.error("Failed to connect Fitbit:", err);
      toast({ 
        title: "Connection failed", 
        description: "Failed to connect to Fitbit. Please try again.", 
        variant: "destructive" 
      });
    }
  };

  const syncFitbitData = async () => {
    if (!token) return;

    if (!fitbitConnected) {
      toast({ 
        title: "Fitbit not connected", 
        description: "Please connect your Fitbit device first.", 
        variant: "destructive" 
      });
      return;
    }

    try {
      setIsSyncing(true);

      const data = await syncData(token);
      if (data) {
        setFitbitData({
          steps: data.steps,
          heartRate: data.resting_heart_rate,
          calories: data.calories,
          activeMinutes: data.active_minutes,
          sleepHours: data.sleep_hours,
          distance: data.distance_km
        });

        // Also fetch fresh historical summaries to update the analytics chart
        try {
           const summaries = await get_summary(token);
           if (summaries && summaries.length > 0) {
               setFitbitSummaries(summaries);
           }
        } catch (err) {
           console.error("Failed to fetch fresh summaries after sync", err);
        }
      }
      
      toast({ 
        title: "Sync successful", 
        description: "Your Fitbit data has been synced successfully." 
      });

    } catch (err) {
      console.error("Failed to sync Fitbit:", err);
      toast({ 
        title: "Sync failed", 
        description: "Failed to sync Fitbit data. Please try again.", 
        variant: "destructive" 
      });
    } finally {
      setIsSyncing(false);
    }
  };

  const disconnectFitbit = async () => {
    if (!token) return;

    try {
      await disconnect_fitbit(token);
      
      setFitbitConnected(false);
      setFitbitData(null);
      
      toast({ 
        title: "Disconnected", 
        description: "Fitbit has been disconnected successfully." 
      });
    } catch (err) {
      console.error("Disconnect error:", err);
      toast({ 
        title: "Disconnect Failed", 
        description: "Could not disconnect Fitbit. Please try again.",
        variant: "destructive"
      });
    }
  };

  return {
    fitbitConnected,
    fitbitData,
    fitbitSummaries,
    fitbitDevices,
    isSyncing,
    isCheckingStatus,
    connectToFitbit,
    syncFitbitData,
    disconnectFitbit,
  };
};