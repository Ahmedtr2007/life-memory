import axios from 'axios';
import { clearSession, getSession, setSession } from './session.js';

/** One configured Axios client for the whole app (LM-213). */
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:4000',
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

/**
 * Best human-readable message from an API failure. Validation responses carry
 * field-level `issues`; everything else falls back to `error` or a default.
 */
export function apiErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  return (
    error?.response?.data?.issues?.[0]?.message ??
    error?.response?.data?.error ??
    fallback
  );
}

// Attach the current access token to every request (Epic 03).
api.interceptors.request.use((config) => {
  const token = getSession()?.accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshing = null;

// On a 401, try the refresh token once, then replay the original request.
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const { response, config } = error;
    const isAuthCall =
      config?.url?.includes('/api/auth/login') ||
      config?.url?.includes('/api/auth/register') ||
      config?.url?.includes('/api/auth/refresh');

    if (!response || response.status !== 401 || config?._retry || isAuthCall) {
      return Promise.reject(error);
    }

    const session = getSession();
    if (!session?.refreshToken) {
      clearSession();
      return Promise.reject(error);
    }

    config._retry = true;

    try {
      refreshing ??= axios
        .post(`${api.defaults.baseURL}/api/auth/refresh`, { refreshToken: session.refreshToken })
        .then(({ data }) => {
          setSession({ user: data.user, ...data.tokens });
          return data;
        })
        .finally(() => {
          refreshing = null;
        });

      const data = await refreshing;
      config.headers = { ...config.headers, Authorization: `Bearer ${data.accessToken}` };
      return api(config);
    } catch (refreshError) {
      clearSession();
      return Promise.reject(refreshError);
    }
  },
);
