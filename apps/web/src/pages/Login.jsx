import { useState } from 'react';
import { sendPasswordResetEmail } from 'firebase/auth';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { auth } from '../lib/firebase';
import { homeFor, useAuth } from '../lib/auth';
import { ErrorBox, Field, useFeedback } from '../components/ui';

export default function Login() {
  const { user, login } = useAuth();
  const { notify } = useFeedback();
  const { state } = useLocation();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user && !busy) return <Navigate to={state?.from ?? homeFor(user)} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const me = await login(email, password);
      navigate(state?.from ?? homeFor(me), { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const reset = async () => {
    if (!email) return setError('Enter your email first, then choose "Forgot password".');
    setError('');
    // Same message whether or not the account exists, so emails cannot be probed.
    await sendPasswordResetEmail(auth, email).catch(() => {});
    notify('If that email has an account, a reset link is on its way');
  };

  return (
    <div className="wrap max-w-md! py-12">
      <h1 className="text-3xl">Log in</h1>
      <form className="panel mt-6 space-y-4 p-6" onSubmit={submit}>
        <Field label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field label="Password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        {error && <ErrorBox>{error}</ErrorBox>}
        <button className="btn btn-main w-full" disabled={busy}>{busy ? 'Logging in' : 'Log in'}</button>
        <button type="button" className="link" onClick={reset}>Forgot password</button>
      </form>
      <p className="mt-5">New here? <Link className="link" to="/register" state={state}>Create an account</Link></p>
      {import.meta.env.DEV && (
        <div className="mt-6 text-sm text-muted">
          <p>Demo accounts (local only)</p>
          <div className="mt-2 flex gap-2">
            {['patient', 'doctor', 'admin'].map((r) => (
              <button key={r} className="btn btn-line text-sm" onClick={() => { setEmail(`${r}@nirog.example`); setPassword('demo1234'); }}>Fill {r}</button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
