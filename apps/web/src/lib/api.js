import { useCallback, useEffect, useState } from 'react';
import { auth } from './firebase';

export async function api(path, { method = 'GET', body } = {}) {
  const token = await auth.currentUser?.getIdToken();
  let res;
  try {
    res = await fetch(`${import.meta.env.VITE_API_URL ?? ''}/api${path}`, {
      method,
      headers: {
        ...(body && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new Error('Cannot reach the hospital server. Check your connection and try again.');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new Error(data?.error ?? 'The hospital server is not responding. Try again shortly.');
  return data;
}

// Loads data for a page: const { data, error, reload } = useApi('/doctors')
export function useApi(path) {
  const [state, setState] = useState({});
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let current = true;
    api(path).then(
      (data) => current && setState({ path, data }),
      (err) => current && setState({ path, error: err.message }),
    );
    return () => { current = false; };
  }, [path, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return state.path === path ? { ...state, reload } : { reload };
}
