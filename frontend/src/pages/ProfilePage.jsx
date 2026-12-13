import { changePasswordSchema, updateProfileSchema } from '@life-memory/shared';
import { AlertTriangle, KeyRound, Mail, ShieldCheck, Trash2, UserRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert } from '../components/ui/Alert.jsx';
import { Avatar } from '../components/ui/Avatar.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Input } from '../components/ui/Input.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export function ProfilePage() {
  const { user, updateProfile, changePassword, deleteAccount } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState({
    displayName: user?.displayName ?? '',
    email: user?.email ?? '',
  });
  const [profileErrors, setProfileErrors] = useState({});
  const [profileFeedback, setProfileFeedback] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordErrors, setPasswordErrors] = useState({});
  const [passwordFeedback, setPasswordFeedback] = useState(null);
  const [savingPassword, setSavingPassword] = useState(false);

  const [deletePassword, setDeletePassword] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);

  // Keep the form in sync when the user record changes (e.g. after saving).
  useEffect(() => {
    setProfile({ displayName: user?.displayName ?? '', email: user?.email ?? '' });
  }, [user]);

  function updateProfileField(field) {
    return (event) => {
      const { value } = event.target;
      setProfile((current) => ({ ...current, [field]: value }));
      setProfileErrors((current) => ({ ...current, [field]: undefined }));
      setProfileFeedback(null);
    };
  }

  async function handleProfileSubmit(event) {
    event.preventDefault();
    setProfileFeedback(null);

    const payload = {
      displayName: profile.displayName.trim(),
      email: profile.email,
    };

    const result = updateProfileSchema.safeParse(payload);
    if (!result.success) {
      const nextErrors = {};
      for (const issue of result.error.issues) {
        nextErrors[issue.path[0] ?? 'form'] = issue.message;
      }
      setProfileErrors(nextErrors);
      return;
    }

    setSavingProfile(true);
    try {
      const { verification } = await updateProfile(result.data);
      setProfileFeedback({
        tone: 'success',
        message:
          verification?.sent
            ? 'Profile updated. We sent a verification link to your new email address.'
            : 'Your profile has been updated.',
      });
    } catch (error) {
      setProfileFeedback({
        tone: 'error',
        message: error.response?.data?.error ?? 'Could not update your profile. Please try again.',
      });
    } finally {
      setSavingProfile(false);
    }
  }

  function updatePasswordField(field) {
    return (event) => {
      const { value } = event.target;
      setPasswords((current) => ({ ...current, [field]: value }));
      setPasswordErrors((current) => ({ ...current, [field]: undefined }));
      setPasswordFeedback(null);
    };
  }

  async function handlePasswordSubmit(event) {
    event.preventDefault();
    setPasswordFeedback(null);

    const nextErrors = {};
    const result = changePasswordSchema.safeParse({
      currentPassword: passwords.currentPassword,
      newPassword: passwords.newPassword,
    });
    if (!result.success) {
      for (const issue of result.error.issues) {
        nextErrors[issue.path[0] ?? 'form'] = issue.message;
      }
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match';
    }

    if (Object.keys(nextErrors).length > 0) {
      setPasswordErrors(nextErrors);
      return;
    }

    setSavingPassword(true);
    try {
      await changePassword(result.data);
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPasswordFeedback({ tone: 'success', message: 'Your password has been changed.' });
    } catch (error) {
      setPasswordFeedback({
        tone: 'error',
        message: error.response?.data?.error ?? 'Could not change your password. Please try again.',
      });
    } finally {
      setSavingPassword(false);
    }
  }

  async function handleDelete(event) {
    event.preventDefault();
    setDeleteError('');

    if (!deletePassword) {
      setDeleteError('Enter your password to confirm.');
      return;
    }
    if (!confirmDelete) {
      setDeleteError('Please confirm that you understand this action.');
      return;
    }

    setDeleting(true);
    try {
      await deleteAccount(deletePassword);
      navigate('/login', { replace: true });
    } catch (error) {
      setDeleteError(error.response?.data?.error ?? 'Could not delete your account. Please try again.');
      setDeleting(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Profile &amp; settings</h1>
        <p className="mt-2 text-slate-500 dark:text-slate-400">
          Manage your details, your password and your account.
        </p>
      </header>

      <Card className="p-6 sm:p-8">
        <div className="flex items-center gap-4">
          <Avatar name={user?.displayName} email={user?.email} size="lg" />
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold text-slate-900 dark:text-white">
              {user?.displayName}
            </p>
            <p className="truncate text-sm text-slate-500 dark:text-slate-400">{user?.email}</p>
          </div>
        </div>

        <form onSubmit={handleProfileSubmit} className="mt-6 space-y-4" noValidate>
          <div className="flex items-center gap-2">
            <UserRound className="size-4 text-brand-600" aria-hidden="true" />
            <h2 className="text-sm font-semibold tracking-wide text-slate-700 uppercase dark:text-slate-200">
              Personal details
            </h2>
          </div>

          {profileFeedback && <Alert tone={profileFeedback.tone}>{profileFeedback.message}</Alert>}

          <Input
            label="Display name"
            value={profile.displayName}
            onChange={updateProfileField('displayName')}
            error={profileErrors.displayName}
            autoComplete="name"
            icon={UserRound}
          />
          <Input
            label="Email"
            type="email"
            value={profile.email}
            onChange={updateProfileField('email')}
            error={profileErrors.email}
            autoComplete="email"
            icon={Mail}
          />

          <div className="flex justify-end">
            <Button type="submit" loading={savingProfile}>
              Save changes
            </Button>
          </div>
        </form>
      </Card>

      <Card className="p-6 sm:p-8">
        <div className="flex items-center gap-2">
          <KeyRound className="size-4 text-brand-600" aria-hidden="true" />
          <h2 className="text-sm font-semibold tracking-wide text-slate-700 uppercase dark:text-slate-200">
            Password
          </h2>
        </div>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Changing your password signs out every other session.
        </p>

        <form onSubmit={handlePasswordSubmit} className="mt-5 space-y-4" noValidate>
          {passwordFeedback && <Alert tone={passwordFeedback.tone}>{passwordFeedback.message}</Alert>}

          <Input
            label="Current password"
            type="password"
            value={passwords.currentPassword}
            onChange={updatePasswordField('currentPassword')}
            error={passwordErrors.currentPassword}
            autoComplete="current-password"
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="New password"
              type="password"
              value={passwords.newPassword}
              onChange={updatePasswordField('newPassword')}
              error={passwordErrors.newPassword}
              autoComplete="new-password"
              hint="At least 8 characters."
            />
            <Input
              label="Confirm new password"
              type="password"
              value={passwords.confirmPassword}
              onChange={updatePasswordField('confirmPassword')}
              error={passwordErrors.confirmPassword}
              autoComplete="new-password"
            />
          </div>

          <div className="flex justify-end">
            <Button type="submit" variant="secondary" loading={savingPassword}>
              Update password
            </Button>
          </div>
        </form>
      </Card>

      <Card className="p-6 ring-rose-200 sm:p-8 dark:ring-rose-500/30">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300">
            <AlertTriangle className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Delete account</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Permanently delete your account and every memory attached to it. This cannot be undone.
            </p>
          </div>
        </div>

        <form onSubmit={handleDelete} className="mt-5 space-y-4" noValidate>
          {deleteError && <Alert tone="error">{deleteError}</Alert>}

          <Input
            label="Confirm with your password"
            type="password"
            value={deletePassword}
            onChange={(event) => {
              setDeletePassword(event.target.value);
              setDeleteError('');
            }}
            autoComplete="current-password"
            icon={ShieldCheck}
          />

          <label className="flex items-start gap-2.5 text-sm text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={confirmDelete}
              onChange={(event) => {
                setConfirmDelete(event.target.checked);
                setDeleteError('');
              }}
              className="mt-0.5 size-4 rounded border-slate-300 text-rose-600 focus:ring-rose-500 dark:border-white/20 dark:bg-white/5"
            />
            I understand that my account and all my memories will be permanently deleted.
          </label>

          <div className="flex justify-end">
            <Button
              type="submit"
              variant="danger"
              loading={deleting}
              disabled={!deletePassword || !confirmDelete}
            >
              <Trash2 className="size-4" aria-hidden="true" />
              Delete my account
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
