import axios from 'axios';

/** One configured Axios client for the whole app (LM-213). */
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:4000',
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

// TODO Epic 03: request interceptor attaching the access token,
// plus silent refresh on 401 via the refresh endpoint.
