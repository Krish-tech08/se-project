import { createContext, use, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { Navigate, Outlet, useLocation } from 'react-router';
import { auth } from './firebase';
import { api } from './api';
import { Loading } from '../components/ui';

const AuthContext = createContext(null);
export const useAuth = () => use(AuthContext);

export const homeFor = (user) => (user.role === 'admin' ? '/admin' : '/appointments');

const LOGIN_ERRORS = {
  'auth/invalid-credential': 'Email or password is incorrect.',
  'auth/user-not-found': 'Email or password is incorrect.',
  'auth/wrong-password': 'Email or password is incorrect.',
  'auth/user-disabled': 'This account has been disabled. Contact the front office.',
  'auth/too-many-requests': 'Too many attempts. Wait a few minutes and try again.',
  'auth/network-request-failed': 'Cannot reach the login service. Check your connection.',
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined); // undefined = still checking

  useEffect(() => onAuthStateChanged(auth, async (account) => {
    if (!account) return setUser(null);
    try {
      setUser(await api('/me'));
    } catch {
      setUser(null);
    }
  }), []);

  const refresh = async () => {
    const me = await api('/me');
    setUser(me);
    return me;
  };

  const login = async (email, password) => {
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
      throw new Error(LOGIN_ERRORS[err.code] ?? 'Could not log in. Please try again.');
    }
    return refresh();
  };

  const logout = () => signOut(auth);

  return <AuthContext value={{ user, login, logout, refresh }}>{children}</AuthContext>;
}

// Route guard. The API checks roles again on every request.
export function Only({ roles }) {
  const { user } = useAuth();
  const location = useLocation();
  if (user === undefined) return <Loading />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (roles && !roles.includes(user.role)) return <Navigate to={homeFor(user)} replace />;
  return <Outlet />;
}
