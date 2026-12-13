import { oneTimeTokenSchema, resetPasswordSchema } from '@life-memory/shared';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AuthLayout } from '../components/AuthLayout.jsx';
import { Alert } from '../components/ui/Alert.jsx';
import { Button } from '../components/ui/Button.jsx';
import { PasswordInput } from '../components/ui/PasswordInput.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { apiErrorMessage } from '../lib/api.js';

/** Step 2 of password recovery: choose a new password from the emailed link. */
export function ResetPasswordPage() {
  const { resetPassword } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';

  const [form, setForm] = useState({ password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  function update(field) {
    return (event) => {
      const { value } = event.target;
      setForm((current) => ({ ...current, [field]: value }));
      setErrors((current) => ({ ...current, [field]: undefined }));
      setServerError('');
    };
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError('');

    const nextErrors = {};
    const parsed = resetPasswordSchema.safeParse({ token, password: form.password });
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        nextErrors[issue.path[0] ?? 'form'] = issue.message;
      }
    }
    if (form.password !== form.confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      await resetPassword(parsed.data);
      setDone(true);
      window.setTimeout(() => navigate('/dashboard', { replace: true }), 1200);
    } catch (error) {
      setServerError(
        apiErrorMessage(error, 'Could not reset your password. Request a new link.'),
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (!oneTimeTokenSchema.safeParse(token).success) {
    return (
      <AuthLayout
        title="Link not valid"
        subtitle="This password reset link is invalid or incomplete."
        footer={
          <Link
            to="/forgot-password"
            className="inline-flex items-center gap-1.5 font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-300"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Request a new link
          </Link>
        }
      >
        <Alert tone="error">
          Reset links can only be used once. Ask for a fresh one and try again.
        </Alert>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title={done ? 'Password updated' : 'Choose a new password'}
      subtitle={
        done
          ? 'You are signed in again and every other session has been signed out.'
          : 'Pick something long and unique. All other sessions will be signed out.'
      }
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
      {done ? (
        <Alert tone="success">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="size-4" aria-hidden="true" />
            Redirecting you to your dashboard…
          </span>
        </Alert>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {serverError && <Alert tone="error">{serverError}</Alert>}

          <PasswordInput
            label="New password"
            value={form.password}
            onChange={update('password')}
            error={errors.password}
            hint="At least 8 characters."
            autoComplete="new-password"
            required
          />

          <PasswordInput
            label="Confirm new password"
            value={form.confirmPassword}
            onChange={update('confirmPassword')}
            error={errors.confirmPassword}
            autoComplete="new-password"
            required
          />

          <Button type="submit" className="w-full" loading={submitting}>
            Save new password
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
