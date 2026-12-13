import { Eye, EyeOff, Lock } from 'lucide-react';
import { useState } from 'react';
import { Input } from './Input.jsx';

/**
 * Password field with a show/hide toggle so users can check what they typed.
 * Everything else is forwarded to Input (label, error, autoComplete, ...).
 */
export function PasswordInput({ icon = Lock, ...props }) {
  const [visible, setVisible] = useState(false);

  return (
    <Input
      {...props}
      type={visible ? 'text' : 'password'}
      icon={icon}
      trailing={
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          className="flex size-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-surface-100 hover:text-slate-600 focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:outline-none dark:hover:bg-white/10 dark:hover:text-slate-200"
        >
          {visible ? (
            <EyeOff className="size-4" aria-hidden="true" />
          ) : (
            <Eye className="size-4" aria-hidden="true" />
          )}
        </button>
      }
    />
  );
}
