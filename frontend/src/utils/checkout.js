import {
  closingTimeInMinutes,
  getCampusTime,
  getStoreStatus,
  timeInMinutes,
} from "./campusTime.js";

const day = 86400000;
const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

export function getDeliveryDates(store, slots, now = new Date()) {
  if (!getStoreStatus(store, now).isOpen) return [];
  const campus = getCampusTime(now);
  const today = Date.parse(`${campus.date}T00:00:00Z`);
  const elapsedMinutes = campus.minutes + now.getMilliseconds() / 60000;
  const preparation = store.preparation_minutes;
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today + index * day);
    const hours = store.hours.find((row) => row.weekday === date.getUTCDay());
    const opens = timeInMinutes(hours?.opens_at);
    const closes = closingTimeInMinutes(hours?.closes_at);
    const available =
      !hours || hours.is_closed || opens === null || closes === null
        ? []
        : slots.filter((slot) => {
            const start = timeInMinutes(slot.start_time);
            const end = timeInMinutes(slot.end_time);
            const lead = index * 1440 + start - elapsedMinutes;
            return (
              slot.is_active &&
              start !== null &&
              end !== null &&
              start >= opens &&
              end <= closes &&
              end > start &&
              lead > 0 &&
              lead >= preparation
            );
          });
    return {
      date: date.toISOString().slice(0, 10),
      label: dateFormatter.format(date),
      slots: available,
    };
  }).filter((date) => date.slots.length);
}

export function getNextDeliverySlot(stores, slots, now = new Date()) {
  let next = null;
  for (const store of stores) {
    const [date] = getDeliveryDates(store, slots, now);
    if (!date) continue;
    const slot = date.slots.reduce((earliest, slot) =>
      slot.start_time < earliest.start_time ? slot : earliest
    );
    if (
      !next ||
      date.date < next.date ||
      (date.date === next.date && slot.start_time < next.slot.start_time)
    ) {
      next = { date: date.date, label: date.label, slot };
    }
  }
  return next;
}

export function checkoutItems(items) {
  return items.map((item) =>
    item.type === "printing"
      ? { type: "printing", printSpec: item.printSpec }
      : {
          type: "product",
          productId: item.productId,
          quantity: item.quantity,
          options: item.options?.map((option) => option.id) ?? [],
        }
  );
}

export function getDeliveryFee(subtotalCents, policy) {
  if (subtotalCents > policy.free_delivery_threshold_cents) return 0;
  return policy.delivery_fee_cents;
}

export function newRequestId() {
  const random = Math.random().toString(36).slice(2).padEnd(12, "0");
  return `${Date.now().toString(36)}-${random}`;
}
