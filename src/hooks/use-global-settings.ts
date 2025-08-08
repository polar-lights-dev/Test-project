import { useState, useEffect } from "react";
import { GlobalSettings, defaultGlobalSettings, subscribeToGlobalSettings } from "@/lib/utils";

export const useGlobalSettings = () => {
  const [settings, setSettings] = useState<GlobalSettings>(defaultGlobalSettings);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Subscribe to real-time updates from Firebase
    const unsubscribe = subscribeToGlobalSettings((newSettings) => {
      setSettings(newSettings);
      setLoading(false);
    });

    // Cleanup subscription on unmount
    return () => unsubscribe();
  }, []);

  return { settings, loading };
}; 