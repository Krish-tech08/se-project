import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { api, useApi } from '../lib/api';
import { useAuth } from '../lib/auth';
import { clock, dayNumber, longDate, month, rupees, weekday } from '../lib/format';
import { Avatar, ErrorBox, Field, Loading, useFeedback } from '../components/ui';

export default function Doctor() {
  const { id } = useParams();
  const { data: doctor, error, reload } = useApi(`/doctors/${id}`);
  if (error) return <div className="wrap py-10"><ErrorBox retry={reload}>{error}</ErrorBox></div>;
  if (!doctor) return <Loading />;

  return (
    <div className="wrap grid grid-cols-1 gap-8 py-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
      <section>
        <Link to="/doctors" className="link">All doctors</Link>
        <div className="mt-5 flex items-center gap-4">
          <Avatar name={doctor.name} className="size-20 text-2xl" />
          <div>
            <h1 className="text-3xl">{doctor.name}</h1>
            <p className="text-lg font-semibold text-brand">{doctor.specialization}</p>
          </div>
        </div>
        {doctor.bio && <p className="mt-5 text-lg">{doctor.bio}</p>}
        <dl className="mt-5 divide-y divide-line border-y border-line [&_dd]:text-right [&_dd]:font-semibold [&_div]:flex [&_div]:justify-between [&_div]:gap-6 [&_div]:py-3 [&_dt]:text-muted">
          <div><dt>Qualification</dt><dd>{doctor.qualification}</dd></div>
          <div><dt>Experience</dt><dd>{doctor.experience} years</dd></div>
          <div><dt>Consultation fee</dt><dd>{rupees(doctor.fee)}</dd></div>
        </dl>
      </section>
      <Booking doctor={doctor} reload={reload} />
    </div>
  );
}

function Booking({ doctor, reload }) {
  const { user } = useAuth();
  const { notify } = useFeedback();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const days = [...new Set(doctor.slots.map((s) => s.date))];
  const [chosenDay, setDay] = useState(null);
  const [slotId, setSlot] = useState(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const day = days.includes(chosenDay) ? chosenDay : days[0];
  const slot = doctor.slots.find((s) => s.id === slotId);

  const submit = async (e) => {
    e.preventDefault();
    if (!slot) return setError('Choose a time first.');
    setBusy(true);
    setError('');
    try {
      await api('/appointments', { method: 'POST', body: { doctorId: doctor.id, slotId, reason } });
      notify(`Request sent to ${doctor.name}`);
      navigate('/appointments');
    } catch (err) {
      setError(err.message);
      setBusy(false);
      reload();
    }
  };

  if (!days.length) {
    return (
      <section className="panel self-start p-6">
        <h2 className="text-2xl">No open times right now</h2>
        <p className="mt-2 text-muted">{doctor.name} has no free slots. <Link className="link" to={`/doctors?department=${encodeURIComponent(doctor.specialization)}`}>See other {doctor.specialization} doctors</Link></p>
      </section>
    );
  }

  return (
    <form className="panel self-start p-5 sm:p-6" onSubmit={submit}>
      <h2 className="text-2xl">Choose a time</h2>
      <div role="group" aria-label="Date" className="mt-4 flex gap-2 overflow-x-auto p-1 pb-3">
        {days.map((d) => (
          <button key={d} type="button" aria-pressed={d === day} aria-label={longDate(d)} onClick={() => { setDay(d); setSlot(null); }}
            className={`w-16 shrink-0 rounded-md border py-2 text-center text-sm leading-tight ${d === day ? 'border-board bg-board text-white' : 'border-line hover:border-brand'}`}>
            {weekday(d)}<span className="block pt-1 text-xl font-bold">{dayNumber(d)}</span>{month(d)}
          </button>
        ))}
      </div>
      <div role="group" aria-label={`Times on ${longDate(day)}`} className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
        {doctor.slots.filter((s) => s.date === day).map((s) => (
          <button key={s.id} type="button" aria-pressed={s.id === slotId} onClick={() => { setSlot(s.id); setError(''); }}
            className={`min-h-11 rounded-md border pt-0.5 font-semibold tabular-nums ${s.id === slotId ? 'border-brand bg-brand text-white' : 'border-line hover:border-brand'}`}>
            {clock(s.time)}
          </button>
        ))}
      </div>

      <div className="mt-6 border-t border-line pt-5">
        {user === undefined ? null : !user ? (
          <p>To book, <Link className="link" to="/login" state={{ from: pathname }}>log in</Link> or <Link className="link" to="/register" state={{ from: pathname }}>create an account</Link>.</p>
        ) : user.role !== 'patient' ? (
          <p className="text-muted">Only patient accounts can book appointments.</p>
        ) : (
          <>
            <Field label="Reason for visit" as="textarea" rows={3} required minLength={3} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} hint="Shared only with your doctor and the front office." />
            {error && <div className="mt-4"><ErrorBox>{error}</ErrorBox></div>}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
              <p>
                <span className="block font-bold">{slot ? `${longDate(slot.date)}, ${clock(slot.time)}` : 'No time chosen'}</span>
                <span className="text-muted">{rupees(doctor.fee)}, paid after the doctor accepts</span>
              </p>
              <button className="btn btn-main" disabled={busy}>{busy ? 'Sending' : 'Request appointment'}</button>
            </div>
          </>
        )}
      </div>
    </form>
  );
}
