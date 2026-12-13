import { useId } from 'react';

export function Input({ label, error, hint, icon: Icon, trailing, id, className = '', ...props }) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const messageId = `${inputId}-message`;

  return (
    <div className={className}>
      {label && (
        <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
          {label}
        </label>
      )}

      <div className="relative">
        {Icon && (
          <Icon
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
        )}
        <input
          id={inputId}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error || hint ? messageId : undefined}
          className={`h-11 w-full rounded-xl border bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-offset-0 disabled:bg-surface-100 disabled:text-slate-500 dark:bg-surface-50 dark:text-slate-100 dark:placeholder:text-slate-500 dark:disabled:bg-surface-100 ${
            Icon ? 'pl-10' : 'pl-3.5'
          } ${trailing ? 'pr-11' : 'pr-3.5'} ${
            error
              ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200 dark:border-rose-500/60 dark:focus:ring-rose-500/30'
              : 'border-slate-300 focus:border-brand-500 focus:ring-brand-200 dark:border-white/15 dark:focus:border-brand-400 dark:focus:ring-brand-500/30'
          }`}
          {...props}
        />
        {trailing && (
          <div className="absolute top-1/2 right-1.5 -translate-y-1/2">{trailing}</div>
        )}
      </div>

      {error ? (
        <p id={messageId} className="mt-1.5 text-sm text-rose-600 dark:text-rose-400">
          {error}
        </p>
      ) : (
        hint && (
          <p id={messageId} className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            {hint}
          </p>
        )
      )}
    </div>
  );
}
