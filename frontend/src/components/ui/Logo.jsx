import { Heart } from 'lucide-react';

export function Logo({ compact = false, light = false }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-accent-500 text-white shadow-sm">
        <Heart className="size-5" aria-hidden="true" />
      </span>
      {!compact && (
        <span className={`text-lg font-bold tracking-tight ${light ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
          LIFE <span className={light ? 'text-brand-300' : 'text-brand-600 dark:text-brand-300'}>MEMORY</span>
        </span>
      )}
    </span>
  );
}
