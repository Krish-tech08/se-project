import { useState } from 'react';
import { Link } from 'react-router';
import { api, useApi } from '../lib/api';
import { useAuth } from '../lib/auth';
import { clock, dayNumber, month, rupees, weekday } from '../lib/format';
import { Badge, Empty, ErrorBox, Loading, PageTitle, Tabs, useFeedback } from '../components/ui';

// What happens next, in plain words.
function nextStep(a, role) {
  if (a.expired) return 'The slot time passed before this was confirmed.';
  if (a.status === 'Pending') {
    if (role === 'patient') return a.accepted ? 'The doctor accepted. Pay to confirm your visit.' : 'Waiting for the doctor to accept.';
    return a.accepted ? 'Waiting for the patient to pay.' : 'New request. Accept or reject it.';
  }
  if (a.status === 'Cancelled' && a.paymentStatus === 'Successful') return 'The front office will handle the refund.';
  return null;
}

const CONFIRM = {
  cancel: { title: 'Cancel this appointment?', body: 'The slot will be offered to other patients. If you have paid, the front office will handle your refund.', action: 'Cancel appointment', done: 'Appointment cancelled' },
  reject: { title: 'Reject this request?', body: 'The patient will see it as rejected and the slot will open again.', action: 'Reject request', done: 'Request rejected' },
  accept: { done: 'Accepted. The patient can now pay' },
  complete: { done: 'Marked as completed' },
};
const LABEL = { accept: 'Accept', reject: 'Reject', cancel: 'Cancel', complete: 'Mark completed' };

function Slip({ a, role, act, busy }) {
  const note = nextStep(a, role);
  return (
    <li className="panel flex flex-col overflow-hidden sm:flex-row">
      <div className="slip-stub flex items-center gap-4 bg-tint/60 px-5 py-4 sm:w-36 sm:flex-col sm:justify-center sm:gap-0 sm:text-center">
        <p className="text-sm font-semibold text-muted">{weekday(a.date)}</p>
        <p className="text-2xl leading-none font-bold sm:py-1 sm:text-4xl">{dayNumber(a.date)}<span className="ml-1 text-base sm:ml-0 sm:block sm:pt-1">{month(a.date)}</span></p>
        <p className="font-semibold tabular-nums">{clock(a.time)}</p>
      </div>
      <div className="flex-1 p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-xl">{role === 'patient' ? a.doctorName : a.patientName}</h2>
            <p className="text-muted">{role === 'patient' ? a.specialization : a.reason}</p>
          </div>
          <Badge status={a.expired ? 'Expired' : a.status} />
        </div>
        {note && <p className="mt-2 font-semibold">{note}</p>}
        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <p className="text-sm text-muted">{a.id}<br />{rupees(a.fee)}, payment {a.paymentStatus.toLowerCase()}</p>
          <div className="flex flex-wrap gap-2">
            {a.actions.map((action) => action === 'pay'
              ? <Link key="pay" to={`/pay/${a.id}`} className="btn btn-main">Pay {rupees(a.fee)}</Link>
              : <button key={action} disabled={busy} onClick={() => act(a, action)} className={`btn ${action === 'cancel' || action === 'reject' ? 'btn-danger' : 'btn-main'}`}>{LABEL[action]}</button>)}
          </div>
        </div>
      </div>
    </li>
  );
}

export default function Appointments() {
  const { user } = useAuth();
  const { notify, confirm } = useFeedback();
  const { data, error, reload } = useApi('/appointments');
  const [tab, setTab] = useState('active');
  const [busy, setBusy] = useState(false);

  const act = async (a, action) => {
    if (CONFIRM[action].title && !(await confirm(CONFIRM[action]))) return;
    setBusy(true);
    try {
      await api(`/appointments/${a.id}/${action}`, { method: 'POST' });
      notify(CONFIRM[action].done);
    } catch (err) {
      notify(err.message, 'error');
    }
    setBusy(false);
    reload();
  };

  const isActive = (a) => (a.status === 'Pending' && !a.expired) || a.status === 'Confirmed';
  const active = data?.filter(isActive).reverse(); // soonest first
  const history = data?.filter((a) => !isActive(a));
  const list = tab === 'active' ? active : history;

  return (
    <div className="wrap max-w-4xl! py-10">
      <PageTitle title="Appointments" />
      {user.role === 'doctor' && user.doctor.verification !== 'approved' && (
        <p className="mb-6 rounded-md bg-amber-100 p-4 text-amber-950">
          {user.doctor.verification === 'pending'
            ? <>The front office is checking your registration. You can already <Link className="font-semibold underline" to="/availability">set your availability</Link>.</>
            : <>Your registration was rejected. <Link className="font-semibold underline" to="/profile">Update your profile</Link> to send it again.</>}
        </p>
      )}
      {error ? <ErrorBox retry={reload}>{error}</ErrorBox> : !data ? <Loading /> : (
        <>
          <Tabs label="Show" tabs={[['active', 'Current', active.length], ['history', 'History', history.length]]} value={tab} onChange={setTab} />
          {list.length === 0 ? (
            <Empty title={tab === 'active' ? 'No current appointments' : 'No past appointments'}>
              {user.role === 'patient' ? <Link className="link" to="/doctors">Find a doctor</Link> : <Link className="link" to="/availability">Set your availability</Link>}
            </Empty>
          ) : <ul className="space-y-4">{list.map((a) => <Slip key={a.id} a={a} role={user.role} act={act} busy={busy} />)}</ul>}
        </>
      )}
    </div>
  );
}
