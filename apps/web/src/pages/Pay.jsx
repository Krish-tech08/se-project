import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { CircleCheck } from 'lucide-react';
import { api, useApi } from '../lib/api';
import { clock, longDate, rupees } from '../lib/format';
import { Empty, ErrorBox, Loading } from '../components/ui';

export default function Pay() {
  const { id } = useParams();
  const { data, error, reload } = useApi('/appointments');
  const [payment, setPayment] = useState(null);
  const [result, setResult] = useState(null);
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);

  if (error) return <div className="wrap py-10"><ErrorBox retry={reload}>{error}</ErrorBox></div>;
  if (!data) return <Loading />;
  const a = data.find((x) => x.id === id);

  const run = async (work) => {
    setBusy(true);
    setProblem('');
    try { await work(); } catch (err) { setProblem(err.message); }
    setBusy(false);
  };
  const start = () => run(async () => {
    setResult(null);
    setPayment(await api(`/appointments/${id}/pay`, { method: 'POST' }));
  });
  const settle = (outcome) => run(async () => {
    const { status } = await api(`/payments/${payment.transactionId}/settle`, { method: 'POST', body: { outcome } });
    setResult(status);
  });

  if (result === 'Successful') {
    return (
      <div className="wrap max-w-xl! py-12">
        <div className="panel p-8 text-center">
          <CircleCheck className="mx-auto size-14 text-emerald-700" aria-hidden />
          <h1 className="mt-3 text-3xl">Appointment confirmed</h1>
          <p className="mt-2 text-lg">{a.doctorName}<br />{longDate(a.date)}, {clock(a.time)}</p>
          <p className="mt-3 text-sm text-muted">Transaction {payment.transactionId}</p>
          <Link to="/appointments" className="btn btn-main mt-6">See my appointments</Link>
        </div>
      </div>
    );
  }
  if (!a?.actions.includes('pay')) {
    return <div className="wrap py-12"><Empty title="Nothing to pay here"><Link className="link" to="/appointments">See my appointments</Link></Empty></div>;
  }

  return (
    <div className="wrap max-w-xl! py-12">
      <h1 className="text-3xl">Pay to confirm</h1>
      <div className="panel mt-6 p-6">
        <dl className="space-y-3 [&_dd]:text-right [&_dd]:font-semibold [&_div]:flex [&_div]:justify-between [&_div]:gap-6 [&_dt]:text-muted">
          <div><dt>Doctor</dt><dd>{a.doctorName}</dd></div>
          <div><dt>When</dt><dd>{longDate(a.date)}, {clock(a.time)}</dd></div>
          <div className="border-t border-line pt-3 text-xl"><dt>Consultation fee</dt><dd>{rupees(a.fee)}</dd></div>
        </dl>
        {result === 'Failed' && <div className="mt-5"><ErrorBox>Payment failed, so the appointment is not confirmed. You have not been charged.</ErrorBox></div>}
        {problem && <div className="mt-5"><ErrorBox>{problem}</ErrorBox></div>}
        {!payment || result === 'Failed' ? (
          <button className="btn btn-main mt-6 w-full" disabled={busy} onClick={start}>{result ? 'Try again' : `Pay ${rupees(a.fee)}`}</button>
        ) : (
          <div className="mt-6 rounded-md border-2 border-dashed border-[#8ba4ac] p-4">
            <h2 className="text-lg">Demo payment gateway</h2>
            <p className="mt-1 text-muted">No real money moves and no card details are needed. Choose how this payment ends.</p>
            <p className="mt-2 text-sm text-muted">Transaction {payment.transactionId}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button className="btn btn-main" disabled={busy} onClick={() => settle('success')}>Payment succeeds</button>
              <button className="btn btn-danger" disabled={busy} onClick={() => settle('failure')}>Payment fails</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
