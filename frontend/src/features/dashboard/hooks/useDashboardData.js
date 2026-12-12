// features/dashboard/hooks/useDashboardData.js
import { useProfileData } from "./useProfileData";
import { useWearableData } from "./useWearableData";
import { useRecentLogs } from "./useRecentLogs";
import { useHealthRecords } from "./useHealthRecords";
import { useAIInsights } from "./useAIInsights";

export const useDashboardData = (token) => {
  const profileData = useProfileData(token);
  const wearableData = useWearableData(token);
  const recentLogs = useRecentLogs(token);
  const healthRecords = useHealthRecords(token);
  const aiInsights = useAIInsights(token);

  const isLoading =
    profileData.isLoading ||
    wearableData.isLoading ||
    recentLogs.isLoading ||
    healthRecords.isLoading ||
    aiInsights.isLoading;

  return {
    profile: profileData,
    wearable: wearableData,
    logs: recentLogs,
    records: healthRecords,
    ai: aiInsights,
    isLoading,
  };
};
