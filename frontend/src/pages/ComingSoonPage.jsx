import { ArrowRight, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card } from '../components/ui/Card.jsx';

/**
 * Placeholder for navigation destinations whose screens ship in a later sprint
 * (My Memories, Timeline, AI Assistant, Explore, Statistics). Keeping real
 * routes here means the navigation shell (LM-234) never points at a 404.
 */
export function ComingSoonPage({ title, description, Icon = Sparkles, items = [], actions = [] }) {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <p className="text-sm font-medium text-brand-600 dark:text-brand-300">Coming soon</p>
        <h1 className="mt-1 text-3xl font-bold text-slate-900 dark:text-white">{title}</h1>
        <p className="mt-2 text-slate-500 dark:text-slate-400">{description}</p>
      </header>

      <Card className="p-6 sm:p-8">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300">
          <Icon className="size-6" aria-hidden="true" />
        </span>
        <h2 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">
          This space is already reserved
        </h2>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
          The navigation is live, so nothing will move around when this section ships. Here is what
          it will include:
        </p>

        <ul className="mt-5 space-y-2.5">
          {items.map((item) => (
            <li
              key={item}
              className="flex items-start gap-2.5 rounded-xl bg-surface-50 px-3.5 py-2.5 text-sm text-slate-700 dark:bg-white/5 dark:text-slate-200"
            >
              <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-brand-500" aria-hidden="true" />
              {item}
            </li>
          ))}
        </ul>

        <div className="mt-6 flex flex-wrap items-center gap-5">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-300"
          >
            Back to your dashboard
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
          {actions.map(({ to, label }) => (
            <Link
              key={to}
              to={to}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-300"
            >
              {label}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          ))}
        </div>
      </Card>
    </div>
  );
}
