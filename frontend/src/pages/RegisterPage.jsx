import { registerSchema } from '@life-memory/shared';
import { Mail, UserRound } from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../components/AuthLayout.jsx';
import { Alert } from '../components/ui/Alert.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Input } from '../components/ui/Input.jsx';
import { PasswordInput } from '../components/ui/PasswordInput.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const initialForm = { displayName: '', email: '', password: '', confirmPassword: '' };

export function RegisterPage() {
  const { user, register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  function update(field) {
    return (event) => {
      const { value } = event.target;
      setForm((current) => ({ ...current, [field]: value }));
      setErrors((current) => ({ ...current, [field]: undefined }));
    };
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError('');

    const payload = {
      email: form.email,
      password: form.password,
      ...(form.displayName.trim() ? { displayName: form.displayName.trim() } : {}),
    };

    const nextErrors = {};
    const result = registerSchema.safeParse(payload);
    if (!result.success) {
      for (const issue of result.error.issues) {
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
      await register(payload);
      navigate('/dashboard', { replace: true });
    } catch (error) {
      setServerError(error.response?.data?.error ?? 'Could not create your account. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start collecting the moments that make up your story."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-700">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {serverError && <Alert tone="error">{serverError}</Alert>}

        <Input
          label="Name"
          type="text"
          value={form.displayName}
          onChange={update('displayName')}
          error={errors.displayName}
          placeholder="Your name"
          autoComplete="name"
          icon={UserRound}
        />

        <Input
          label="Email"
          type="email"
          value={form.email}
          onChange={update('email')}
          error={errors.email}
          placeholder="you@example.com"
          autoComplete="email"
          icon={Mail}
          required
        />

        <PasswordInput
          label="Password"
          value={form.password}
          onChange={update('password')}
          error={errors.password}
          placeholder="At least 8 characters"
          autoComplete="new-password"
          required
        />

        <PasswordInput
          label="Confirm password"
          value={form.confirmPassword}
          onChange={update('confirmPassword')}
          error={errors.confirmPassword}
          placeholder="Repeat your password"
          autoComplete="new-password"
          required
        />

        <Button type="submit" className="w-full" loading={submitting}>
          Create account
        </Button>
      </form>
    </AuthLayout>
  );
}
