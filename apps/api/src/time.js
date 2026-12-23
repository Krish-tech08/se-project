// The hospital runs on Indian Standard Time, whatever the server's time zone is.
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

export const dateIST = (ms = Date.now()) =>
  new Date(ms + IST_OFFSET_MS).toISOString().slice(0, 10);

export const addDays = (date, days) =>
  new Date(Date.parse(`${date}T00:00:00Z`) + days * 86400000).toISOString().slice(0, 10);

export const toEpoch = (date, time) => Date.parse(`${date}T${time}:00+05:30`);

// One document per doctor + date + time, so the same slot cannot exist twice (BR-03).
export const slotId = (date, time) => `${date}_${time.replace(':', '')}`;
