import {
  BarChart3,
  CalendarDays,
  Compass,
  LayoutDashboard,
  LogOut,
  Menu,
  NotebookPen,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Avatar } from './ui/Avatar.jsx';
import { Logo } from './ui/Logo.jsx';
import { ThemeToggle } from './ThemeToggle.jsx';

/**
 * Application navigation shell (LM-234).
 *
 * A persistent sidebar on large screens and an off-canvas drawer on phones and
 * tablets keep the same destinations available everywhere. Sections that land
 * in later sprints are already wired so the navigation never shifts again.
 */
const primaryNav = [
  { to: '/dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { to: '/memories', label: 'My Memories', Icon: NotebookPen },
  { to: '/timeline', label: 'Timeline', Icon: CalendarDays },
  { to: '/assistant', label: 'AI Assistant', Icon: Sparkles },
  { to: '/explore', label: 'Explore My Past', Icon: Compass },
  { to: '/statistics', label: 'Statistics', Icon: BarChart3 },
];

function navLinkClasses({ isActive }) {
  return `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
    isActive
      ? 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200'
      : 'text-slate-600 hover:bg-surface-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-surface-100 dark:hover:text-white'
  }`;
}

function NavItems({ onNavigate }) {
  return (
    <nav className="flex flex-col gap-1" aria-label="Main">
      {primaryNav.map(({ to, label, Icon }) => (
        <NavLink key={to} to={to} className={navLinkClasses} onClick={onNavigate}>
          <Icon className="size-[18px] shrink-0" aria-hidden="true" />
          {label}
        </NavLink>
      ))}
      <span className="my-2 h-px bg-slate-200/80 dark:bg-white/10" role="presentation" />
      <NavLink to="/settings" className={navLinkClasses} onClick={onNavigate}>
        <Settings className="size-[18px] shrink-0" aria-hidden="true" />
        Settings
      </NavLink>
    </nav>
  );
}

function UserCard({ onNavigate }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    onNavigate?.();
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-surface-50 p-3 dark:border-white/10 dark:bg-white/5">
      <Link to="/settings" onClick={onNavigate} className="flex min-w-0 items-center gap-2.5">
        <Avatar name={user?.displayName} email={user?.email} size="sm" />
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold text-slate-900 dark:text-white">
            {user?.displayName}
          </span>
          <span className="block truncate text-xs text-slate-500 dark:text-slate-400">
            {user?.email}
          </span>
        </span>
      </Link>
      <button
        type="button"
        onClick={handleLogout}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-surface-0 px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-surface-100 focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:outline-none dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
      >
        <LogOut className="size-4" aria-hidden="true" />
        Log out
      </button>
    </div>
  );
}

export function Layout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user } = useAuth();
  const location = useLocation();
  const closeButtonRef = useRef(null);

  // Close the drawer whenever the route changes.
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  // Lock background scrolling and support Escape while the drawer is open.
  useEffect(() => {
    if (!menuOpen) return undefined;

    const onKeyDown = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKeyDown);
    closeButtonRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  return (
    <div className="min-h-screen bg-surface-50">
      {/* Sidebar — large screens */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200/80 bg-surface-0 px-4 py-5 lg:flex dark:border-white/10">
        <Link to="/dashboard" className="px-2">
          <Logo />
        </Link>
        <div className="mt-8 flex-1 overflow-y-auto">
          <NavItems />
        </div>
        <div className="mt-4 space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-medium tracking-wide text-slate-400 uppercase dark:text-slate-500">
              Appearance
            </span>
            <ThemeToggle />
          </div>
          <UserCard />
        </div>
      </aside>

      <div className="lg:pl-64">
        {/* Top bar */}
        <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-surface-0/85 backdrop-blur dark:border-white/10">
          <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={menuOpen}
              className="inline-flex size-10 items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-surface-100 hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:outline-none lg:hidden dark:text-slate-300 dark:hover:bg-surface-100 dark:hover:text-white"
            >
              <Menu className="size-5" aria-hidden="true" />
            </button>

            <Link to="/dashboard" className="lg:hidden">
              <Logo compact />
            </Link>
            <span className="hidden text-sm font-medium text-slate-500 lg:block dark:text-slate-400">
              Your memory space
            </span>

            <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
              <ThemeToggle className="lg:hidden" />
              <Link
                to="/settings"
                aria-label="Open settings"
                className="flex items-center gap-2 rounded-full py-1 pr-1 pl-1 transition-colors hover:bg-surface-100 sm:pr-3 dark:hover:bg-surface-100"
              >
                <Avatar name={user?.displayName} email={user?.email} size="sm" />
                <span className="hidden max-w-36 truncate text-sm font-medium text-slate-700 sm:block dark:text-slate-200">
                  {user?.displayName}
                </span>
              </Link>
              <LogoutButton />
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
          <Outlet />
        </main>
      </div>

      {/* Off-canvas drawer — phones and tablets */}
      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMenuOpen(false)}
            className="absolute inset-0 h-full w-full bg-slate-950/50 backdrop-blur-sm"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Navigation"
            className="relative flex h-full w-[min(19rem,85vw)] flex-col bg-surface-0 px-4 py-5 shadow-lift"
          >
            <div className="flex items-center justify-between">
              <Link to="/dashboard" onClick={() => setMenuOpen(false)}>
                <Logo />
              </Link>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close navigation menu"
                className="inline-flex size-10 items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-surface-100 focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:outline-none dark:text-slate-300 dark:hover:bg-surface-100"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-6 flex-1 overflow-y-auto">
              <NavItems onNavigate={() => setMenuOpen(false)} />
            </div>

            <div className="mt-4">
              <UserCard onNavigate={() => setMenuOpen(false)} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function LogoutButton() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  return (
    <button
      type="button"
      onClick={() => {
        logout();
        navigate('/login', { replace: true });
      }}
      aria-label="Log out"
      className="inline-flex h-10 items-center gap-2 rounded-xl px-2 text-sm font-medium text-slate-600 transition-colors hover:bg-surface-100 hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:outline-none sm:px-3 dark:text-slate-300 dark:hover:bg-surface-100 dark:hover:text-white"
    >
      <LogOut className="size-4" aria-hidden="true" />
      <span className="hidden sm:inline">Log out</span>
    </button>
  );
}
