import { useCallback, useEffect, useState } from "react";

export type LocationStatus = "detecting" | "ready" | "unavailable";

interface GeolocationState {
  status: LocationStatus;
  city: string | null;
  region: string | null;
  locationLabel: string | null;
  errorMessage: string | null;
  lastUpdated: string | null;
}

export function useGeolocation() {
  const [geo, setGeo] = useState<GeolocationState>({
    status: "detecting",
    city: null,
    region: null,
    locationLabel: null,
    errorMessage: null,
    lastUpdated: null,
  });

  const refreshLocation = useCallback(() => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setGeo({
        status: "unavailable",
        city: null,
        region: null,
        locationLabel: null,
        errorMessage: "Geolocation is not supported by this browser.",
        lastUpdated: null,
      });
      return;
    }

    setGeo((prev) => ({
      ...prev,
      status: "detecting",
      errorMessage: null,
    }));

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          const res = await fetch("/api/kairo/reverse-geocode", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ latitude, longitude }),
          });
          const data = (await res.json()) as {
            city?: string | null;
            region?: string | null;
            locationLabel?: string | null;
            error?: string;
          };

          if (!res.ok || !data.locationLabel) {
            setGeo({
              status: "unavailable",
              city: null,
              region: null,
              locationLabel: null,
              errorMessage: data.error || "Unable to determine your city and state.",
              lastUpdated: null,
            });
            return;
          }

          setGeo({
            status: "ready",
            city: data.city ?? null,
            region: data.region ?? null,
            locationLabel: data.locationLabel,
            errorMessage: null,
            lastUpdated: new Date().toISOString(),
          });
        } catch {
          setGeo({
            status: "unavailable",
            city: null,
            region: null,
            locationLabel: null,
            errorMessage: "Unable to resolve coordinates to a city and state.",
            lastUpdated: null,
          });
        }
      },
      (err) => {
        let msg = "Location permission was denied or unavailable.";
        if (err.code === err.PERMISSION_DENIED) {
          msg = "Location permission denied. Allow location access and retry.";
        } else if (err.code === err.TIMEOUT) {
          msg = "Location request timed out. Please retry.";
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          msg = "Current position is unavailable right now.";
        }
        setGeo({
          status: "unavailable",
          city: null,
          region: null,
          locationLabel: null,
          errorMessage: msg,
          lastUpdated: null,
        });
      },
      {
        enableHighAccuracy: false,
        timeout: 12000,
        maximumAge: 60000,
      }
    );
  }, []);

  useEffect(() => {
    refreshLocation();
  }, [refreshLocation]);

  return {
    ...geo,
    refreshLocation,
  };
}
