import { Heart, Server } from 'lucide-react';
import { useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { emailSchema } from '@life-memory/shared';
import { api } from './lib/api.js';

function Home() {
  const [status, setStatus] = useState('Not checked');

  async function checkBackend() {
    try {
      const { data } = await api.get('/api/health');
      setStatus(`${data.status} — ${data.service}`);
    } catch {
      setStatus('Backend unreachable');
    }
  }

  // Demonstrates that the shared Zod schema works in the browser too (LM-215).
  const validDemoEmail = emailSchema.safeParse('user@example.com').success;

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-slate-950 p-8 text-slate-100">
      <div className="flex items-center gap-3">
        <Heart className="size-10 text-rose-400" aria-hidden="true" />
        <h1 className="text-4xl font-bold tracking-tight">LIFE MEMORY</h1>
      </div>
      <p className="text-slate-400">Foundation ready — waiting for Epics 01–10.</p>
      <button
        onClick={checkBackend}
        className="flex items-center gap-2 rounded-lg bg-indigo-500 px-4 py-2 font-medium hover:bg-indigo-400"
      >
        <Server className="size-4" aria-hidden="true" />
        Check backend
      </button>
      <p className="text-sm text-slate-400">API: {status}</p>
      <p className="text-xs text-slate-600">Shared validation in browser: {validDemoEmail ? 'OK' : 'failed'}</p>
    </main>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
      </Routes>
    </BrowserRouter>
  );
}
