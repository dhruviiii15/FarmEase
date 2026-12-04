import { useState } from 'react';
import {
  Eye,
  EyeOff,
  UserPlus,
  AlertCircle,
  CheckCircle2,
  Tractor,
  UserRound,
  Loader2,
} from 'lucide-react';
import { Link, useNavigate } from '@/router';
import { useApp } from '@/context/AppContext';
import { Logo } from '@/components/Navbar';
import { getFriendlyErrorMessage } from '@/services/api';

interface FormState {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  confirm: string;
  role: 'farmer' | 'owner' | '';
}

type Errors = Partial<Record<keyof FormState, string>>;

export default function RegisterPage() {
  const { register } = useApp();
  const { navigate } = useNavigate();
  const [form, setForm] = useState<FormState>({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirm: '',
    role: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const set = (key: keyof FormState, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
    setServerError('');
  };

  const passwordStrength = (() => {
    if (!form.password) return null;
    let score = 0;
    if (form.password.length >= 8) score++;
    if (/[A-Z]/.test(form.password)) score++;
    if (/\d/.test(form.password)) score++;
    if (/[^A-Za-z0-9]/.test(form.password)) score++;
    return score <= 1 ? 'Weak' : score <= 2 ? 'Fair' : score === 3 ? 'Good' : 'Strong';
  })();

  const validate = (): Errors => {
    const e: Errors = {};
    if (!form.fullName.trim()) e.fullName = 'Full name is required.';
    else if (form.fullName.trim().length < 2) e.fullName = 'Enter your full name.';
    if (!form.email.trim()) e.email = 'Email is required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Enter a valid email address.';
    if (!form.phone.trim()) e.phone = 'Mobile number is required.';
    else if (!/^\+?[\d\s()-]{7,17}$/.test(form.phone.trim())) e.phone = 'Enter a valid mobile number.';
    if (!form.password) e.password = 'Password is required.';
    else if (form.password.length < 8) e.password = 'Password must be at least 8 characters.';
    else if (!/\d/.test(form.password)) e.password = 'Password must include at least one number.';
    if (!form.confirm) e.confirm = 'Please confirm your password.';
    else if (form.confirm !== form.password) e.confirm = 'Passwords do not match.';
    if (!form.role) e.role = 'Choose how you plan to use FarmEase.';
    return e;
  };

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setServerError('');
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length > 0) return;

    const chosenRole = form.role as 'farmer' | 'owner';
    setSubmitting(true);
    try {
      const createdUser = await register({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
        role: chosenRole,
      });
      setSuccess(true);
      navigate(createdUser.primaryRole === 'owner' ? '/owner-dashboard' : '/farmer-dashboard');
    } catch (err) {
      setServerError(getFriendlyErrorMessage(err, 'Unable to create your account.'));
    } finally {
      setSubmitting(false);
    }
  };

  const field = (key: keyof FormState) =>
    errors[key] ? 'input-field border-red-400 focus:border-red-500 focus:ring-red-400/20' : 'input-field';

  return (
    <div className="flex min-h-[calc(100vh-4rem)]">
      {/* Side panel */}
      <div className="relative hidden w-1/2 overflow-hidden bg-primary-900 lg:block">
        <img
          src="https://images.pexels.com/photos/32975154/pexels-photo-32975154.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-primary-950/90 to-primary-900/40" />
        <div className="relative flex h-full flex-col justify-between p-12">
          <Logo light />
          <div>
            <h2 className="max-w-md font-display text-3xl font-semibold text-white">
              Join a growing community of farmers and owners.
            </h2>
            <ul className="mt-6 space-y-3 text-sm text-primary-100">
              {[
                'Rent verified equipment at fair daily rates',
                'List your idle machines and earn from them',
                'Post farm jobs and find local workers fast',
              ].map((line) => (
                <li key={line} className="flex items-center gap-2.5">
                  <CheckCircle2 size={16} className="shrink-0 text-secondary-300" />
                  {line}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Form */}
      <div className="flex w-full items-center justify-center px-4 py-12 sm:px-8 lg:w-1/2">
        <div className="w-full max-w-md">
          <div className="lg:hidden">
            <Logo />
          </div>
          <h1 className="mt-6 font-display text-3xl font-semibold text-neutral-900 lg:mt-0">Create your account</h1>
          <p className="mt-2 text-sm text-neutral-600">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-primary-700 hover:underline">
              Sign in
            </Link>
          </p>

          {success && (
            <div
              role="status"
              className="animate-fade-up mt-6 flex items-center gap-2.5 rounded-xl bg-secondary-50 px-4 py-3 text-sm font-medium text-secondary-800 ring-1 ring-secondary-200"
            >
              <CheckCircle2 size={17} className="shrink-0 text-secondary-600" />
              Account created. Setting up your dashboard…
            </div>
          )}

          {serverError && (
            <div
              role="alert"
              className="animate-fade-up mt-6 flex items-start gap-2.5 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700 ring-1 ring-red-200"
            >
              <AlertCircle size={17} className="mt-0.5 shrink-0" />
              <span>{serverError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
            <div>
              <label htmlFor="reg-name" className="input-label">Full Name</label>
              <input
                id="reg-name"
                type="text"
                autoComplete="name"
                className={field('fullName')}
                placeholder="Jordan Miller"
                value={form.fullName}
                onChange={(e) => set('fullName', e.target.value)}
                aria-invalid={!!errors.fullName}
              />
              {errors.fullName && <p role="alert" className="form-error flex items-center gap-1"><AlertCircle size={13} /> {errors.fullName}</p>}
            </div>

            <div>
              <label htmlFor="reg-email" className="input-label">Email Address</label>
              <input
                id="reg-email"
                type="email"
                autoComplete="email"
                className={field('email')}
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => set('email', e.target.value)}
                aria-invalid={!!errors.email}
              />
              {errors.email && <p role="alert" className="form-error flex items-center gap-1"><AlertCircle size={13} /> {errors.email}</p>}
            </div>

            <div>
              <label htmlFor="reg-phone" className="input-label">Mobile Number</label>
              <input
                id="reg-phone"
                type="tel"
                autoComplete="tel"
                className={field('phone')}
                placeholder="+1 (555) 123-4567"
                value={form.phone}
                onChange={(e) => set('phone', e.target.value)}
                aria-invalid={!!errors.phone}
              />
              {errors.phone && <p role="alert" className="form-error flex items-center gap-1"><AlertCircle size={13} /> {errors.phone}</p>}
            </div>

            <div>
              <label htmlFor="reg-password" className="input-label">Password</label>
              <div className="relative">
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  className={field('password') + ' pr-11'}
                  placeholder="At least 8 characters with a number"
                  value={form.password}
                  onChange={(e) => set('password', e.target.value)}
                  aria-invalid={!!errors.password}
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
              {passwordStrength && !errors.password && (
                <p className="mt-1.5 text-xs text-neutral-500">
                  Password strength: <span className={passwordStrength === 'Strong' || passwordStrength === 'Good' ? 'font-semibold text-secondary-600' : 'font-semibold text-amber-600'}>{passwordStrength}</span>
                </p>
              )}
              {errors.password && <p role="alert" className="form-error flex items-center gap-1"><AlertCircle size={13} /> {errors.password}</p>}
            </div>

            <div>
              <label htmlFor="reg-confirm" className="input-label">Confirm Password</label>
              <input
                id="reg-confirm"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                className={field('confirm')}
                placeholder="Re-enter your password"
                value={form.confirm}
                onChange={(e) => set('confirm', e.target.value)}
                aria-invalid={!!errors.confirm}
              />
              {errors.confirm && <p role="alert" className="form-error flex items-center gap-1"><AlertCircle size={13} /> {errors.confirm}</p>}
            </div>

            <fieldset>
              <legend className="input-label">I am registering as</legend>
              <div className="grid grid-cols-2 gap-3">
                {(
                  [
                    { value: 'farmer', label: 'Farmer', desc: 'Rent equipment, find workers', icon: UserRound },
                    { value: 'owner', label: 'Equipment Owner', desc: 'List machines & rent equipment', icon: Tractor },
                  ] as const
                ).map((r) => (
                  <label
                    key={r.value}
                    className={`flex cursor-pointer flex-col gap-1 rounded-xl border-2 p-4 transition-all has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary-600 ${
                      form.role === r.value
                        ? 'border-primary-600 bg-primary-50'
                        : 'border-neutral-200 bg-white hover:border-primary-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="role"
                      value={r.value}
                      checked={form.role === r.value}
                      onChange={() => set('role', r.value)}
                      className="sr-only"
                    />
                    <r.icon size={20} className={form.role === r.value ? 'text-primary-700' : 'text-neutral-400'} />
                    <span className="text-sm font-semibold text-neutral-900">{r.label}</span>
                    <span className="text-xs text-neutral-500">{r.desc}</span>
                  </label>
                ))}
              </div>
              {errors.role && <p role="alert" className="form-error flex items-center gap-1"><AlertCircle size={13} /> {errors.role}</p>}
            </fieldset>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary-700 px-5 py-3 text-sm font-semibold text-white shadow-soft transition-all hover:-translate-y-0.5 hover:bg-primary-800 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
            >
              {submitting ? <Loader2 size={17} className="animate-spin" /> : <UserPlus size={17} />}
              {submitting ? 'Creating Account…' : 'Create Account'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
