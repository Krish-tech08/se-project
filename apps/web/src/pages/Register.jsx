import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router';
import { api } from '../lib/api';
import { homeFor, useAuth } from '../lib/auth';
import { ErrorBox, Field, Tabs } from '../components/ui';
import DoctorFields from '../components/DoctorFields';

export default function Register() {
  const { user, login } = useAuth();
  const { state } = useLocation();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const role = params.get('role') === 'doctor' ? 'doctor' : 'patient';
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user && !busy) return <Navigate to={homeFor(user)} replace />;

  const submit = async (e) => {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setError('');
    try {
      await api('/auth/register', { method: 'POST', body: { ...form, role } });
      await login(form.email, form.password);
      navigate(role === 'doctor' ? '/availability' : state?.from ?? '/doctors', { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="wrap max-w-2xl! py-12">
      <h1 className="mb-5 text-3xl">Create an account</h1>
      <Tabs label="Account type" tabs={[['patient', 'I am a patient'], ['doctor', 'I am a doctor']]} value={role} onChange={(r) => setParams({ role: r }, { replace: true, state })} />
      {role === 'doctor' && <p className="mb-4 text-muted">The front office checks every doctor before patients can book them.</p>}
      <form className="panel grid gap-4 p-6 sm:grid-cols-2" onSubmit={submit}>
        <Field label="Full name" name="name" autoComplete="name" required minLength={2} placeholder={role === 'doctor' ? 'Dr. Full Name' : undefined} />
        <Field label="Mobile number" name="phone" type="tel" autoComplete="tel-national" required pattern="[6-9][0-9]{9}" title="10-digit mobile number" />
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <Field label="Password" name="password" type="password" autoComplete="new-password" required minLength={8} hint="At least 8 characters" />
        {role === 'doctor' && <DoctorFields />}
        {error && <div className="sm:col-span-2"><ErrorBox>{error}</ErrorBox></div>}
        <button className="btn btn-main sm:col-span-2" disabled={busy}>{busy ? 'Creating account' : 'Create account'}</button>
      </form>
      <p className="mt-5">Already registered? <Link className="link" to="/login" state={state}>Log in</Link></p>
    </div>
  );
}
