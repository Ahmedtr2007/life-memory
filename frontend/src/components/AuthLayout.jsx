import { ThemeToggle } from './ThemeToggle.jsx';
import { Logo } from './ui/Logo.jsx';

export function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <main className="relative min-h-screen overflow-hidden bg-surface-50">
      {/* Soft ambient glow behind the page */}
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(99,102,241,0.16),transparent_45%),radial-gradient(circle_at_bottom_right,rgba(244,63,94,0.13),transparent_45%)] dark:bg-[radial-gradient(circle_at_top_left,rgba(99,102,241,0.2),transparent_45%),radial-gradient(circle_at_bottom_right,rgba(244,63,94,0.16),transparent_45%)]"
        aria-hidden="true"
      />

      <div className="absolute top-4 right-4 z-10 sm:top-6 sm:right-6">
        <ThemeToggle />
      </div>

      <div className="relative mx-auto flex min-h-screen w-full max-w-6xl items-center justify-center px-4 py-10 sm:px-8 lg:py-14">
        <div className="w-full max-w-xl text-center">
          <div className="flex justify-center">
            <Logo />
          </div>

          <h1 className="mt-8 text-3xl font-bold text-slate-900 sm:text-4xl dark:text-white">{title}</h1>
          <p className="mx-auto mt-3 max-w-sm text-slate-500 dark:text-slate-400">{subtitle}</p>

          <div className="mt-8 rounded-card bg-surface-0/90 p-5 text-left shadow-lift ring-1 ring-slate-200/70 backdrop-blur sm:p-8 dark:ring-white/10">
            {children}
          </div>

          {footer && <div className="mt-6 text-sm text-slate-500 dark:text-slate-400">{footer}</div>}
        </div>
      </div>
    </main>
  );
}
