import { useState } from 'react';
import { api, useApi } from '../lib/api';
import { clock, dayNumber, istNow, longDate, month, nextDays, weekday } from '../lib/format';
import { ErrorBox, Loading, PageTitle, useFeedback } from '../components/ui';

const TIMES = Array.from({ length: 28 }, (_, i) => `${String(8 + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`);

export default function Availability() {
  const { data, error, reload } = useApi('/doctor/slots');
  const days = nextDays(14);
  const [day, setDay] = useState(days[0]);
  return (
    <div className="wrap max-w-4xl! py-10">
      <PageTitle title="Availability">Choose the times patients can book. Each slot is 30 minutes.</PageTitle>
      <div role="group" aria-label="Date" className="mb-4 flex gap-2 overflow-x-auto p-1 pb-3">
        {days.map((d) => (
          <button key={d} aria-pressed={d === day} aria-label={longDate(d)} onClick={() => setDay(d)}
            className={`w-16 shrink-0 rounded-md border py-2 text-center text-sm leading-tight ${d === day ? 'border-board bg-board text-white' : 'border-line bg-white hover:border-brand'}`}>
            {weekday(d)}<span className="block pt-1 text-xl font-bold">{dayNumber(d)}</span>{month(d)}
          </button>
        ))}
      </div>
      {error ? <ErrorBox retry={reload}>{error}</ErrorBox> : !data ? <Loading />
        : <Day key={day} date={day} slots={data.filter((s) => s.date === day)} reload={reload} />}
    </div>
  );
}

function Day({ date, slots, reload }) {
  const { notify } = useFeedback();
  const [times, setTimes] = useState(() => new Set(slots.map((s) => s.time)));
  const [busy, setBusy] = useState(false);
  const booked = new Set(slots.filter((s) => s.status === 'booked').map((s) => s.time));
  const saved = new Set(slots.map((s) => s.time));
  const changed = times.symmetricDifference(saved).size > 0;
  const now = istNow();
  const isPast = (t) => date === now.date && t <= now.time;
  const grid = [...new Set([...TIMES, ...saved])].sort();

  const toggle = (t) => setTimes((old) => old.symmetricDifference(new Set([t])));
  const save = async () => {
    setBusy(true);
    try {
      await api(`/doctor/slots/${date}`, { method: 'PUT', body: { times: [...times] } });
      notify(`Availability saved for ${longDate(date)}`);
    } catch (err) {
      notify(err.message, 'error');
    }
    setBusy(false);
    reload();
  };

  return (
    <section className="panel p-5 sm:p-6">
      <h2 className="text-2xl">{longDate(date)}</h2>
      <div role="group" aria-label="Times" className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5 md:grid-cols-7">
        {grid.map((t) => {
          const isBooked = booked.has(t);
          const on = times.has(t);
          return (
            <button key={t} aria-pressed={on} disabled={isBooked || isPast(t)} onClick={() => toggle(t)}
              className={`min-h-14 rounded-md border text-sm leading-tight font-semibold tabular-nums ${isBooked ? 'border-board bg-board text-white' : on ? 'border-brand bg-tint text-brand-dark' : 'border-line hover:border-brand disabled:text-[#8ba4ac] disabled:hover:border-line'}`}>
              {clock(t)}<span className="block pt-0.5 font-normal">{isBooked ? 'Booked' : isPast(t) ? 'Passed' : on ? 'Open' : 'Closed'}</span>
            </button>
          );
        })}
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
        <p className="text-muted">{changed ? 'You have unsaved changes for this day.' : 'Booked slots cannot be removed.'}</p>
        <button className="btn btn-main" disabled={!changed || busy} onClick={save}>{busy ? 'Saving' : 'Save this day'}</button>
      </div>
    </section>
  );
}
