// features/dashboard/hooks/useHealthRecords.js
import { useState, useEffect } from "react";
import { getRecords } from "../../../api/records";

export const useHealthRecords = (token) => {
  const [recentRecords, setRecentRecords] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchRecords = async () => {
      if (!token) { setIsLoading(false); return; }
      try {
        setIsLoading(true);
        const records = await getRecords(token);
        // Sort by date descending, take top 3
        const sorted = (records || [])
          .sort((a, b) => new Date(b.date || b.created_at) - new Date(a.date || a.created_at))
          .slice(0, 3)
          .map(r => ({
            id: r.id,
            title: r.title,
            type: r.record_type,
            date: r.date,
            summary: r.summary || r.ai_summary || "",
            status: r.status || "completed",
          }));
        setRecentRecords(sorted);
      } catch (err) {
        console.error("Failed to fetch health records:", err);
        setRecentRecords([]);
      } finally {
        setIsLoading(false);
      }
    };
    fetchRecords();
  }, [token]);

  return { recentRecords, isLoading };
};