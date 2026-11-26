export const CAMPUS_TIMEZONE = "Asia/Beirut";
const clock = new Intl.DateTimeFormat("en-GB", {
  timeZone: CAMPUS_TIMEZONE,
  weekday: "short",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});
const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function getCampusTime(now = new Date()) {
  const parts = Object.fromEntries(
    clock.formatToParts(now).map((part) => [part.type, part.value])
  );
  return {
    weekday: weekdays.indexOf(parts.weekday),
    minutes:
      Number(parts.hour) * 60 +
      Number(parts.minute) +
      Number(parts.second) / 60,
    date: `${parts.year}-${parts.month}-${parts.day}`,
  };
}

export function timeInMinutes(value) {
  if (typeof value !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value))
    return null;
  const [hour, minute] = value.split(":").map(Number);
  return hour * 60 + minute;
}

export function closingTimeInMinutes(value) {
  return value === "24:00" ? 1440 : timeInMinutes(value);
}

export function getStoreStatus(store, now = new Date()) {
  const closed = (message) => ({ isOpen: false, label: "Closed", message });
  if (!store?.is_active) return closed("Store unavailable for ordering.");
  const { weekday, minutes } = getCampusTime(now);
  const today = store.hours?.find((hours) => hours.weekday === weekday);
  if (!today) return closed("Opening hours unavailable.");
  if (today.is_closed) return closed("Closed today. Browse for later.");
  const opens = timeInMinutes(today.opens_at),
    closes = closingTimeInMinutes(today.closes_at);
  if (opens === null || closes === null || closes <= opens) {
    return closed("Opening hours unavailable.");
  }
  if (opens === 0 && closes === 1440) {
    return {
      isOpen: true,
      label: "Open",
      message: "Open 24 hours · Beirut time",
    };
  }
  const isOpen = minutes >= opens && minutes < closes;
  return {
    isOpen,
    label: isOpen ? "Open" : "Closed",
    message: isOpen
      ? `Open until ${today.closes_at} · Beirut time`
      : `Hours ${today.opens_at}–${today.closes_at} · Beirut time. Unavailable for ordering.`,
  };
}

// Recurring breaks in campus time. Checkout also considers store hours and preparation time.
export function getCampusBreaks(slots, now = new Date()) {
  const { minutes } = getCampusTime(now);
  return slots
    .filter((item) => {
      const start = timeInMinutes(item.start_time),
        end = timeInMinutes(item.end_time);
      return item.is_active && start !== null && end !== null && end > start;
    })
    .sort(
      (a, b) =>
        a.start_time.localeCompare(b.start_time) ||
        a.sort_order - b.sort_order ||
        a.id.localeCompare(b.id)
    )
    .map((slot) => ({
      slot,
      hasStarted: timeInMinutes(slot.start_time) <= minutes,
    }));
}
