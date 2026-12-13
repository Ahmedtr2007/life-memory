import { CheckCircle2, Loader2, MailWarning } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AuthLayout } from '../components/AuthLayout.jsx';
import { Alert } from '../components/ui/Alert.jsx';
import { Button } from '../components/ui/Button.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { apiErrorMessage } from '../lib/api.js';

/** Landing page for the emailed verification link (LM-227). */
export function VerifyEmailPage() {
  const { user, verifyEmail } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';

  const [status, setStatus] = useState(token ? 'verifying' : 'invalid');
  const [error, setError] = useState('');
  const started = useRef(false);

  useEffect(() => {
    if (!token || started.current) return;
    started.current = true;

    // No cleanup flag here: in development React StrictMode mounts twice and the
    // guard above intentionally keeps a single request. Dropping the result on
    // the first cleanup would leave the page stuck on "verifying" forever.
    verifyEmail(token)
      .then(() => setStatus('verified'))
      .catch((verifyError) => {
        setError(
          apiErrorMessage(
            verifyError,
            'We could not verify this link. It may have expired or already been used.',
          ),
        );
        setStatus('error');
      });
  }, [token, verifyEmail]);

  const footer = user ? (
    <Link to="/dashboard" className="font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-300">
      Go to your dashboard
    </Link>
  ) : (
    <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-300">
      Continue to sign in
    </Link>
  );

  const failed = status === 'error' || status === 'invalid';

  return (
    <AuthLayout
      title={
        status === 'verified' ? 'Email confirmed' : failed ? 'Link not valid' : 'Confirming your email'
      }
      subtitle={
        status === 'verified'
          ? 'Thank you — your account now has a verified address.'
          : failed
            ? 'This verification link cannot be used.'
            : 'One moment while we check your link.'
      }
      footer={footer}
    >
      {status === 'verifying' && (
        <div className="flex items-center gap-3 rounded-xl bg-surface-50 px-4 py-5 text-sm text-slate-600 dark:bg-white/5 dark:text-slate-300">
          <Loader2 className="size-5 animate-spin text-brand-600 dark:text-brand-300" aria-hidden="true" />
          Verifying your link…
        </div>
      )}

      {status === 'verified' && (
        <div className="space-y-4">
          <Alert tone="success">
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="size-4" aria-hidden="true" />
              Your email address is verified.
            </span>
          </Alert>
          <Button type="button" className="w-full" onClick={() => navigate(user ? '/dashboard' : '/login')}>
            Continue
          </Button>
        </div>
      )}

      {failed && (
        <div className="space-y-4">
          <Alert tone="error">
            <span className="inline-flex items-start gap-2">
              <MailWarning className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              {status === 'invalid'
                ? 'This link is missing its verification token.'
                : error}
            </span>
          </Alert>
          {user && !user.emailVerified && (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              You can request a new link from the banner on your dashboard.
            </p>
          )}
        </div>
      )}
    </AuthLayout>
  );
}
