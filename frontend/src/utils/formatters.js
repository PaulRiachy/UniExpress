export function formatCurrency(cents) {
  if (!Number.isSafeInteger(cents) || cents < 0) return "Price unavailable";
  return `$${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, "0")}`;
}
import { CAMPUS_TIMEZONE } from "./campusTime.js";

const campusDateTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: CAMPUS_TIMEZONE,
  year: "numeric",
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function formatCampusDateTime(value) {
  if (!value) return "";
  const date = new Date(value.replace(" ", "T"));
  return Number.isFinite(date.getTime()) ? campusDateTime.format(date) : "";
}
