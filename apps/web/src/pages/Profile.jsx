import { useState } from 'react';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { istNow } from '../lib/format';
import { Badge, ErrorBox, Field, useFeedback } from '../components/ui';
import DoctorFields from '../components/DoctorFields';

export default function Profile() {
  const { user, refresh } = useAuth();
  const { notify } = useFeedback();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api('/me', { method: 'PATCH', body: Object.fromEntries(new FormData(e.currentTarget)) });
      await refresh();
      notify('Profile saved');
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  };

  return (
    <div className="wrap max-w-2xl! py-10">
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <h1 className="text-3xl">Profile</h1>
        {user.doctor && <Badge status={user.doctor.verification} label={{ pending: 'Awaiting verification', approved: 'Verified', rejected: 'Rejected' }[user.doctor.verification]} />}
      </div>
      {user.doctor?.verification === 'rejected' && <p className="mb-4">Correct your details and save to send your registration to the front office again.</p>}
      <form className="panel grid gap-4 p-6 sm:grid-cols-2" onSubmit={submit}>
        <Field label="Full name" name="name" required minLength={2} defaultValue={user.name} />
        <Field label="Mobile number" name="phone" type="tel" required pattern="[6-9][0-9]{9}" title="10-digit mobile number" defaultValue={user.phone} />
        <Field label="Email" type="email" readOnly value={user.email} className="sm:col-span-2" hint="Your login email cannot be changed here." />
        {user.role === 'patient' && <>
          <Field label="Date of birth" name="dob" type="date" max={istNow().date} defaultValue={user.dob} />
          <Field label="Gender" as="select" name="gender" defaultValue={user.gender ?? ''}>
            <option value="">Prefer not to say</option><option>Female</option><option>Male</option><option>Other</option>
          </Field>
          <Field label="Address" name="address" maxLength={200} className="sm:col-span-2" defaultValue={user.address} />
        </>}
        {user.role === 'doctor' && <DoctorFields values={user.doctor} />}
        {error && <div className="sm:col-span-2"><ErrorBox>{error}</ErrorBox></div>}
        <button className="btn btn-main justify-self-start" disabled={busy}>{busy ? 'Saving' : 'Save profile'}</button>
      </form>
    </div>
  );
}
