import { useState } from 'react';
import { Mail, AlertCircle, CheckCircle2, ArrowLeft } from 'lucide-react';
import { Link } from '@/router';
import { Logo } from '@/components/Navbar';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!email.trim()) {
      setError('Email is required.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Enter a valid email address.');
      return;
    }
    setError('');
    setSent(true);
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12 sm:px-8">
      <div className="w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>
        <div className="rounded-2xl border border-neutral-200 bg-white p-8 shadow-soft sm:p-10">
          <Link to="/login" className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-neutral-600 transition-colors hover:text-primary-700">
            <ArrowLeft size={16} />
            Back to sign in
          </Link>

          {sent ? (
            <div role="status" className="animate-fade-up text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary-100 text-secondary-600">
                <CheckCircle2 size={28} />
              </span>
              <h1 className="mt-5 font-display text-2xl font-semibold text-neutral-900">Check your inbox</h1>
              <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                If an account exists for <span className="font-semibold text-neutral-900">{email}</span>,
                a password reset link is on its way. (Demo preview — no email is actually sent.)
              </p>
              <Link
                to="/login"
                className="mt-6 inline-flex w-full items-center justify-center rounded-lg bg-primary-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-800"
              >
                Return to Sign In
              </Link>
            </div>
          ) : (
            <>
              <h1 className="font-display text-2xl font-semibold text-neutral-900">Reset your password</h1>
              <p className="mt-2 text-sm text-neutral-600">
                Enter the email linked to your FarmEase account and we will send you a reset link.
              </p>
              <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
                <div>
                  <label htmlFor="reset-email" className="input-label">Email Address</label>
                  <div className="relative">
                    <input
                      id="reset-email"
                      type="email"
                      autoComplete="email"
                      className={`input-field pl-10 ${error ? 'border-red-400 focus:border-red-500 focus:ring-red-400/20' : ''}`}
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setError('');
                      }}
                      aria-invalid={!!error}
                    />
                    <Mail size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                  </div>
                  {error && <p role="alert" className="form-error flex items-center gap-1"><AlertCircle size={13} /> {error}</p>}
                </div>
                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center rounded-lg bg-primary-700 px-5 py-3 text-sm font-semibold text-white shadow-soft transition-all hover:-translate-y-0.5 hover:bg-primary-800"
                >
                  Send Reset Link
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
