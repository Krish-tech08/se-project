export const SPECIALIZATIONS = [ // keep in step with apps/api/src/config.js
  'General Medicine', 'Cardiology', 'Dermatology', 'Orthopaedics', 'Paediatrics',
  'Gynaecology', 'Neurology', 'ENT', 'Ophthalmology', 'Psychiatry',
];

export const rupees = (n) => `₹${Number(n).toLocaleString('en-IN')}`;

// Slot dates are plain "YYYY-MM-DD" text in hospital time, so format them as UTC to avoid shifting.
const asDate = (date) => new Date(`${date}T00:00:00Z`);
const part = (options) => (date) =>
  asDate(date).toLocaleDateString('en-IN', { timeZone: 'UTC', ...options });
export const weekday = part({ weekday: 'short' });
export const dayNumber = part({ day: 'numeric' });
export const month = part({ month: 'short' });
export const longDate = part({ weekday: 'long', day: 'numeric', month: 'long' });

export function clock(time) {
  const [h, m] = time.split(':');
  return `${h % 12 || 12}:${m} ${h < 12 ? 'am' : 'pm'}`;
}

export const stamp = (ms) =>
  new Date(ms).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' });

export const istNow = () => {
  const iso = new Date(Date.now() + 5.5 * 3600000).toISOString();
  return { date: iso.slice(0, 10), time: iso.slice(11, 16) };
};

export const nextDays = (count) => {
  const start = Date.parse(`${istNow().date}T00:00:00Z`);
  return Array.from({ length: count }, (_, i) => new Date(start + i * 86400000).toISOString().slice(0, 10));
};
