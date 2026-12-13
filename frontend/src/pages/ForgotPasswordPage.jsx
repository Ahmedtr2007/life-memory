import { forgotPasswordSchema } from '@life-memory/shared';
import { ArrowLeft, Mail, Send } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthLayout } from '../components/AuthLayout.jsx';
import { Alert } from '../components/ui/Alert.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Input } from '../components/ui/Input.jsx';
import { useAuth } from '../context/AuthContext.jsx';

/** Step 1 of password recovery (LM-227). Always answers generically. */
export function ForgotPasswordPage() {
  const { requestPasswordReset } = useAuth();

  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Enter a valid email address');
      return;
    }

    setSubmitting(true);
    try {
      const data = await requestPasswordReset(parsed.data.email);
      setResult(data);
    } catch (requestError) {
      setResult({
        message:
          requestError.response?.data?.error ??
          'Could not send the reset email right now. Please try again in a moment.',
        failed: true,
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Tell us the email you signed up with and we will send a secure link."
      footer={
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-300"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to sign in
        </Link>
      }
    >
      {result ? (
        <div className="space-y-4">
          <Alert tone={result.failed ? 'error' : 'success'}>{result.message}</Alert>

          {result.devUrl && (
            <div className="rounded-xl border border-dashed border-brand-300 bg-brand-50/60 px-3.5 py-3 text-sm text-brand-800 dark:border-brand-500/40 dark:bg-brand-500/10 dark:text-brand-200">
              <p className="font-semibold">Development mail preview</p>
              <p className="mt-1 text-xs opacity-80">
                No mail transport is configured, so here is the link that would have been emailed.
              </p>
              <a className="mt-2 inline-block font-semibold underline break-all" href={result.devUrl}>
                {result.devUrl}
              </a>
            </div>
          )}

          <Button
            type="button"
            variant="secondary"
            className="w-full"
            onClick={() => setResult(null)}
          >
            Use a different email
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {error && <Alert tone="error">{error}</Alert>}

          <Input
            label="Email"
            type="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setError('');
            }}
            placeholder="you@example.com"
            autoComplete="email"
            icon={Mail}
            required
          />

          <Button type="submit" className="w-full" loading={submitting}>
            <Send className="size-4" aria-hidden="true" />
            Send reset link
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
