import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

const tones = {
  info: {
    wrapper: 'bg-brand-50 text-brand-800 ring-brand-200 dark:bg-brand-500/10 dark:text-brand-200 dark:ring-brand-500/30',
    Icon: Info,
  },
  success: {
    wrapper:
      'bg-emerald-50 text-emerald-800 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-200 dark:ring-emerald-500/30',
    Icon: CheckCircle2,
  },
  error: {
    wrapper:
      'bg-rose-50 text-rose-800 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-200 dark:ring-rose-500/30',
    Icon: AlertCircle,
  },
};

export function Alert({ tone = 'info', children, className = '' }) {
  const { wrapper, Icon } = tones[tone] ?? tones.info;

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-2.5 rounded-xl px-3.5 py-3 text-sm ring-1 ${wrapper} ${className}`}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}
