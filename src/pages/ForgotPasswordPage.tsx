import { useState } from 'react';
import {
  Mail,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
  KeyRound,
  Eye,
  EyeOff,
  Loader2,
} from 'lucide-react';
import { Link } from '@/router';
import { Logo } from '@/components/Navbar';
import { api, getFriendlyErrorMessage } from '@/services/api';

type Mode = 'request' | 'reset';

export default function ForgotPasswordPage() {
  const [mode, setMode] = useState<Mode>('request');

  const [email, setEmail] = useState('');
  const [requestError, setRequestError] = useState('');
  const [requestLoading, setRequestLoading] = useState(false);
  const [sentMessage, setSentMessage] = useState('');

  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [resetError, setResetError] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetSuccessMessage, setResetSuccessMessage] = useState('');

  const handleRequestSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!email.trim()) {
      setRequestError('Email is required.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setRequestError('Enter a valid email address.');
      return;
    }
    setRequestError('');
    setRequestLoading(true);
    try {
      const res = await api.auth.forgotPassword(email.trim());
      setSentMessage(res.message);
    } catch (err) {
      setRequestError(getFriendlyErrorMessage(err, 'Unable to process password reset request.'));
    } finally {
      setRequestLoading(false);
    }
  };

  const handleResetSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!token.trim() || token.trim().length < 16) {
      setResetError('Enter a valid password reset token.');
      return;
    }
    if (!newPassword || newPassword.length < 8 || !/\d/.test(newPassword)) {
      setResetError('New password must be at least 8 characters and include at least one number.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setResetError('Passwords do not match.');
      return;
    }

    setResetError('');
    setResetLoading(true);
    try {
      const res = await api.auth.resetPassword({
        token: token.trim(),
        newPassword,
      });
      setResetSuccessMessage(res.message);
    } catch (err) {
      setResetError(getFriendlyErrorMessage(err, 'Unable to reset password.'));
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12 sm:px-8">
      <div className="w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>
        <div className="rounded-2xl border border-neutral-200 bg-white p-8 shadow-soft sm:p-10">
          <Link
            to="/login"
            className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-neutral-600 transition-colors hover:text-primary-700"
          >
            <ArrowLeft size={16} />
            Back to sign in
          </Link>

          <div className="mb-6 grid grid-cols-2 gap-2 rounded-xl bg-neutral-100 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('request');
                setResetError('');
              }}
              className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                mode === 'request'
                  ? 'bg-white text-primary-800 shadow-soft'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              Request Reset
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('reset');
                setRequestError('');
              }}
              className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                mode === 'reset'
                  ? 'bg-white text-primary-800 shadow-soft'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              Use Reset Token
            </button>
          </div>

          {mode === 'request' ? (
            sentMessage ? (
              <div role="status" className="animate-fade-up text-center">
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary-100 text-secondary-600">
                  <CheckCircle2 size={28} />
                </span>
                <h1 className="mt-5 font-display text-2xl font-semibold text-neutral-900">
                  Request submitted
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-neutral-600">{sentMessage}</p>
                <div className="mt-6 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => setMode('reset')}
                    className="inline-flex w-full items-center justify-center rounded-lg border border-primary-700 px-5 py-3 text-sm font-semibold text-primary-700 transition-colors hover:bg-primary-50"
                  >
                    Enter Reset Token
                  </button>
                  <Link
                    to="/login"
                    className="inline-flex w-full items-center justify-center rounded-lg bg-primary-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-800"
                  >
                    Return to Sign In
                  </Link>
                </div>
              </div>
            ) : (
              <>
                <h1 className="font-display text-2xl font-semibold text-neutral-900">
                  Reset your password
                </h1>
                <p className="mt-2 text-sm text-neutral-600">
                  Enter the email linked to your FarmEase account to start a password reset.
                </p>
                <form onSubmit={handleRequestSubmit} noValidate className="mt-6 space-y-5">
                  <div>
                    <label htmlFor="reset-email" className="input-label">
                      Email Address
                    </label>
                    <div className="relative">
                      <input
                        id="reset-email"
                        type="email"
                        autoComplete="email"
                        className={`input-field pl-10 ${requestError ? 'border-red-400 focus:border-red-500 focus:ring-red-400/20' : ''}`}
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          setRequestError('');
                        }}
                        aria-invalid={!!requestError}
                      />
                      <Mail
                        size={17}
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400"
                      />
                    </div>
                    {requestError && (
                      <p role="alert" className="form-error flex items-center gap-1">
                        <AlertCircle size={13} /> {requestError}
                      </p>
                    )}
                  </div>
                  <button
                    type="submit"
                    disabled={requestLoading}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary-700 px-5 py-3 text-sm font-semibold text-white shadow-soft transition-all hover:-translate-y-0.5 hover:bg-primary-800 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {requestLoading && <Loader2 size={16} className="animate-spin" />}
                    {requestLoading ? 'Submitting…' : 'Send Reset Instructions'}
                  </button>
                </form>
              </>
            )
          ) : resetSuccessMessage ? (
            <div role="status" className="animate-fade-up text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary-100 text-secondary-600">
                <CheckCircle2 size={28} />
              </span>
              <h1 className="mt-5 font-display text-2xl font-semibold text-neutral-900">
                Password updated
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                {resetSuccessMessage}
              </p>
              <Link
                to="/login"
                className="mt-6 inline-flex w-full items-center justify-center rounded-lg bg-primary-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-800"
              >
                Sign In with New Password
              </Link>
            </div>
          ) : (
            <>
              <h1 className="font-display text-2xl font-semibold text-neutral-900">
                Set a new password
              </h1>
              <p className="mt-2 text-sm text-neutral-600">
                Paste your password reset token and choose a new password.
              </p>
              <form onSubmit={handleResetSubmit} noValidate className="mt-6 space-y-4">
                <div>
                  <label htmlFor="reset-token" className="input-label">
                    Reset Token
                  </label>
                  <div className="relative">
                    <input
                      id="reset-token"
                      type="text"
                      className="input-field pl-10"
                      placeholder="Paste reset token"
                      value={token}
                      onChange={(e) => {
                        setToken(e.target.value);
                        setResetError('');
                      }}
                    />
                    <KeyRound
                      size={17}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="reset-new-password" className="input-label">
                    New Password
                  </label>
                  <div className="relative">
                    <input
                      id="reset-new-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      className="input-field pr-11"
                      placeholder="At least 8 characters with a number"
                      value={newPassword}
                      onChange={(e) => {
                        setNewPassword(e.target.value);
                        setResetError('');
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700"
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
                <div>
                  <label htmlFor="reset-confirm-password" className="input-label">
                    Confirm New Password
                  </label>
                  <input
                    id="reset-confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    className="input-field"
                    placeholder="Re-enter your new password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      setResetError('');
                    }}
                  />
                </div>
                {resetError && (
                  <p role="alert" className="form-error flex items-center gap-1">
                    <AlertCircle size={13} /> {resetError}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={resetLoading}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary-700 px-5 py-3 text-sm font-semibold text-white shadow-soft transition-all hover:-translate-y-0.5 hover:bg-primary-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {resetLoading && <Loader2 size={16} className="animate-spin" />}
                  {resetLoading ? 'Updating Password…' : 'Reset Password'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
