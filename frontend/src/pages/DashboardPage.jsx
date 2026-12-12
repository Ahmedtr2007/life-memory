import { CalendarDays, Heart, MapPin, NotebookPen, UserRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '../components/ui/Card.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';

const dateFormatter = new Intl.DateTimeFormat('en', { dateStyle: 'medium' });

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function DashboardPage() {
  const { user } = useAuth();
  const [memories, setMemories] = useState(null);

  useEffect(() => {
    let active = true;

    api
      .get('/api/memories')
      .then(({ data }) => {
        if (active) setMemories(data.memories ?? []);
      })
      .catch(() => {
        if (active) setMemories([]);
      });

    return () => {
      active = false;
    };
  }, []);

  const memoryCount = memories?.length ?? 0;
  const recent = memories?.slice(0, 5) ?? [];

  const stats = [
    {
      label: 'Memories saved',
      value: memories === null ? '—' : memoryCount,
      Icon: NotebookPen,
    },
    {
      label: 'Member since',
      value: user?.createdAt ? dateFormatter.format(new Date(user.createdAt)) : '—',
      Icon: CalendarDays,
    },
    {
      label: 'Signed in as',
      value: user?.email ?? '—',
      Icon: UserRound,
    },
  ];

  return (
    <div className="space-y-8">
      <header>
        <p className="text-sm font-medium text-brand-600">{greeting()}, {user?.displayName}</p>
        <h1 className="mt-1 text-3xl font-bold text-slate-900">Your memory space</h1>
        <p className="mt-2 text-slate-500">
          A calm place to keep the moments that matter — with more capture tools arriving soon.
        </p>
      </header>

      <section className="relative overflow-hidden rounded-card bg-slate-950 p-6 text-white shadow-card sm:p-8">
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_10%_0%,rgba(99,102,241,0.5),transparent_45%),radial-gradient(circle_at_95%_100%,rgba(244,63,94,0.35),transparent_45%)]"
          aria-hidden="true"
        />
        <div className="relative max-w-xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-brand-100 ring-1 ring-white/15">
            <Heart className="size-3.5" aria-hidden="true" />
            LIFE MEMORY
          </span>
          <h2 className="mt-4 text-2xl font-bold sm:text-3xl">Every memory has a home.</h2>
          <p className="mt-2 text-sm text-slate-300">
            Your account is ready. Profile management, secure sessions and the memory API are live —
            so the next chapter can start right away.
          </p>
          <Link
            to="/profile"
            className="mt-6 inline-flex h-10 items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-100"
          >
            <UserRound className="size-4" aria-hidden="true" />
            Manage your profile
          </Link>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map(({ label, value, Icon }) => (
          <Card key={label} className="flex items-center gap-4 p-5">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
              <Icon className="size-5" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-xs font-medium tracking-wide text-slate-500 uppercase">
                {label}
              </span>
              <span className="mt-0.5 block truncate text-sm font-semibold text-slate-900">{value}</span>
            </span>
          </Card>
        ))}
      </div>

      <Card className="p-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Recent memories</h2>
            <p className="text-sm text-slate-500">The latest moments you have saved.</p>
          </div>
          <span className="rounded-full bg-surface-100 px-3 py-1 text-xs font-semibold text-slate-600">
            {memoryCount} total
          </span>
        </div>

        {memories === null ? (
          <p className="mt-6 text-sm text-slate-500">Loading memories…</p>
        ) : recent.length === 0 ? (
          <div className="mt-6 flex flex-col items-center rounded-xl border border-dashed border-slate-300 bg-surface-50 px-6 py-10 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-white text-brand-500 ring-1 ring-slate-200">
              <NotebookPen className="size-6" aria-hidden="true" />
            </span>
            <p className="mt-3 text-sm font-semibold text-slate-800">No memories yet</p>
            <p className="mt-1 max-w-sm text-sm text-slate-500">
              Your memories will appear here as soon as the capture screen ships. The API that
              stores them is already live.
            </p>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-slate-200">
            {recent.map((memory) => (
              <li key={memory.id} className="flex items-start gap-3 py-3.5">
                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent-50 text-accent-600">
                  <Heart className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">{memory.title}</p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                    {memory.date && (
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays className="size-3.5" aria-hidden="true" />
                        {dateFormatter.format(new Date(memory.date))}
                      </span>
                    )}
                    {memory.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="size-3.5" aria-hidden="true" />
                        {memory.location}
                      </span>
                    )}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
