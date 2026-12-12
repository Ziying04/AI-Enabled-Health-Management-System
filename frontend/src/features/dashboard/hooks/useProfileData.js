// features/dashboard/hooks/useProfileData.js
import { useState, useEffect } from "react";
import { getProfile } from "../../../api/profile";

export const useProfileData = (token) => {
  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchProfile = async () => {
      if (!token) { setIsLoading(false); return; }
      try {
        setIsLoading(true);
        const data = await getProfile(token);
        setProfile(data);
      } catch (err) {
        console.error("Failed to fetch profile:", err);
        setProfile(null);
      } finally {
        setIsLoading(false);
      }
    };
    fetchProfile();
  }, [token]);

  // Derive computed fields
  const bmi = profile?.weight && profile?.height
    ? (profile.weight / ((profile.height / 100) ** 2)).toFixed(1)
    : null;

  const age = profile?.date_of_birth
    ? Math.floor((Date.now() - new Date(profile.date_of_birth).getTime()) / 31557600000)
    : null;

  return { profile, isLoading, bmi, age };
};
