import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api.js';
import { clearSession, getSession, setSession } from '../lib/session.js';

const AuthContext = createContext(null);

/** Flatten the API payload ({ user, tokens }) into one stored session object. */
function persistSession(data) {
  const session = { user: data.user, ...(data.tokens ?? {}) };
  setSession(session);
  return session;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getSession()?.user ?? null);
  const [booting, setBooting] = useState(() => Boolean(getSession()?.accessToken));

  // Restore the session on reload and make sure the token is still valid.
  useEffect(() => {
    if (!getSession()?.accessToken) {
      setBooting(false);
      return undefined;
    }

    let active = true;

    api
      .get('/api/auth/me')
      .then(({ data }) => {
        if (!active) return;
        setUser(data.user);
        setSession({ ...(getSession() ?? {}), user: data.user });
      })
      .catch(() => {
        if (!active) return;
        clearSession();
        setUser(null);
      })
      .finally(() => {
        if (active) setBooting(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function register(values) {
    const { data } = await api.post('/api/auth/register', values);
    persistSession(data);
    setUser(data.user);
    return data.user;
  }

  async function login(values) {
    const { data } = await api.post('/api/auth/login', values);
    persistSession(data);
    setUser(data.user);
    return data.user;
  }

  async function updateProfile(values) {
    const { data } = await api.patch('/api/auth/me', values);
    setUser(data.user);
    setSession({ ...(getSession() ?? {}), user: data.user });
    return data.user;
  }

  async function changePassword(values) {
    const { data } = await api.put('/api/auth/me/password', values);
    persistSession(data);
    setUser(data.user);
    return data.user;
  }

  async function deleteAccount(password) {
    await api.delete('/api/auth/me', { data: { password } });
    clearSession();
    setUser(null);
  }

  function logout() {
    clearSession();
    setUser(null);
  }

  const value = useMemo(
    () => ({ user, booting, register, login, logout, updateProfile, changePassword, deleteAccount }),
    [user, booting],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return context;
}
