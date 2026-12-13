import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  Check,
  Compass,
  Heart,
  MapPin,
  NotebookPen,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { ThemeToggle } from '../components/ThemeToggle.jsx';
import { Logo } from '../components/ui/Logo.jsx';
import { useAuth } from '../context/AuthContext.jsx';

/**
 * Public landing page (LM-233).
 * Introduces the product, its core promises and the two ways in (sign up / in).
 */
const features = [
  {
    Icon: NotebookPen,
    title: 'Capture every moment',
    text: 'Photos, notes, places and dates in one calm place — with categories and tags that keep your story organised.',
  },
  {
    Icon: CalendarDays,
    title: 'A living timeline',
    text: 'Scroll through your weeks, months and years. Relive “on this day” moments without digging through albums.',
  },
  {
    Icon: Sparkles,
    title: 'An assistant that remembers',
    text: 'Ask natural questions like “when did we first visit the coast?” and get answers grounded in your own memories.',
  },
  {
    Icon: Compass,
    title: 'Explore your past',
    text: 'Search by keyword, date, place or feeling and rediscover the chapters you had almost forgotten.',
  },
  {
    Icon: BarChart3,
    title: 'See the bigger picture',
    text: 'Gentle statistics about the people, places and themes that shape your story over time.',
  },
  {
    Icon: ShieldCheck,
    title: 'Private by design',
    text: 'Your memories belong to you. Accounts are isolated, sessions are secure, and nothing is shared by default.',
  },
];

const steps = [
  {
    title: 'Create your account',
    text: 'One email, one password. Confirm your address and your private space is ready.',
  },
  {
    title: 'Save what matters',
    text: 'Add memories in seconds — a sentence, a photo, a location, a date. Little and often is enough.',
  },
  {
    title: 'Revisit and reflect',
    text: 'Follow the timeline, ask the assistant, or let “on this day” bring the past back to you.',
  },
];

const mockMemories = [
  { title: 'Sunrise at the coast', date: '12 Aug', place: 'Essaouira', tone: 'from-amber-400/90 to-rose-500/90' },
  { title: 'First day in the new flat', date: '03 Sep', place: 'Casablanca', tone: 'from-brand-400/90 to-brand-700/90' },
  { title: 'Dinner with the whole family', date: '21 Dec', place: 'Home', tone: 'from-emerald-400/90 to-teal-600/90' },
];

export function LandingPage() {
  const { user } = useAuth();
  const primaryTo = user ? '/dashboard' : '/register';
  const primaryLabel = user ? 'Go to your dashboard' : 'Create your free account';

  return (
    <div className="min-h-screen bg-surface-50">
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-surface-50/85 backdrop-blur dark:border-white/10">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:h-20 sm:px-6 lg:px-8">
          <Link to="/" aria-label="LIFE MEMORY home">
            <Logo />
          </Link>

          <nav className="ml-8 hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex dark:text-slate-300">
            <a className="transition-colors hover:text-slate-900 dark:hover:text-white" href="#features">
              Features
            </a>
            <a className="transition-colors hover:text-slate-900 dark:hover:text-white" href="#how-it-works">
              How it works
            </a>
          </nav>

          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            <ThemeToggle />
            {!user && (
              <Link
                to="/login"
                className="hidden rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-surface-100 sm:block dark:text-slate-200 dark:hover:bg-white/10"
              >
                Sign in
              </Link>
            )}
            <Link
              to={primaryTo}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700 sm:h-11 sm:px-4"
            >
              {user ? 'Dashboard' : 'Get started'}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_10%,rgba(99,102,241,0.14),transparent_45%),radial-gradient(circle_at_90%_20%,rgba(244,63,94,0.12),transparent_40%)] dark:bg-[radial-gradient(circle_at_15%_10%,rgba(99,102,241,0.22),transparent_45%),radial-gradient(circle_at_90%_20%,rgba(244,63,94,0.16),transparent_40%)]"
            aria-hidden="true"
          />
          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pt-12 pb-16 sm:px-6 sm:pt-16 sm:pb-20 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:px-8 lg:pt-24 lg:pb-28">
            <div className="text-center lg:text-left">
              <span className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 ring-1 ring-brand-200 dark:bg-brand-500/10 dark:text-brand-200 dark:ring-brand-500/30">
                <Heart className="size-3.5" aria-hidden="true" />
                Your life, remembered
              </span>

              <h1 className="mt-5 text-4xl leading-[1.08] font-bold text-slate-900 sm:text-5xl lg:text-6xl dark:text-white">
                Every memory
                <span className="block bg-gradient-to-r from-brand-600 via-brand-500 to-accent-500 bg-clip-text text-transparent">
                  has a home.
                </span>
              </h1>

              <p className="mx-auto mt-5 max-w-xl text-base text-slate-600 sm:text-lg lg:mx-0 dark:text-slate-300">
                LIFE MEMORY is a private journal for the moments that make you who you are.
                Capture them, follow them through time, and let your own story surprise you again.
              </p>

              <div className="mt-8 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-center lg:justify-start">
                <Link
                  to={primaryTo}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-brand-600 px-6 text-base font-semibold text-white shadow-sm transition-colors hover:bg-brand-700"
                >
                  {primaryLabel}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
                <Link
                  to={user ? '/timeline' : '/login'}
                  className="inline-flex h-12 items-center justify-center rounded-xl border border-slate-300 bg-surface-0 px-6 text-base font-semibold text-slate-700 transition-colors hover:bg-surface-100 dark:border-white/15 dark:text-slate-200 dark:hover:bg-white/5"
                >
                  {user ? 'Open the timeline' : 'I already have an account'}
                </Link>
              </div>

              <ul className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm text-slate-500 lg:justify-start dark:text-slate-400">
                {['Free while in beta', 'Private by default', 'No ads, ever'].map((item) => (
                  <li key={item} className="inline-flex items-center gap-1.5">
                    <Check className="size-4 text-emerald-500" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            {/* Memory preview card */}
            <div className="relative mx-auto w-full max-w-md lg:max-w-none">
              <div
                className="absolute -inset-6 rounded-[2rem] bg-gradient-to-br from-brand-500/20 via-transparent to-accent-500/20 blur-2xl"
                aria-hidden="true"
              />
              <div className="relative rounded-card bg-surface-0 p-4 shadow-lift ring-1 ring-slate-200/70 sm:p-5 dark:ring-white/10">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-accent-500 text-white">
                      <Heart className="size-5" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">This week</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">3 new memories</p>
                    </div>
                  </div>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/30">
                    Saved
                  </span>
                </div>

                <div className="mt-4 space-y-2.5">
                  {mockMemories.map((memory) => (
                    <div
                      key={memory.title}
                      className="flex items-center gap-3 rounded-xl border border-slate-200/70 bg-surface-50 p-3 dark:border-white/10"
                    >
                      <span className={`size-11 shrink-0 rounded-lg bg-gradient-to-br ${memory.tone}`} aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                          {memory.title}
                        </p>
                        <p className="mt-0.5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <span className="inline-flex items-center gap-1">
                            <CalendarDays className="size-3.5" aria-hidden="true" />
                            {memory.date}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="size-3.5" aria-hidden="true" />
                            {memory.place}
                          </span>
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-950 px-3.5 py-3 text-white">
                  <span className="inline-flex items-center gap-2 text-xs font-medium text-slate-300">
                    <Sparkles className="size-4 text-brand-300" aria-hidden="true" />
                    “When did we first go to the coast?”
                  </span>
                  <ArrowRight className="size-4 text-slate-400" aria-hidden="true" />
                </div>
              </div>

              <div
                className="absolute -top-5 -right-2 hidden rotate-3 rounded-xl bg-surface-0 px-3 py-2 text-xs font-semibold text-slate-700 shadow-card ring-1 ring-slate-200/70 sm:block dark:text-slate-200 dark:ring-white/10"
                aria-hidden="true"
              >
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="size-3.5 text-brand-500" />
                  On this day, 2019
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="mx-auto max-w-6xl scroll-mt-24 px-4 pb-16 sm:px-6 sm:pb-20 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold tracking-wide text-brand-600 uppercase dark:text-brand-300">
              Built for a lifetime
            </p>
            <h2 className="mt-2 text-3xl font-bold text-slate-900 sm:text-4xl dark:text-white">
              A journal that grows with your story
            </h2>
            <p className="mt-3 text-slate-600 dark:text-slate-400">
              Not another camera roll. A thoughtful place to keep the context, the people and the
              feelings around the moments that matter.
            </p>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(({ Icon, title, text }) => (
              <article
                key={title}
                className="rounded-card bg-surface-0 p-5 shadow-card ring-1 ring-slate-200/70 transition-transform duration-200 hover:-translate-y-0.5 sm:p-6 dark:ring-white/10"
              >
                <span className="flex size-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{text}</p>
              </article>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="scroll-mt-24 border-y border-slate-200/70 bg-surface-0/60 dark:border-white/10">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-bold text-slate-900 sm:text-4xl dark:text-white">
                Three steps, then a lifetime of remembering
              </h2>
              <p className="mt-3 text-slate-600 dark:text-slate-400">
                No complex setup. Start with one memory today.
              </p>
            </div>

            <ol className="mt-10 grid gap-4 sm:grid-cols-3">
              {steps.map((step, index) => (
                <li key={step.title} className="relative rounded-card bg-surface-0 p-6 ring-1 ring-slate-200/70 dark:ring-white/10">
                  <span className="inline-flex size-9 items-center justify-center rounded-full bg-brand-600 text-sm font-bold text-white">
                    {index + 1}
                  </span>
                  <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">{step.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Closing CTA */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="relative overflow-hidden rounded-card bg-slate-950 px-6 py-12 text-center shadow-lift sm:px-10 sm:py-16">
            <div
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_0%,rgba(99,102,241,0.55),transparent_45%),radial-gradient(circle_at_90%_100%,rgba(244,63,94,0.4),transparent_45%)]"
              aria-hidden="true"
            />
            <div className="relative mx-auto max-w-2xl">
              <h2 className="text-3xl font-bold text-white sm:text-4xl">Your story is already worth keeping.</h2>
              <p className="mt-3 text-slate-300">
                Start with a single moment today. Your future self will thank you.
              </p>
              <Link
                to={primaryTo}
                className="mt-7 inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-white px-6 text-base font-semibold text-slate-900 transition-colors hover:bg-slate-100"
              >
                {primaryLabel}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200/70 dark:border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-4 py-8 text-sm text-slate-500 sm:flex-row sm:justify-between sm:px-6 lg:px-8 dark:text-slate-400">
          <Logo />
          <p>© {new Date().getFullYear()} LIFE MEMORY. Your memories stay yours.</p>
          <nav className="flex items-center gap-5" aria-label="Footer">
            <a className="transition-colors hover:text-slate-900 dark:hover:text-white" href="#features">
              Features
            </a>
            <Link className="transition-colors hover:text-slate-900 dark:hover:text-white" to="/login">
              Sign in
            </Link>
            <Link className="transition-colors hover:text-slate-900 dark:hover:text-white" to="/register">
              Create account
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
