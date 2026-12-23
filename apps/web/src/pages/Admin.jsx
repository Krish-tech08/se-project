import { useState } from 'react';
import { api, useApi } from '../lib/api';
import { clock, dayNumber, month, rupees, stamp } from '../lib/format';
import { Avatar, Badge, Empty, ErrorBox, Loading, PageTitle, Table, Tabs, useFeedback } from '../components/ui';
import PaymentTable from '../components/PaymentTable';

export default function Admin() {
  const { notify, confirm } = useFeedback();
  const users = useApi('/admin/users');
  const appointments = useApi('/appointments');
  const payments = useApi('/payments');
  const [tab, setTab] = useState('requests');
  const [busy, setBusy] = useState(false);

  const failed = [users, appointments, payments].find((r) => r.error);
  if (failed) return <div className="wrap py-10"><ErrorBox retry={failed.reload}>{failed.error}</ErrorBox></div>;
  if (!users.data || !appointments.data || !payments.data) return <Loading />;

  const doctors = users.data.filter((u) => u.role === 'doctor');
  const patients = users.data.filter((u) => u.role === 'patient');
  const requests = doctors.filter((d) => d.doctor?.verification === 'pending');

  const send = async (path, body, done) => {
    setBusy(true);
    try {
      await api(path, { method: 'PATCH', body });
      notify(done);
    } catch (err) {
      notify(err.message, 'error');
    }
    setBusy(false);
    users.reload();
  };

  const verify = async (d, verification) => {
    if (verification === 'rejected' && !(await confirm({
      title: `Reject ${d.name}?`, body: 'Patients will not be able to find or book this doctor. The doctor can correct their profile and apply again.', action: 'Reject doctor',
    }))) return;
    send(`/admin/doctors/${d.id}/verification`, { verification }, `${d.name} ${verification}`);
  };

  const setStatus = async (u, status) => {
    if (status === 'disabled' && !(await confirm({
      title: `Disable ${u.name}?`, body: 'They will not be able to log in until you enable the account again. Existing appointments stay as they are.', action: 'Disable account',
    }))) return;
    send(`/admin/users/${u.id}/status`, { status }, `${u.name}'s account ${status === 'active' ? 'enabled' : 'disabled'}`);
  };

  const accountButton = (u) => u.status === 'active'
    ? <button disabled={busy} className="btn btn-danger" onClick={() => setStatus(u, 'disabled')}>Disable</button>
    : <button disabled={busy} className="btn btn-line" onClick={() => setStatus(u, 'active')}>Enable</button>;

  const person = (u) => <td><span className="font-semibold">{u.name}</span> {u.status === 'disabled' && <Badge status="disabled" />}<br /><span className="text-sm text-muted">{u.email}, {u.phone}</span></td>;

  return (
    <div className="wrap py-10">
      <PageTitle title="Front office" />
      <Tabs label="Records" value={tab} onChange={setTab} tabs={[
        ['requests', 'To verify', requests.length], ['doctors', 'Doctors', doctors.length], ['patients', 'Patients', patients.length],
        ['appointments', 'Appointments', appointments.data.length], ['payments', 'Payments', payments.data.length],
      ]} />

      {tab === 'requests' && (requests.length === 0
        ? <Empty title="No doctors waiting">New registrations appear here for checking.</Empty>
        : <ul className="grid gap-4 md:grid-cols-2">
            {requests.map((d) => (
              <li key={d.id} className="panel flex flex-col p-5">
                <div className="flex gap-4">
                  <Avatar name={d.name} />
                  <div className="min-w-0">
                    <h2 className="text-xl">{d.name}</h2>
                    <p className="font-semibold text-brand">{d.doctor.specialization}</p>
                    <p className="text-sm text-muted">{d.doctor.qualification}, {d.doctor.experience} years, {rupees(d.doctor.fee)}</p>
                    <p className="text-sm break-words text-muted">{d.email}, {d.phone}</p>
                  </div>
                </div>
                <p className="mt-3 flex-1 text-muted">{d.doctor.bio}</p>
                <div className="mt-4 flex gap-2">
                  <button disabled={busy} className="btn btn-main" onClick={() => verify(d, 'approved')}>Approve</button>
                  <button disabled={busy} className="btn btn-danger" onClick={() => verify(d, 'rejected')}>Reject</button>
                </div>
              </li>
            ))}
          </ul>)}

      {tab === 'doctors' && (
        <Table head={['Doctor', 'Department', 'Fee', 'Verification', 'Actions']}>
          {doctors.map((d) => (
            <tr key={d.id}>
              {person(d)}
              <td>{d.doctor.specialization}<br /><span className="text-sm text-muted">{d.doctor.qualification}</span></td>
              <td className="tabular-nums">{rupees(d.doctor.fee)}</td>
              <td><Badge status={d.doctor.verification} /></td>
              <td><div className="flex gap-2">
                {d.doctor.verification === 'approved'
                  ? <button disabled={busy} className="btn btn-line" onClick={() => verify(d, 'rejected')}>Unverify</button>
                  : <button disabled={busy} className="btn btn-main" onClick={() => verify(d, 'approved')}>Approve</button>}
                {accountButton(d)}
              </div></td>
            </tr>
          ))}
        </Table>
      )}

      {tab === 'patients' && (
        <Table head={['Patient', 'Registered', 'Actions']}>
          {patients.map((p) => <tr key={p.id}>{person(p)}<td className="whitespace-nowrap">{stamp(p.createdAt)}</td><td>{accountButton(p)}</td></tr>)}
        </Table>
      )}

      {tab === 'appointments' && (
        <Table head={['Appointment', 'Patient', 'Doctor', 'When', 'Status', 'Payment']}>
          {appointments.data.map((a) => (
            <tr key={a.id}>
              <td className="text-sm font-semibold">{a.id}</td>
              <td>{a.patientName}</td>
              <td>{a.doctorName}<br /><span className="text-sm text-muted">{a.specialization}</span></td>
              <td className="whitespace-nowrap">{dayNumber(a.date)} {month(a.date)}, {clock(a.time)}</td>
              <td><Badge status={a.expired ? 'Expired' : a.status} /></td>
              <td><Badge status={a.paymentStatus} /></td>
            </tr>
          ))}
        </Table>
      )}

      {tab === 'payments' && <PaymentTable payments={payments.data} showPatient />}
    </div>
  );
}
