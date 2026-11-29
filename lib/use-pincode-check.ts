"use client";

import { useCallback, useEffect, useState } from "react";

export interface ServiceZoneSummary {
  zoneName: string;
  city: string;
  pincodes: string[];
}

export interface DetectedLocationResult {
  pincode: string;
  area: string;
  street: string;
  locality: string;
  city: string;
  state: string;
  lat: number | null;
  lon: number | null;
}

export type PincodeCheckStatus =
  | { state: "idle"; message: string; deliveryFee: number }
  | { state: "checking"; message: string; deliveryFee: number }
  | {
      state: "available";
      pincode: string;
      zoneName: string;
      city: string;
      expressSla: string;
      deliveryFee: number;
      isSameDayAvailable: boolean;
      message: string;
    }
  | {
      state: "unavailable";
      pincode: string;
      message: string;
      deliveryFee: number;
      activeZones: ServiceZoneSummary[];
    };

export function usePincodeCheck(initialPincode = "") {
  const [pincode, setPincodeState] = useState(
    initialPincode.replace(/\D/g, "").slice(0, 6)
  );
  const [status, setStatus] = useState<PincodeCheckStatus>({
    state: "idle",
    message: "ENTER & VERIFY YOUR 6-DIGIT DELIVERY PINCODE FIRST",
    deliveryFee: 0,
  });
  const [detectingLocation, setDetectingLocation] = useState(false);
  const [locationError, setLocationError] = useState("");
  const [detectedArea, setDetectedArea] = useState("");
  const [detectedDetails, setDetectedDetails] =
    useState<DetectedLocationResult | null>(null);

  const runCheck = useCallback(async (pin: string) => {
    const cleaned = pin.replace(/\D/g, "").slice(0, 6);
    if (cleaned.length !== 6) {
      setStatus({
        state: "idle",
        message:
          cleaned.length === 0
            ? "ENTER & VERIFY YOUR 6-DIGIT DELIVERY PINCODE FIRST"
            : `ENTER ${6 - cleaned.length} MORE DIGIT${6 - cleaned.length === 1 ? "" : "S"} TO VERIFY SERVICE`,
        deliveryFee: 0,
      });
      return false;
    }

    setStatus({
      state: "checking",
      message: `CHECKING SERVICEABILITY FOR ${cleaned}...`,
      deliveryFee: 0,
    });

    try {
      const res = await fetch(
        `/api/service-areas/check?pincode=${encodeURIComponent(cleaned)}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (res.ok && data.available) {
        const fee = Number(data.deliveryFee || 0);
        setStatus({
          state: "available",
          pincode: cleaned,
          zoneName: data.zoneName,
          city: data.city,
          expressSla: data.expressSla,
          deliveryFee: fee,
          isSameDayAvailable: Boolean(data.isSameDayAvailable),
          message: `${data.zoneName} (${data.city}) · ${data.expressSla}${
            fee > 0 ? ` · +₹${fee} ZONE FEE` : ""
          }`,
        });
        return true;
      }

      setStatus({
        state: "unavailable",
        pincode: cleaned,
        message:
          data.message ||
          `Service is not currently available in pincode ${cleaned}.`,
        deliveryFee: 0,
        activeZones: Array.isArray(data.activeZones) ? data.activeZones : [],
      });
      return false;
    } catch {
      setStatus({
        state: "unavailable",
        pincode: cleaned,
        message: "Unable to verify pincode right now. Please try again.",
        deliveryFee: 0,
        activeZones: [],
      });
      return false;
    }
  }, []);

  const setPincode = useCallback((raw: string) => {
    const cleaned = raw.replace(/\D/g, "").slice(0, 6);
    setLocationError("");
    setPincodeState(cleaned);
    if (cleaned.length < 6) {
      setStatus({
        state: "idle",
        message:
          cleaned.length === 0
            ? "ENTER & VERIFY YOUR 6-DIGIT DELIVERY PINCODE FIRST"
            : `ENTER ${6 - cleaned.length} MORE DIGIT${6 - cleaned.length === 1 ? "" : "S"} TO VERIFY SERVICE`,
        deliveryFee: 0,
      });
    }
  }, []);

  const detectLocation =
    useCallback(async (): Promise<DetectedLocationResult | null> => {
      if (typeof window === "undefined" || !("geolocation" in navigator)) {
        setLocationError("Auto location detect is not supported in this browser.");
        return null;
      }
      if (!window.isSecureContext) {
        setLocationError(
          "Auto location requires HTTPS or localhost. Enter pincode manually."
        );
        return null;
      }

      setDetectingLocation(true);
      setLocationError("");

      try {
        const position = await new Promise<GeolocationPosition>(
          (resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, {
              enableHighAccuracy: true,
              timeout: 10000,
              maximumAge: 60000,
            });
          }
        );

        const res = await fetch(
          `/api/location/reverse?lat=${encodeURIComponent(
            position.coords.latitude
          )}&lon=${encodeURIComponent(position.coords.longitude)}`,
          { cache: "no-store" }
        );
        const data = await res.json();

        if (!res.ok || !data.pincode) {
          setLocationError(
            data.error ||
              "Could not detect a 6-digit pincode at your location."
          );
          return null;
        }

        const detectedPin = String(data.pincode).replace(/\D/g, "").slice(0, 6);
        const result: DetectedLocationResult = {
          pincode: detectedPin,
          area: typeof data.area === "string" ? data.area : "",
          street: typeof data.street === "string" ? data.street : "",
          locality: typeof data.locality === "string" ? data.locality : "",
          city: typeof data.city === "string" ? data.city : "",
          state: typeof data.state === "string" ? data.state : "",
          lat: typeof data.lat === "number" ? data.lat : null,
          lon: typeof data.lon === "number" ? data.lon : null,
        };

        setDetectedArea(result.area);
        setDetectedDetails(result);
        setPincodeState(detectedPin);
        await runCheck(detectedPin);

        return result;
      } catch (err) {
        const geoErr = err as GeolocationPositionError | undefined;
        if (geoErr && typeof geoErr.code === "number") {
          if (geoErr.code === 1) {
            setLocationError(
              "Location permission denied. Allow location access or enter pincode manually."
            );
          } else if (geoErr.code === 2) {
            setLocationError(
              "GPS location unavailable. Please enter your pincode manually."
            );
          } else {
            setLocationError(
              "Location detection timed out. Please retry or enter pincode manually."
            );
          }
        } else {
          setLocationError(
            "Unable to detect location right now. Please enter pincode manually."
          );
        }
        return null;
      } finally {
        setDetectingLocation(false);
      }
    }, [runCheck]);

  // Verify automatically whenever a 6-digit pincode is present
  useEffect(() => {
    if (pincode.length !== 6) return;
    let active = true;
    fetch(`/api/service-areas/check?pincode=${encodeURIComponent(pincode)}`, {
      cache: "no-store",
    })
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!active) return;
        if (ok && data.available) {
          const fee = Number(data.deliveryFee || 0);
          setStatus({
            state: "available",
            pincode,
            zoneName: data.zoneName,
            city: data.city,
            expressSla: data.expressSla,
            deliveryFee: fee,
            isSameDayAvailable: Boolean(data.isSameDayAvailable),
            message: `${data.zoneName} (${data.city}) · ${data.expressSla}${
              fee > 0 ? ` · +₹${fee} ZONE FEE` : ""
            }`,
          });
        } else {
          setStatus({
            state: "unavailable",
            pincode,
            message:
              data.message ||
              `Service is not currently available in pincode ${pincode}.`,
            deliveryFee: 0,
            activeZones: Array.isArray(data.activeZones)
              ? data.activeZones
              : [],
          });
        }
      })
      .catch(() => {
        if (!active) return;
        setStatus({
          state: "unavailable",
          pincode,
          message: "Unable to verify pincode right now. Please try again.",
          deliveryFee: 0,
          activeZones: [],
        });
      });
    return () => {
      active = false;
    };
  }, [pincode]);

  // Silently auto-detect on mount only when browser geolocation permission was already granted
  useEffect(() => {
    if (
      initialPincode ||
      typeof window === "undefined" ||
      !("geolocation" in navigator) ||
      !("permissions" in navigator)
    ) {
      return;
    }
    let cancelled = false;
    navigator.permissions
      .query({ name: "geolocation" })
      .then((perm) => {
        if (cancelled || perm.state !== "granted") return;
        void detectLocation();
      })
      .catch(() => {
        // Browsers without geolocation permission query stay manual
      });
    return () => {
      cancelled = true;
    };
  }, [detectLocation, initialPincode]);

  return {
    pincode,
    setPincode,
    verifyPincode: () => runCheck(pincode),
    detectLocation,
    detectingLocation,
    locationError,
    detectedArea,
    detectedDetails,
    status,
  };
}
