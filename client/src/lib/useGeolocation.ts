import { useEffect, useState } from "react";

// Fallback: central India, used if the user denies/lacks geolocation
const FALLBACK = { lat: 17.385, lng: 78.4867 };

export function useGeolocation() {
  const [position, setPosition] = useState<{ lat: number; lng: number }>(FALLBACK);
  const [loading, setLoading] = useState(true);
  const [permissionDenied, setPermissionDenied] = useState(false);

  useEffect(() => {
    if (!navigator.geolocation) {
      setLoading(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLoading(false);
      },
      () => {
        setPermissionDenied(true);
        setLoading(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }, []);

  return { position, loading, permissionDenied };
}
