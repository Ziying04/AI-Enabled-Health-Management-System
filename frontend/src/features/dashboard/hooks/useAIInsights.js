// features/dashboard/hooks/useAIInsights.js
import { useState, useEffect } from "react";
import { syncContext } from "../../../api/aichat";
import { getProfile } from "../../../api/profile";

export const useAIInsights = (token) => {
  const [insightText, setInsightText] = useState("");
  const [clinicalSummary, setClinicalSummary] = useState("");
  const [syncStatus, setSyncStatus] = useState("idle"); // idle | syncing | ready | error
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchInsights = async () => {
      if (!token) { setIsLoading(false); return; }
      try {
        setIsLoading(true);
        setSyncStatus("syncing");

        // Trigger sync (fire-and-forget style — returns quickly)
        await syncContext(token).catch(() => {});

        // Fetch profile to get AI summaries
        const profile = await getProfile(token);
        const tracker = profile?.tracker_summary || "";
        const clinical = profile?.clinical_summary || "";

        setInsightText(tracker);
        setClinicalSummary(clinical);
        setSyncStatus(tracker ? "ready" : "idle");
      } catch (err) {
        console.error("Failed to fetch AI insights:", err);
        setSyncStatus("error");
      } finally {
        setIsLoading(false);
      }
    };
    fetchInsights();
  }, [token]);

  return { insightText, clinicalSummary, syncStatus, isLoading };
};
