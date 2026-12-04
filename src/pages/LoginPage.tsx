import { useState } from 'react';
import { Eye, EyeOff, LogIn, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Link, useNavigate } from '@/router';
import { useApp } from '@/context/AppContext';
import { Logo } from '@/components/Navbar';

interface Errors {
  email?: string;
  password?: string;
}

export default function LoginPage() {
  const { login } = useApp();
  const { navigate } = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [success, setSuccess] = useState(false);

  const validate = (): Errors => {
    const e: Errors = {};
    if (!email.trim()) e.email = 'Email is required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = 'Enter a valid email address.';
    if (!password) e.password = 'Password is required.';
    else if (password.length < 8) e.password = 'Password must be at least 8 characters.';
    return e;
  };

  const handleSubmit = (ev: React.FormEvent) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length > 0) return;
    setSuccess(true);
    setTimeout(() => {
      // Demo accounts: any email containing "owner" signs in as an equipment owner.
      const role = email.toLowerCase().includes('owner') ? 'owner' : 'farmer';
      login(role, 'Alex');
      navigate(role === 'owner' ? '/owner-dashboard' : '/farmer-dashboard');
    }, 700);
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)]">
      {/* Side panel */}
      <div className="relative hidden w-1/2 overflow-hidden bg-primary-900 lg:block">
        <img
          src="https://images.pexels.com/photos/37201245/pexels-photo-37201245.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-primary-950/90 to-primary-900/40" />
        <div className="relative flex h-full flex-col justify-between p-12">
          <Logo light />
          <div>
            <h2 className="max-w-md font-display text-3xl font-semibold text-white">
              Welcome back to the field.
            </h2>
            <p className="mt-3 max-w-md text-primary-100">
              Sign in to manage your rentals, equipment listings and posted farm work.
            </p>
          </div>
        </div>
      </div>

      {/* Form */}
      <div className="flex w-full items-center justify-center px-4 py-12 sm:px-8 lg:w-1/2">
        <div className="w-full max-w-md">
          <div className="lg:hidden">
            <Logo />
          </div>
          <h1 className="mt-6 font-display text-3xl font-semibold text-neutral-900 lg:mt-0">Sign in</h1>
          <p className="mt-2 text-sm text-neutral-600">
            New to FarmEase?{' '}
            <Link to="/register" className="font-semibold text-primary-700 hover:underline">
              Create an account
            </Link>
          </p>

          {success && (
            <div
              role="status"
              className="animate-fade-up mt-6 flex items-center gap-2.5 rounded-xl bg-secondary-50 px-4 py-3 text-sm font-medium text-secondary-800 ring-1 ring-secondary-200"
            >
              <CheckCircle2 size={17} className="shrink-0 text-secondary-600" />
              Signed in successfully. Taking you to your dashboard…
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
            <div>
              <label htmlFor="login-email" className="input-label">
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                className="input-field"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? 'login-email-error' : undefined}
              />
              {errors.email && (
                <p id="login-email-error" role="alert" className="form-error flex items-center gap-1">
                  <AlertCircle size={13} /> {errors.email}
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="login-password" className="input-label">
                  Password
                </label>
                <Link to="/forgot-password" className="mb-1.5 text-xs font-medium text-primary-700 hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  className="input-field pr-11"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={!!errors.password}
                  aria-describedby={errors.password ? 'login-password-error' : undefined}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 transition-colors hover:text-neutral-700"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.password && (
                <p id="login-password-error" role="alert" className="form-error flex items-center gap-1">
                  <AlertCircle size={13} /> {errors.password}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary-700 px-5 py-3 text-sm font-semibold text-white shadow-soft transition-all hover:-translate-y-0.5 hover:bg-primary-800 disabled:hover:translate-y-0"
            >
              <LogIn size={17} />
              Sign In
            </button>
          </form>

          <div className="mt-6 rounded-xl bg-primary-50 px-4 py-3.5 text-xs leading-relaxed text-primary-800">
            <p className="font-semibold">Demo tip</p>
            <p className="mt-1">
              This is a front-end preview — any valid-looking email works. Use an email
              containing “owner” to see the equipment-owner dashboard, e.g.
              owner@farmease.example. Any other email opens the farmer dashboard.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
