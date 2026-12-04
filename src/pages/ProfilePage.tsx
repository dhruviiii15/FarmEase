import { useEffect, useState } from 'react';
import {
  AlertCircle,
  BadgeCheck,
  Building2,
  Calendar,
  CheckCircle2,
  Loader2,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  Phone,
  Save,
  Star,
  Tractor,
  User,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useNavigate } from '@/router';
import PageHeader from '@/components/PageHeader';
import Button from '@/components/Button';
import EmptyState from '@/components/EmptyState';
import { getFriendlyErrorMessage } from '@/services/api';

interface ProfileForm {
  fullName: string;
  phone: string;
  location: string;
  farmName: string;
  bio: string;
}

type Errors = Partial<Record<keyof ProfileForm, string>>;

export default function ProfilePage() {
  const {
    authLoading,
    loggedIn,
    role,
    user,
    updateUserProfile,
    enableOwnerAccess,
    switchPrimaryRole,
    logout,
  } = useApp();
  const { navigate } = useNavigate();

  const [form, setForm] = useState<ProfileForm>({
    fullName: user.fullName,
    phone: user.phone,
    location: user.location,
    farmName: user.farmName,
    bio: user.bio,
  });
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [enablingOwner, setEnablingOwner] = useState(false);
  const [switchingRole, setSwitchingRole] = useState(false);

  useEffect(() => {
    setForm({
      fullName: user.fullName,
      phone: user.phone,
      location: user.location,
      farmName: user.farmName,
      bio: user.bio,
    });
  }, [user]);

  if (authLoading) {
    return (
      <div className="container-page flex items-center justify-center py-24">
        <Loader2 size={28} className="animate-spin text-primary-700" />
      </div>
    );
  }

  if (!loggedIn) {
    return (
      <div className="container-page py-20">
        <EmptyState
          icon={<User size={26} />}
          title="Sign in to view your profile"
          description="Log in or create a free FarmEase account to manage your farm details and contact info."
          action={
            <Button icon={<LogIn size={16} />} onClick={() => navigate('/login')}>
              Sign In
            </Button>
          }
        />
      </div>
    );
  }

  const hasOwnerRole = user.roles.includes('owner');
  const dashboardPath = role === 'owner' ? '/owner-dashboard' : '/farmer-dashboard';
  const initials = user.fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() ?? '')
    .join('');

  const setField = (key: keyof ProfileForm, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
    setServerError('');
    setSaved(false);
  };

  const validate = (): Errors => {
    const e: Errors = {};
    if (!form.fullName.trim()) e.fullName = 'Full name is required.';
    else if (form.fullName.trim().length < 2) e.fullName = 'Enter at least 2 characters.';
    if (form.phone.trim() && !/^\+?[\d\s()-]{7,17}$/.test(form.phone.trim())) {
      e.phone = 'Enter a valid phone number.';
    }
    return e;
  };

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setServerError('');
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length > 0) return;

    setSaving(true);
    try {
      await updateUserProfile({
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        location: form.location.trim(),
        farmName: form.farmName.trim(),
        bio: form.bio.trim(),
      });
      setSaved(true);
    } catch (err) {
      setServerError(getFriendlyErrorMessage(err, 'Unable to save profile changes.'));
    } finally {
      setSaving(false);
    }
  };

  const handleEnableOwner = async () => {
    setServerError('');
    setSaved(false);
    setEnablingOwner(true);
    try {
      await enableOwnerAccess({
        farmName: form.farmName.trim() || undefined,
        phone: form.phone.trim() || undefined,
        location: form.location.trim() || undefined,
        primaryRole: 'owner',
      });
      setSaved(true);
    } catch (err) {
      setServerError(getFriendlyErrorMessage(err, 'Unable to enable equipment owner access.'));
    } finally {
      setEnablingOwner(false);
    }
  };

  const handleSwitchRole = async (nextRole: 'farmer' | 'owner') => {
    if (nextRole === role || switchingRole) return;
    setServerError('');
    setSaved(false);
    setSwitchingRole(true);
    try {
      await switchPrimaryRole(nextRole);
      setSaved(true);
    } catch (err) {
      setServerError(getFriendlyErrorMessage(err, 'Unable to switch active role view.'));
    } finally {
      setSwitchingRole(false);
    }
  };

  const inputClass = (key: keyof ProfileForm) =>
    errors[key]
      ? 'input-field border-red-400 focus:border-red-500 focus:ring-red-400/20'
      : 'input-field';

  return (
    <div className="pb-24 md:pb-16">
      <PageHeader
        title="My Profile"
        subtitle="Keep your contact details and farm information up to date for rentals and crew postings."
        backTo={dashboardPath}
        backLabel="Back to Dashboard"
        actions={
          <Button
            variant="outline"
            icon={<LogOut size={16} />}
            onClick={() => {
              void logout().then(() => navigate('/'));
            }}
          >
            Sign Out
          </Button>
        }
      />

      <div className="container-page mt-8 grid gap-8 lg:grid-cols-[1fr_1.7fr]">
        {/* Profile summary + role management */}
        <aside className="space-y-6">
          <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-soft">
            <div className="flex items-center gap-4">
              <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-primary-100 font-display text-2xl font-semibold text-primary-800">
                {initials || 'FE'}
              </span>
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 truncate font-display text-xl font-semibold text-neutral-900">
                  {user.fullName}
                  <BadgeCheck size={18} className="shrink-0 text-secondary-600" />
                </p>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  <span className="inline-flex rounded-full bg-primary-50 px-3 py-0.5 text-xs font-semibold text-primary-800">
                    {role === 'owner' ? 'Equipment Owner' : 'Farmer'}
                  </span>
                  {hasOwnerRole && (
                    <span className="inline-flex rounded-full bg-secondary-50 px-2.5 py-0.5 text-xs font-semibold text-secondary-800">
                      Dual Access
                    </span>
                  )}
                </div>
              </div>
            </div>

            {user.bio && (
              <p className="mt-4 text-sm leading-relaxed text-neutral-600">{user.bio}</p>
            )}

            <dl className="mt-5 space-y-3 border-t border-neutral-100 pt-5 text-sm text-neutral-600">
              {user.farmName && (
                <div className="flex items-center gap-2.5">
                  <Building2 size={15} className="shrink-0 text-primary-600" />
                  <dd className="font-medium text-neutral-800">{user.farmName}</dd>
                </div>
              )}
              {user.location && (
                <div className="flex items-center gap-2.5">
                  <MapPin size={15} className="shrink-0 text-primary-600" />
                  <dd>{user.location}</dd>
                </div>
              )}
              <div className="flex items-center gap-2.5">
                <Mail size={15} className="shrink-0 text-primary-600" />
                <dd className="truncate">{user.email}</dd>
              </div>
              {user.phone && (
                <div className="flex items-center gap-2.5">
                  <Phone size={15} className="shrink-0 text-primary-600" />
                  <dd>{user.phone}</dd>
                </div>
              )}
              <div className="flex items-center gap-2.5">
                <Star size={15} className="shrink-0 text-amber-500" />
                <dd>
                  {user.rating != null && user.reviewCount > 0
                    ? `${user.rating.toFixed(1)} (${user.reviewCount} reviews)`
                    : 'No reviews yet'}
                </dd>
              </div>
              <div className="flex items-center gap-2.5">
                <Calendar size={15} className="shrink-0 text-primary-600" />
                <dd>Member since {user.joinedYear}</dd>
              </div>
            </dl>
          </div>

          {/* Dual role / enable owner */}
          <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-soft">
            <h2 className="font-display text-lg font-semibold text-neutral-900">
              Marketplace Access
            </h2>
            {hasOwnerRole ? (
              <div className="mt-3 space-y-3">
                <p className="text-sm text-neutral-600">
                  Your account can both rent equipment as a farmer and list equipment as an owner.
                  Choose your default dashboard:
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={switchingRole}
                    onClick={() => void handleSwitchRole('farmer')}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                      role === 'farmer'
                        ? 'border-primary-600 bg-primary-50 text-primary-800'
                        : 'border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50'
                    }`}
                  >
                    Farmer View
                  </button>
                  <button
                    type="button"
                    disabled={switchingRole}
                    onClick={() => void handleSwitchRole('owner')}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                      role === 'owner'
                        ? 'border-primary-600 bg-primary-50 text-primary-800'
                        : 'border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50'
                    }`}
                  >
                    Owner View
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-3 space-y-3">
                <p className="text-sm text-neutral-600">
                  Want to rent out idle tractors or tools? Enable Equipment Owner access on your
                  existing account — no second login needed.
                </p>
                <Button
                  className="w-full"
                  disabled={enablingOwner}
                  icon={
                    enablingOwner ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Tractor size={16} />
                    )
                  }
                  onClick={() => void handleEnableOwner()}
                >
                  {enablingOwner ? 'Enabling Owner Access…' : 'Enable Equipment Owner Access'}
                </Button>
              </div>
            )}
          </div>
        </aside>

        {/* Edit form */}
        <section
          className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-soft sm:p-8"
          aria-labelledby="edit-profile-heading"
        >
          <h2 id="edit-profile-heading" className="font-display text-2xl font-semibold text-neutral-900">
            Account Details
          </h2>
          <p className="mt-1 text-sm text-neutral-500">
            Changes update across your dashboard, equipment listings, and task postings.
          </p>

          {saved && (
            <div
              role="status"
              className="animate-fade-up mt-5 flex items-center gap-2.5 rounded-xl bg-secondary-50 px-4 py-3 text-sm font-medium text-secondary-800 ring-1 ring-secondary-200"
            >
              <CheckCircle2 size={17} className="shrink-0 text-secondary-600" />
              Profile updated successfully.
            </div>
          )}

          {serverError && (
            <div
              role="alert"
              className="animate-fade-up mt-5 flex items-start gap-2.5 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700 ring-1 ring-red-200"
            >
              <AlertCircle size={17} className="mt-0.5 shrink-0" />
              <span>{serverError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="profile-name" className="input-label">
                  Full Name
                </label>
                <input
                  id="profile-name"
                  className={inputClass('fullName')}
                  value={form.fullName}
                  onChange={(e) => setField('fullName', e.target.value)}
                  aria-invalid={!!errors.fullName}
                />
                {errors.fullName && (
                  <p role="alert" className="form-error flex items-center gap-1">
                    <AlertCircle size={13} /> {errors.fullName}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="profile-farm" className="input-label">
                  Farm / Business Name{' '}
                  <span className="font-normal text-neutral-400">(optional)</span>
                </label>
                <input
                  id="profile-farm"
                  className="input-field"
                  placeholder="e.g. Morgan Family Acres"
                  value={form.farmName}
                  onChange={(e) => setField('farmName', e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="profile-email" className="input-label">
                  Email Address
                </label>
                <input
                  id="profile-email"
                  type="email"
                  disabled
                  className="input-field cursor-not-allowed bg-neutral-50 text-neutral-500"
                  value={user.email}
                />
                <p className="mt-1 text-xs text-neutral-400">
                  Account email is fixed for security.
                </p>
              </div>

              <div>
                <label htmlFor="profile-phone" className="input-label">
                  Mobile Number
                </label>
                <input
                  id="profile-phone"
                  type="tel"
                  className={inputClass('phone')}
                  value={form.phone}
                  onChange={(e) => setField('phone', e.target.value)}
                  aria-invalid={!!errors.phone}
                />
                {errors.phone && (
                  <p role="alert" className="form-error flex items-center gap-1">
                    <AlertCircle size={13} /> {errors.phone}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="profile-location" className="input-label">
                Location
              </label>
              <input
                id="profile-location"
                className={inputClass('location')}
                placeholder="City, State"
                value={form.location}
                onChange={(e) => setField('location', e.target.value)}
                aria-invalid={!!errors.location}
              />
              {errors.location && (
                <p role="alert" className="form-error flex items-center gap-1">
                  <AlertCircle size={13} /> {errors.location}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="profile-bio" className="input-label">
                About Your Farm <span className="font-normal text-neutral-400">(optional)</span>
              </label>
              <textarea
                id="profile-bio"
                rows={3}
                className="input-field resize-none"
                placeholder="Share what you grow, acreage, or the equipment you maintain…"
                value={form.bio}
                onChange={(e) => setField('bio', e.target.value)}
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <Button variant="outline" onClick={() => navigate(dashboardPath)}>
                Back to Dashboard
              </Button>
              <Button
                type="submit"
                disabled={saving}
                icon={saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
              >
                {saving ? 'Saving…' : 'Save Changes'}
              </Button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
