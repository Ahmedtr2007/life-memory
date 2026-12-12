/**
 * Persist the auth session (tokens + user) in localStorage.
 * Token refresh itself lives in lib/api.js.
 */
const STORAGE_KEY = 'life-memory.session';

export function getSession() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setSession(session) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  return session;
}

export function patchSession(patch) {
  const current = getSession();
  return setSession({ ...current, ...patch });
}

export function clearSession() {
  localStorage.removeItem(STORAGE_KEY);
}
