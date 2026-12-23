import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ArrowRight, Search } from 'lucide-react';
import { useApi } from '../lib/api';
import { rupees } from '../lib/format';

const STEPS = [
  ['Choose a doctor and time', 'Every doctor listed has been checked by our front office.'],
  ['The doctor accepts', 'Your slot is held while the doctor reviews your request.'],
  ['Pay the consultation fee', 'Your appointment is confirmed as soon as the payment goes through.'],
];

// The lobby directory: which departments have doctors today, and what a visit costs.
function Directory() {
  const { data, error, reload } = useApi('/doctors');
  const departments = Object.entries(Object.groupBy(data ?? [], (d) => d.specialization))
    .sort(([a], [b]) => a.localeCompare(b));

  return (
    <section aria-labelledby="directory" className="rounded-lg border border-board-line bg-[#062c37] p-5 sm:p-6">
      <h2 id="directory" className="text-xl text-white">Departments</h2>
      {error && <p role="alert" className="mt-4 text-[#c3dbe1]">{error} <button className="font-semibold text-sign underline" onClick={reload}>Try again</button></p>}
      {!data && !error && <p role="status" className="mt-4 text-[#c3dbe1]">Loading departments</p>}
      {data?.length === 0 && <p className="mt-4 text-[#c3dbe1]">No doctors are taking bookings yet.</p>}
      <ul className="mt-3 divide-y divide-board-line">
        {departments.map(([name, list]) => (
          <li key={name}>
            <Link to={`/doctors?department=${encodeURIComponent(name)}`} className="group flex min-h-12 items-center gap-3 py-2 text-white hover:text-sign">
              <span className="flex-1 pt-0.5 text-lg font-semibold">{name}</span>
              <span className="pt-0.5 text-sm text-[#c3dbe1] tabular-nums">
                {list.length} {list.length === 1 ? 'doctor' : 'doctors'}, from {rupees(Math.min(...list.map((d) => d.fee)))}
              </span>
              <ArrowRight className="size-5 text-sign transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Home() {
  const [q, setQ] = useState('');
  const navigate = useNavigate();
  return (
    <>
      <section className="border-t border-board-line bg-board pb-14 text-white">
        <div className="wrap grid gap-10 pt-10 md:grid-cols-2 md:gap-12 lg:pt-16">
          <div>
            <h1 className="text-4xl leading-[1.1] sm:text-5xl">See the right doctor, at a time that suits you</h1>
            <p className="mt-4 max-w-lg text-lg text-[#d5e7eb]">Search our doctors, pick an open slot and manage your visit online.</p>
            <form role="search" className="mt-7 flex max-w-lg flex-col gap-2 sm:flex-row" onSubmit={(e) => { e.preventDefault(); navigate(`/doctors?q=${encodeURIComponent(q)}`); }}>
              <input className="field flex-1 border-transparent" type="search" aria-label="Doctor or department" placeholder="Doctor or department" value={q} onChange={(e) => setQ(e.target.value)} />
              <button className="btn btn-sign"><Search className="size-5" aria-hidden /> Find a doctor</button>
            </form>
            <p className="mt-6 text-[#d5e7eb]">Are you a doctor? <Link className="font-semibold text-sign underline underline-offset-4" to="/register?role=doctor">Join the hospital</Link></p>
          </div>
          <Directory />
        </div>
      </section>
      <section className="wrap pt-14">
        <h2 className="text-2xl">How booking works</h2>
        <ol className="mt-6 grid gap-6 md:grid-cols-3">
          {STEPS.map(([title, text], i) => (
            <li key={title} className="border-t-4 border-brand pt-4">
              <h3 className="text-lg">{i + 1}. {title}</h3>
              <p className="mt-1 text-muted">{text}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
