const pad2 = (value: number) => String(value).padStart(2, "0");

const getTimeZoneOffsetMinutes = (date: Date, timeZone: string) => {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour12: false,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const parts = formatter.formatToParts(date);
  const lookup = Object.fromEntries(
    parts.filter((part) => part.type !== "literal").map((part) => [part.type, part.value]),
  );
  const asUtc = Date.UTC(
    Number(lookup.year),
    Number(lookup.month) - 1,
    Number(lookup.day),
    Number(lookup.hour),
    Number(lookup.minute),
    Number(lookup.second),
  );
  return (asUtc - date.getTime()) / 60000;
};

const formatIsoWithOffset = (utcMillis: number, offsetMinutes: number) => {
  const localMillis = utcMillis + offsetMinutes * 60000;
  const local = new Date(localMillis);
  const sign = offsetMinutes <= 0 ? "-" : "+";
  const absMinutes = Math.abs(offsetMinutes);
  const offsetHours = Math.floor(absMinutes / 60);
  const offsetMins = absMinutes % 60;
  return (
    `${local.getUTCFullYear()}-${pad2(local.getUTCMonth() + 1)}-${pad2(local.getUTCDate())}` +
    `T${pad2(local.getUTCHours())}:${pad2(local.getUTCMinutes())}:00` +
    `${sign}${pad2(offsetHours)}:${pad2(offsetMins)}`
  );
};

const buildDateParts = (value: string | Date, timeZone: string) => {
  const date = value instanceof Date ? value : new Date(value);
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    hour12: false,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
  const parts = formatter.formatToParts(date);
  return Object.fromEntries(
    parts.filter((part) => part.type !== "literal").map((part) => [part.type, part.value]),
  );
};

export const toIsoFromZonedInput = (value: string, timeZone: string) => {
  const [datePart, timePart] = value.split("T");
  if (!datePart || !timePart) {
    return new Date().toISOString();
  }
  const [year, month, day] = datePart.split("-").map(Number);
  const [hour, minute] = timePart.split(":").map(Number);
  const utcGuess = Date.UTC(year, month - 1, day, hour, minute, 0);
  const offsetMinutes = getTimeZoneOffsetMinutes(new Date(utcGuess), timeZone);
  const utcMillis = utcGuess - offsetMinutes * 60000;
  return formatIsoWithOffset(utcMillis, offsetMinutes);
};

export const formatInputInTimeZone = (value: string | Date, timeZone: string) => {
  const lookup = buildDateParts(value, timeZone);
  return `${lookup.year}-${lookup.month}-${lookup.day}T${lookup.hour}:${lookup.minute}`;
};

export const getTimeInputValue = (timeZone: string, date = new Date()) =>
  formatInputInTimeZone(date, timeZone);

export const formatDateInTimeZone = (value: string, timeZone: string) => {
  const date = new Date(value);
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(date);
};

export const formatDateTimeInTimeZone = (
  value: string | Date,
  timeZone: string,
) => {
  const date = value instanceof Date ? value : new Date(value);
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  return formatter.format(date);
};

export const calculateHoursInTimeZone = (value: string, timeZone: string) => {
  const date = new Date(value);
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
  });
  const parts = formatter.formatToParts(date);
  const lookup = Object.fromEntries(
    parts.filter((part) => part.type !== "literal").map((part) => [part.type, part.value]),
  );
  return Number(lookup.hour) + Number(lookup.minute) / 60;
};
