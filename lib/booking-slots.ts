export const EMERGENCY_BOOKING_FEE = 499;

export const EMERGENCY_TIME_PRESETS = [
  "ASAP (Within 90 Mins)",
  "Within 2 Hours",
  "In 3 Hours",
  "Late Night (10 PM – 11:30 PM)",
] as const;

const IST_TIMEZONE = "Asia/Kolkata";

export function getIstDateString(offsetDays = 0, now = new Date()): string {
  const target = new Date(now.getTime() + offsetDays * 86_400_000);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: IST_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(target);
}

export function getDefaultScheduledDate(now = new Date()): string {
  // Base booking starts from tomorrow by default
  return getIstDateString(1, now);
}

export function getIstMinutesNow(now = new Date()): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: IST_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(now);

  const rawHour = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
  const rawMinute = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  const hour = rawHour === 24 ? 0 : rawHour;
  return hour * 60 + rawMinute;
}

export function parseSlotStartMinutes(slotLabel: string): number {
  const match = slotLabel
    .trim()
    .match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)/i);
  if (!match) return -1;

  let hour = Number(match[1]);
  const minute = Number(match[2] ?? "0");
  const meridiem = match[3].toUpperCase();

  if (meridiem === "PM" && hour !== 12) {
    hour += 12;
  } else if (meridiem === "AM" && hour === 12) {
    hour = 0;
  }

  return hour * 60 + minute;
}

export function getAvailableSlotsForDate(
  slots: readonly string[],
  dateStr: string,
  now = new Date()
): string[] {
  const today = getIstDateString(0, now);
  if (!dateStr || dateStr < today) return [];
  if (dateStr > today) return [...slots];

  const currentMinutes = getIstMinutesNow(now);
  return slots.filter((slot) => {
    const startMin = parseSlotStartMinutes(slot);
    return startMin > currentMinutes;
  });
}

export function getMinBookingDate(
  slots: readonly string[],
  isEmergency: boolean,
  now = new Date()
): string {
  const today = getIstDateString(0, now);
  if (isEmergency) return today;
  const remainingToday = getAvailableSlotsForDate(slots, today, now);
  return remainingToday.length > 0 ? today : getIstDateString(1, now);
}

export function isTimeStringUpcomingForDate(
  timeHHMM: string,
  dateStr: string,
  now = new Date()
): boolean {
  const today = getIstDateString(0, now);
  if (!dateStr || dateStr < today) return false;
  if (dateStr > today) return true;

  const match = timeHHMM.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return false;
  const minutes = Number(match[1]) * 60 + Number(match[2]);
  return minutes > getIstMinutesNow(now);
}

export function validateBookingSchedule(params: {
  slots: readonly string[];
  eventDate: string;
  selectedSlot: string;
  isEmergency: boolean;
  customEmergencyTime?: string;
  now?: Date;
}):
  | { ok: true; effectiveSlot: string; emergencyFee: number }
  | { ok: false; error: string } {
  const now = params.now ?? new Date();
  const today = getIstDateString(0, now);
  const eventDate = params.eventDate.trim();

  if (!/^\d{4}-\d{2}-\d{2}$/.test(eventDate)) {
    return { ok: false, error: "Please select a valid event date." };
  }

  if (eventDate < today) {
    return {
      ok: false,
      error: "Past dates cannot be booked. Select today or a future date.",
    };
  }

  if (params.isEmergency) {
    const customTime = (params.customEmergencyTime || "").trim();
    if (customTime.length < 3 || customTime.length > 60) {
      return {
        ok: false,
        error:
          "Please specify your custom emergency arrival time (e.g., ASAP within 90 mins or 2:30 PM).",
      };
    }
    return {
      ok: true,
      effectiveSlot: customTime.toUpperCase().startsWith("EMERGENCY:")
        ? customTime
        : `EMERGENCY: ${customTime}`,
      emergencyFee: EMERGENCY_BOOKING_FEE,
    };
  }

  const available = getAvailableSlotsForDate(params.slots, eventDate, now);
  if (available.length === 0) {
    return {
      ok: false,
      error:
        "All standard slots for today have passed. Select tomorrow onward or choose Emergency Custom Slot (+₹499).",
    };
  }

  if (!available.includes(params.selectedSlot)) {
    return {
      ok: false,
      error:
        "Selected slot has already passed for today. Pick an upcoming slot or switch to Emergency Custom Slot (+₹499).",
    };
  }

  return {
    ok: true,
    effectiveSlot: params.selectedSlot,
    emergencyFee: 0,
  };
}
