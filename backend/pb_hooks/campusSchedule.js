const HOURS = 3600000;
const DAY = 24 * HOURS;
const BOOKING_DAYS = 7;

function lastSunday(year, month) {
  const lastDay = new Date(Date.UTC(year, month + 1, 0));
  return lastDay.getUTCDate() - lastDay.getUTCDay();
}

// PocketBase's JS runtime has no IANA formatter. These Beirut transitions
// match the campus tzdata for the supported coursework years.
function utcOffset(time) {
  const year = new Date(time + 2 * HOURS).getUTCFullYear();
  if (year < 2025 || year > 2031) return null;
  const summerStarts = Date.UTC(year, 2, lastSunday(year, 2)) - 2 * HOURS;
  const summerEnds = Date.UTC(year, 9, lastSunday(year, 9)) - 3 * HOURS;
  return time >= summerStarts && time < summerEnds ? 3 * HOURS : 2 * HOURS;
}

function minutes(value) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return null;
  const [hour, minute] = value.split(":").map(Number);
  return hour * 60 + minute;
}

function getHours(app, store, weekday) {
  const [record] = app.findRecordsByFilter(
    "store_hours",
    "store = {:store} && weekday = {:weekday}",
    "",
    1,
    0,
    { store, weekday }
  );
  if (!record || record.getBool("is_closed")) return null;
  const opens = minutes(record.getString("opens_at"));
  const closesAt = record.getString("closes_at");
  const closes = closesAt === "24:00" ? 1440 : minutes(closesAt);
  return opens !== null && closes !== null && closes > opens
    ? { opens, closes }
    : null;
}

function slotTime(date, minute) {
  const local = date + minute * 60000;
  const standard = local - 2 * HOURS;
  const summer = local - 3 * HOURS;
  const matchesStandard = utcOffset(standard) === 2 * HOURS;
  const matchesSummer = utcOffset(summer) === 3 * HOURS;
  if (matchesStandard === matchesSummer) return null;
  return matchesSummer ? summer : standard;
}

function validateSchedule(app, store, slot, date, instant) {
  const offset = utcOffset(instant);
  if (offset === null)
    throw new BadRequestError("Campus scheduling is unavailable.");
  const now = new Date(instant + offset);
  const nowMinute = (now.getTime() % DAY) / 60000;
  const currentHours = getHours(app, store.id, now.getUTCDay());
  if (
    !currentHours ||
    nowMinute < currentHours.opens ||
    nowMinute >= currentHours.closes
  ) {
    throw new BadRequestError(
      "The store is closed. Order during its Beirut opening hours."
    );
  }

  const today = Math.floor(now.getTime() / DAY) * DAY;
  const target = new Date(date + "T00:00:00Z");
  const targetDay = target.getTime();
  if (
    !Number.isFinite(targetDay) ||
    target.toISOString().slice(0, 10) !== date ||
    targetDay < today ||
    targetDay >= today + BOOKING_DAYS * DAY
  ) {
    throw new BadRequestError(
      "Choose a delivery date within the next seven days."
    );
  }
  const targetHours = getHours(app, store.id, target.getUTCDay());
  const start = minutes(slot.getString("start_time"));
  const end = minutes(slot.getString("end_time"));
  if (
    !targetHours ||
    start === null ||
    end === null ||
    end <= start ||
    start < targetHours.opens ||
    end > targetHours.closes
  ) {
    throw new BadRequestError("Choose a class break within the store's hours.");
  }
  const startsAt = slotTime(targetDay, start);
  const endsAt = slotTime(targetDay, end);
  const cutoff = instant + store.getInt("preparation_minutes") * 60000;
  if (
    startsAt === null ||
    endsAt === null ||
    endsAt <= startsAt ||
    startsAt <= instant ||
    startsAt < cutoff
  ) {
    throw new BadRequestError(
      "That class break has passed or is too soon. Choose a later break."
    );
  }
  return new Date(startsAt).toISOString();
}

module.exports = { validateSchedule };
