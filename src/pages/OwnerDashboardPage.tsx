import { useMemo, useRef, useState } from 'react';
import {
  Tractor,
  Plus,
  Bell,
  CheckCircle2,
  XCircle,
  Clock,
  Trash2,
  MapPin,
  CalendarDays,
  Phone,
  LogOut,
  Pencil,
  User,
  AlertCircle,
  Loader2,
  LogIn,
  Upload,
  X,
  CheckCheck,
} from 'lucide-react';
import { Link, useNavigate } from '@/router';
import { useApp } from '@/context/AppContext';
import { AvailabilityBadge, RequestStatusBadge } from '@/components/Badges';
import Button from '@/components/Button';
import Modal from '@/components/Modal';
import EmptyState from '@/components/EmptyState';
import { api, getFriendlyErrorMessage } from '@/services/api';
import { formatIsoDate } from '@/utils/date';
import type {
  AvailabilityStatus,
  Equipment,
  EquipmentCategory,
  EquipmentImage,
  RentalRequestStatus,
} from '@/types';

const CATEGORIES: EquipmentCategory[] = [
  'Tractors',
  'Harvesters',
  'Seed Drills',
  'Cultivators',
  'Irrigation',
  'Other Tools',
];

const REQUEST_FILTERS: Array<{ value: RentalRequestStatus | 'all'; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'declined', label: 'Declined' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'completed', label: 'Completed' },
];

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
const MAX_IMAGES = 3;

interface EquipmentFormState {
  name: string;
  category: EquipmentCategory;
  pricePerDay: number;
  year: number;
  location: string;
  availability: AvailabilityStatus;
  description: string;
}

type EquipmentErrors = Partial<Record<keyof EquipmentFormState | 'images', string>>;

export default function OwnerDashboardPage() {
  const {
    authLoading,
    dataError,
    backendStatus,
    loggedIn,
    user,
    myEquipment,
    rentalRequests,
    enableOwnerAccess,
    approveRental,
    declineRental,
    cancelRental,
    completeRental,
    addEquipment,
    updateEquipment,
    deleteEquipment,
    setEquipmentAvailability,
    notifications,
    unreadNotificationsCount,
    markNotificationRead,
    markAllNotificationsRead,
    logout,
  } = useApp();
  const { navigate } = useNavigate();

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Equipment | null>(null);
  const [form, setForm] = useState<EquipmentFormState>({
    name: '',
    category: 'Tractors',
    pricePerDay: 75,
    year: new Date().getFullYear(),
    location: user.location,
    availability: 'available',
    description: '',
  });
  const [imageItems, setImageItems] = useState<EquipmentImage[]>([]);
  const [initialPublicIds, setInitialPublicIds] = useState<Set<string>>(new Set());
  const [uploadingImages, setUploadingImages] = useState(false);
  const [imageUploadError, setImageUploadError] = useState('');
  const [urlInput, setUrlInput] = useState('');

  const [errors, setErrors] = useState<EquipmentErrors>({});
  const [modalError, setModalError] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [requestFilter, setRequestFilter] = useState<RentalRequestStatus | 'all'>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [enablingOwner, setEnablingOwner] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [actionError, setActionError] = useState('');

  const myEquipmentIds = useMemo(
    () => new Set(myEquipment.map((e) => e.id)),
    [myEquipment]
  );

  const myIncomingRequests = useMemo(
    () =>
      rentalRequests.filter(
        (r) => r.ownerId === user.id || myEquipmentIds.has(r.equipmentId)
      ),
    [rentalRequests, user.id, myEquipmentIds]
  );

  const filteredRequests = useMemo(
    () =>
      requestFilter === 'all'
        ? myIncomingRequests
        : myIncomingRequests.filter((r) => r.status === requestFilter),
    [myIncomingRequests, requestFilter]
  );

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
          icon={<Tractor size={26} />}
          title="Sign in to access the Owner Dashboard"
          description="Manage your equipment listings and review incoming rental requests."
          action={
            <Button icon={<LogIn size={16} />} onClick={() => navigate('/login')}>
              Sign In
            </Button>
          }
        />
      </div>
    );
  }

  const hasOwnerAccess = user.roles.includes('owner') || user.roles.includes('admin');
  if (!hasOwnerAccess) {
    return (
      <div className="container-page py-20">
        <EmptyState
          icon={<Tractor size={26} />}
          title="Enable Equipment Owner Access"
          description="Your account is currently set up as a farmer. Enable Equipment Owner access to list tractors, harvesters, and tools while keeping your farmer rentals."
          action={
            <div className="flex flex-col items-center gap-3">
              {actionError && (
                <p role="alert" className="text-sm font-medium text-red-600">
                  {actionError}
                </p>
              )}
              <Button
                disabled={enablingOwner}
                icon={enablingOwner ? <Loader2 size={16} className="animate-spin" /> : <Tractor size={16} />}
                onClick={() => {
                  setActionError('');
                  setEnablingOwner(true);
                  void enableOwnerAccess({ primaryRole: 'owner' })
                    .then(() => {
                      setFeedback('Equipment Owner access enabled on your account.');
                    })
                    .catch((err) => {
                      setActionError(getFriendlyErrorMessage(err, 'Unable to enable owner access.'));
                    })
                    .finally(() => setEnablingOwner(false));
                }}
              >
                {enablingOwner ? 'Enabling…' : 'Enable Owner Access'}
              </Button>
            </div>
          }
        />
      </div>
    );
  }

  const openAddModal = () => {
    setEditingItem(null);
    setForm({
      name: '',
      category: 'Tractors',
      pricePerDay: 75,
      year: new Date().getFullYear(),
      location: user.location,
      availability: 'available',
      description: '',
    });
    setImageItems([]);
    setInitialPublicIds(new Set());
    setImageUploadError('');
    setUrlInput('');
    setErrors({});
    setModalError('');
    setSaving(false);
    setModalOpen(true);
  };

  const openEditModal = (item: Equipment) => {
    setEditingItem(item);
    setForm({
      name: item.name,
      category: item.category,
      pricePerDay: item.pricePerDay,
      year: item.year,
      location: item.location,
      availability: item.availability,
      description: item.description,
    });
    const imgs =
      item.imageItems.length > 0
        ? item.imageItems
        : item.images.map((url) => ({ url, publicId: null }));
    setImageItems(imgs);
    setInitialPublicIds(
      new Set(imgs.map((img) => img.publicId).filter((pid): pid is string => Boolean(pid)))
    );
    setImageUploadError('');
    setUrlInput('');
    setErrors({});
    setModalError('');
    setSaving(false);
    setModalOpen(true);
  };

  const setField = <K extends keyof EquipmentFormState>(key: K, value: EquipmentFormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
    setModalError('');
  };

  const handleImageFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setImageUploadError('');
    setErrors((prev) => ({ ...prev, images: undefined }));

    const files = Array.from(fileList);
    if (imageItems.length + files.length > MAX_IMAGES) {
      setImageUploadError(`Maximum ${MAX_IMAGES} images allowed per equipment listing.`);
      return;
    }

    for (const file of files) {
      if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
        setImageUploadError('Only JPEG, PNG, and WebP images are supported.');
        return;
      }
      if (file.size === 0 || file.size > MAX_IMAGE_SIZE_BYTES) {
        setImageUploadError('Each image must be 5 MB or smaller.');
        return;
      }
    }

    setUploadingImages(true);
    try {
      const uploaded = await api.uploads.uploadEquipmentImages(files);
      setImageItems((prev) => [...prev, ...uploaded].slice(0, MAX_IMAGES));
    } catch (err) {
      setImageUploadError(getFriendlyErrorMessage(err, 'Unable to upload images.'));
    } finally {
      setUploadingImages(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAddImageUrl = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    if (!/^https?:\/\/.+/i.test(trimmed)) {
      setImageUploadError('Image URL must start with http:// or https://.');
      return;
    }
    if (imageItems.length >= MAX_IMAGES) {
      setImageUploadError(`Maximum ${MAX_IMAGES} images allowed.`);
      return;
    }
    setImageUploadError('');
    setErrors((prev) => ({ ...prev, images: undefined }));
    setImageItems((prev) => [...prev, { url: trimmed, publicId: null }]);
    setUrlInput('');
  };

  const handleRemoveImage = async (index: number) => {
    const target = imageItems[index];
    setImageItems((prev) => prev.filter((_, i) => i !== index));
    // Clean up newly uploaded temporary Cloudinary image immediately if not yet saved to listing
    if (target?.publicId && !initialPublicIds.has(target.publicId)) {
      await api.uploads.deleteEquipmentImage({ publicId: target.publicId }).catch(() => undefined);
    }
  };

  const validate = (): EquipmentErrors => {
    const e: EquipmentErrors = {};
    if (!form.name.trim()) e.name = 'Equipment name is required.';
    else if (form.name.trim().length < 3) e.name = 'Enter at least 3 characters.';
    if (!Number.isFinite(form.pricePerDay) || form.pricePerDay < 1) {
      e.pricePerDay = 'Daily rate must be at least $1.';
    }
    const maxYear = new Date().getFullYear() + 1;
    if (!Number.isInteger(form.year) || form.year < 1950 || form.year > maxYear) {
      e.year = `Enter a model year between 1950 and ${maxYear}.`;
    }
    if (!form.location.trim() || form.location.trim().length < 2) {
      e.location = 'Pickup location is required.';
    }
    if (!form.description.trim()) e.description = 'Description is required.';
    else if (form.description.trim().length < 10) {
      e.description = 'Enter at least 10 characters describing the equipment.';
    }
    if (imageItems.length < 1 || imageItems.length > MAX_IMAGES) {
      e.images = 'Upload between 1 and 3 photos of your equipment.';
    }
    return e;
  };

  const handleSaveEquipment = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setModalError('');
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length > 0) return;

    const payload = {
      name: form.name.trim(),
      category: form.category,
      pricePerDay: form.pricePerDay,
      year: form.year,
      location: form.location.trim(),
      availability: form.availability,
      description: form.description.trim(),
      images: imageItems,
    };

    setSaving(true);
    try {
      if (editingItem) {
        await updateEquipment(editingItem.id, payload);
        setFeedback(`Updated listing “${payload.name}”.`);
      } else {
        await addEquipment(payload);
        setFeedback(`Published “${payload.name}” to the marketplace.`);
      }
      setModalOpen(false);
    } catch (err) {
      setModalError(getFriendlyErrorMessage(err, 'Unable to save equipment listing.'));
    } finally {
      setSaving(false);
    }
  };

  const runAction = async (id: string, fn: () => Promise<void>) => {
    setActionError('');
    setBusyId(id);
    try {
      await fn();
    } catch (err) {
      setActionError(getFriendlyErrorMessage(err, 'Action could not be completed.'));
    } finally {
      setBusyId(null);
    }
  };

  const pendingCount = myIncomingRequests.filter((r) => r.status === 'pending').length;
  const approvedCount = myIncomingRequests.filter((r) => r.status === 'approved').length;
  const availableCount = myEquipment.filter((e) => e.availability === 'available').length;

  const inputClass = (key: keyof EquipmentFormState) =>
    errors[key]
      ? 'input-field border-red-400 focus:border-red-500 focus:ring-red-400/20'
      : 'input-field';

  return (
    <div className="container-page py-8 pb-24 md:pb-16">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-secondary-600">Equipment Owner Portal</p>
          <h1 className="font-display text-3xl font-semibold text-neutral-900">
            {user.fullName}
          </h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-neutral-500">
            <span className="inline-flex items-center gap-1.5">
              <MapPin size={14} className="text-primary-600" />
              Owner{user.location ? ` · ${user.location}` : ''}
            </span>
            {user.farmName && <span className="text-neutral-400">· {user.farmName}</span>}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button icon={<Plus size={16} />} onClick={openAddModal}>
            Add Equipment
          </Button>
          <Link to="/farmer-dashboard">
            <Button variant="outline">Farmer View</Button>
          </Link>
          <Link to="/profile">
            <Button variant="outline" icon={<User size={16} />}>
              Profile
            </Button>
          </Link>
          <Button
            variant="outline"
            icon={<LogOut size={16} />}
            onClick={() => {
              void logout().then(() => navigate('/'));
            }}
          >
            Sign Out
          </Button>
        </div>
      </div>

      {(dataError || actionError) && (
        <div
          role="alert"
          className="mt-6 flex items-center justify-between gap-3 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700 ring-1 ring-red-200"
        >
          <span className="flex items-center gap-2">
            <AlertCircle size={17} className="shrink-0" />
            {actionError || dataError}
          </span>
          {actionError && (
            <button
              type="button"
              onClick={() => setActionError('')}
              className="text-xs font-semibold hover:underline"
            >
              Dismiss
            </button>
          )}
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className="animate-fade-up mt-6 flex items-center justify-between gap-3 rounded-xl bg-secondary-50 px-4 py-3 text-sm font-medium text-secondary-800 ring-1 ring-secondary-200"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 size={17} className="shrink-0 text-secondary-600" />
            {feedback}
          </span>
          <button
            type="button"
            onClick={() => setFeedback('')}
            className="text-xs font-semibold text-secondary-700 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      <dl className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-soft">
          <dt className="text-xs font-medium text-neutral-500">My Listings</dt>
          <dd className="mt-2 font-display text-3xl font-semibold text-neutral-900">
            {myEquipment.length}
          </dd>
        </div>
        <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-soft">
          <dt className="text-xs font-medium text-neutral-500">Operational</dt>
          <dd className="mt-2 font-display text-3xl font-semibold text-secondary-700">
            {availableCount}
          </dd>
        </div>
        <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-soft">
          <dt className="text-xs font-medium text-neutral-500">Pending Requests</dt>
          <dd className="mt-2 font-display text-3xl font-semibold text-amber-600">
            {pendingCount}
          </dd>
        </div>
        <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-soft">
          <dt className="text-xs font-medium text-neutral-500">Active Rentals</dt>
          <dd className="mt-2 font-display text-3xl font-semibold text-primary-700">
            {approvedCount}
          </dd>
        </div>
      </dl>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-10">
          <section aria-labelledby="owner-requests-heading">
            <h2
              id="owner-requests-heading"
              className="mb-4 font-display text-xl font-semibold text-neutral-900"
            >
              Incoming Rental Requests
            </h2>
            <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Filter incoming rental requests">
              {REQUEST_FILTERS.map((f) => {
                const count =
                  f.value === 'all'
                    ? myIncomingRequests.length
                    : myIncomingRequests.filter((r) => r.status === f.value).length;
                return (
                  <button
                    key={f.value}
                    role="tab"
                    aria-selected={requestFilter === f.value}
                    onClick={() => setRequestFilter(f.value)}
                    className={`rounded-full px-3.5 py-1 text-xs font-semibold transition-colors ${
                      requestFilter === f.value
                        ? 'bg-primary-700 text-white'
                        : 'bg-white text-neutral-600 ring-1 ring-neutral-200 hover:bg-neutral-50'
                    }`}
                  >
                    {f.label} ({count})
                  </button>
                );
              })}
            </div>
            {filteredRequests.length === 0 ? (
              <EmptyState
                icon={<Clock size={24} />}
                title={
                  myIncomingRequests.length === 0
                    ? 'No rental requests yet'
                    : `No ${requestFilter} requests`
                }
                description={
                  myIncomingRequests.length === 0
                    ? 'Requests from nearby farmers for your listed equipment will appear here.'
                    : 'Switch filters to view requests with other statuses.'
                }
                action={
                  myIncomingRequests.length > 0 ? (
                    <Button variant="outline" onClick={() => setRequestFilter('all')}>
                      Show all
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              <ul className="space-y-3">
                {filteredRequests.map((r) => {
                  const returnRequested = Boolean(r.returnRequestedByRenterAt);
                  return (
                    <li
                      key={r.id}
                      className="flex flex-col gap-4 rounded-2xl border border-neutral-200 bg-white p-4 shadow-soft sm:flex-row sm:items-center"
                    >
                      {r.equipmentImage && (
                        <img
                          src={r.equipmentImage}
                          alt=""
                          className="h-24 w-full rounded-xl object-cover sm:h-20 sm:w-28"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to={`/equipment/${r.equipmentId}`}
                            className="truncate font-semibold text-neutral-900 hover:text-primary-700 hover:underline"
                          >
                            {r.equipmentName}
                          </Link>
                          <RequestStatusBadge status={r.status} />
                          {r.status === 'approved' && returnRequested && (
                            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                              Return Requested
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-neutral-600">
                          Renter: {r.renterName}
                          {r.renterPhone ? (
                            <>
                              {' · '}
                              <a
                                href={`tel:${r.renterPhone.replace(/[^+\d]/g, '')}`}
                                className="inline-flex items-center gap-1 font-medium text-primary-700 hover:underline"
                              >
                                <Phone size={11} /> {r.renterPhone}
                              </a>
                            </>
                          ) : null}
                        </p>
                        <p className="mt-1 flex flex-wrap gap-x-4 text-xs text-neutral-500">
                          <span className="inline-flex items-center gap-1">
                            <CalendarDays size={12} /> {formatIsoDate(r.startDate)} → {formatIsoDate(r.endDate)} · {r.days} {r.days === 1 ? 'day' : 'days'}
                          </span>
                          <span className="font-semibold text-neutral-800">${r.totalPrice}</span>
                        </p>
                        {r.message && (
                          <p className="mt-1.5 text-xs italic text-neutral-500">“{r.message}”</p>
                        )}
                      </div>
                      {r.status === 'pending' && (
                        <div className="flex shrink-0 gap-2">
                          <Button
                            size="sm"
                            disabled={busyId === r.id}
                            icon={<CheckCircle2 size={14} />}
                            onClick={() =>
                              void runAction(r.id, async () => {
                                await approveRental(r.id);
                                setFeedback(`Approved ${r.renterName}’s request for ${r.equipmentName}.`);
                              })
                            }
                          >
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busyId === r.id}
                            icon={<XCircle size={14} />}
                            onClick={() =>
                              void runAction(r.id, async () => {
                                await declineRental(r.id);
                                setFeedback(`Declined ${r.renterName}’s request.`);
                              })
                            }
                          >
                            Decline
                          </Button>
                        </div>
                      )}
                      {r.status === 'approved' && (
                        <div className="flex shrink-0 flex-wrap items-center gap-2">
                          {returnRequested ? (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={busyId === r.id}
                              onClick={() =>
                                void runAction(r.id, async () => {
                                  await completeRental(r.id);
                                  setFeedback(`Confirmed return and completed ${r.equipmentName} rental.`);
                                })
                              }
                            >
                              {busyId === r.id ? 'Completing…' : 'Confirm Return & Complete'}
                            </Button>
                          ) : (
                            <span className="rounded-lg bg-neutral-100 px-3 py-1.5 text-xs font-medium text-neutral-600">
                              Awaiting renter return request
                            </span>
                          )}
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={busyId === r.id}
                            onClick={() =>
                              void runAction(r.id, async () => {
                                await cancelRental(r.id);
                                setFeedback(`Cancelled rental for ${r.equipmentName}.`);
                              })
                            }
                          >
                            Cancel
                          </Button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section aria-labelledby="owner-fleet-heading">
            <div className="mb-5 flex items-center justify-between gap-3">
              <h2
                id="owner-fleet-heading"
                className="font-display text-xl font-semibold text-neutral-900"
              >
                My Equipment Fleet
              </h2>
              <Button size="sm" variant="outline" icon={<Plus size={15} />} onClick={openAddModal}>
                Add Listing
              </Button>
            </div>
            {myEquipment.length === 0 ? (
              <EmptyState
                icon={<Tractor size={24} />}
                title="No equipment listed yet"
                description="Add your idle tractors, harvesters, or tools to start receiving rental requests."
                action={
                  <Button icon={<Plus size={15} />} onClick={openAddModal}>
                    Add Your First Equipment
                  </Button>
                }
              />
            ) : (
              <ul className="space-y-3">
                {myEquipment.map((item) => (
                  <li
                    key={item.id}
                    className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-soft"
                  >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                      <img
                        src={item.images[0]}
                        alt={item.name}
                        className="h-24 w-full rounded-xl object-cover sm:h-20 sm:w-28"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to={`/equipment/${item.id}`}
                            className="truncate font-semibold text-neutral-900 hover:text-primary-700 hover:underline"
                          >
                            {item.name}
                          </Link>
                          <AvailabilityBadge
                            status={item.availability}
                            isBookedToday={item.isBookedToday}
                          />
                        </div>
                        <p className="mt-1 text-xs text-neutral-500">
                          {item.category} · {item.year} · {item.location} · ${item.pricePerDay}/day
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <select
                          aria-label={`Availability for ${item.name}`}
                          value={item.availability}
                          disabled={busyId === item.id}
                          onChange={(e) => {
                            const nextStatus = e.target.value as AvailabilityStatus;
                            void runAction(item.id, async () => {
                              await setEquipmentAvailability(item.id, nextStatus);
                              setFeedback(`Updated operational status for “${item.name}”.`);
                            });
                          }}
                          className="rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-700"
                        >
                          <option value="available">Available</option>
                          <option value="maintenance">Maintenance</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          aria-label={`Edit ${item.name}`}
                          className="rounded-lg p-2 text-neutral-500 transition-colors hover:bg-primary-50 hover:text-primary-700"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(item.id)}
                          aria-label={`Remove ${item.name}`}
                          className="rounded-lg p-2 text-neutral-400 transition-colors hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>

                    {confirmDeleteId === item.id && (
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
                        <span>Remove “{item.name}” from the marketplace?</span>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="danger"
                            disabled={busyId === item.id}
                            onClick={() =>
                              void runAction(item.id, async () => {
                                await deleteEquipment(item.id);
                                setConfirmDeleteId(null);
                                setFeedback(`Removed “${item.name}” from your fleet.`);
                              })
                            }
                          >
                            Remove
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-soft">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-neutral-900">
                <Bell size={17} className="text-primary-700" />
                Owner Notifications
              </h2>
              {unreadNotificationsCount > 0 && (
                <button
                  type="button"
                  onClick={() => void markAllNotificationsRead()}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary-700 hover:underline"
                >
                  <CheckCheck size={13} />
                  Mark all read
                </button>
              )}
            </div>
            {notifications.length === 0 ? (
              <p className="mt-4 text-sm text-neutral-500">No notifications yet.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {notifications.map((n) => (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => void markNotificationRead(n.id)}
                      className={`w-full rounded-xl p-3 text-left transition-colors hover:bg-neutral-100 ${
                        !n.read ? 'bg-primary-50' : 'bg-neutral-50'
                      }`}
                    >
                      <p className="text-sm font-semibold text-neutral-900">{n.title}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-neutral-600">{n.body}</p>
                      <p className="mt-1 text-[11px] text-neutral-400">{n.time}</p>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => {
          if (!saving && !uploadingImages) setModalOpen(false);
        }}
        title={editingItem ? `Edit — ${editingItem.name}` : 'List New Equipment'}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSaveEquipment} noValidate className="space-y-4">
          {modalError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700 ring-1 ring-red-200"
            >
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <span>{modalError}</span>
            </div>
          )}

          <div>
            <label htmlFor="eq-name" className="input-label">Equipment Name</label>
            <input
              id="eq-name"
              className={inputClass('name')}
              placeholder="e.g. John Deere 6120M Tractor"
              value={form.name}
              onChange={(e) => setField('name', e.target.value)}
              aria-invalid={!!errors.name}
            />
            {errors.name && (
              <p role="alert" className="form-error flex items-center gap-1">
                <AlertCircle size={13} /> {errors.name}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="eq-cat" className="input-label">Category</label>
              <select
                id="eq-cat"
                className="input-field"
                value={form.category}
                onChange={(e) => setField('category', e.target.value as EquipmentCategory)}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="eq-price" className="input-label">Daily Rate ($)</label>
              <input
                id="eq-price"
                type="number"
                min={1}
                className={inputClass('pricePerDay')}
                value={form.pricePerDay}
                onChange={(e) => setField('pricePerDay', Number(e.target.value))}
                aria-invalid={!!errors.pricePerDay}
              />
              {errors.pricePerDay && (
                <p role="alert" className="form-error flex items-center gap-1">
                  <AlertCircle size={13} /> {errors.pricePerDay}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="eq-year" className="input-label">Model Year</label>
              <input
                id="eq-year"
                type="number"
                min={1950}
                max={new Date().getFullYear() + 1}
                className={inputClass('year')}
                value={form.year}
                onChange={(e) => setField('year', Math.floor(Number(e.target.value)))}
                aria-invalid={!!errors.year}
              />
              {errors.year && (
                <p role="alert" className="form-error flex items-center gap-1">
                  <AlertCircle size={13} /> {errors.year}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="eq-avail" className="input-label">Operational Status</label>
              <select
                id="eq-avail"
                className="input-field"
                value={form.availability}
                onChange={(e) => setField('availability', e.target.value as AvailabilityStatus)}
              >
                <option value="available">Available</option>
                <option value="maintenance">Under Maintenance</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="eq-loc" className="input-label">Location</label>
            <input
              id="eq-loc"
              className={inputClass('location')}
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
            <label htmlFor="eq-desc" className="input-label">Description</label>
            <textarea
              id="eq-desc"
              rows={3}
              className={`${inputClass('description')} resize-none`}
              placeholder="Condition, horsepower, included attachments..."
              value={form.description}
              onChange={(e) => setField('description', e.target.value)}
              aria-invalid={!!errors.description}
            />
            {errors.description && (
              <p role="alert" className="form-error flex items-center gap-1">
                <AlertCircle size={13} /> {errors.description}
              </p>
            )}
          </div>

          {/* Equipment photos (1-3) */}
          <div>
            <div className="flex items-center justify-between">
              <label className="input-label">
                Equipment Photos ({imageItems.length}/{MAX_IMAGES})
              </label>
              <span className="text-xs text-neutral-400">JPEG, PNG, WebP · max 5 MB each</span>
            </div>

            {imageItems.length > 0 && (
              <div className="mb-3 grid grid-cols-3 gap-2.5">
                {imageItems.map((img, idx) => (
                  <div
                    key={`${img.url}-${idx}`}
                    className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-neutral-200 bg-neutral-100"
                  >
                    <img src={img.url} alt={`Equipment photo ${idx + 1}`} className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => void handleRemoveImage(idx)}
                      aria-label={`Remove photo ${idx + 1}`}
                      className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-neutral-900/75 text-white transition-colors hover:bg-red-600"
                    >
                      <X size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {imageItems.length < MAX_IMAGES && (
              <div className="space-y-2.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  className="hidden"
                  onChange={(e) => void handleImageFilesSelected(e.target.files)}
                />
                <button
                  type="button"
                  disabled={uploadingImages}
                  onClick={() => fileInputRef.current?.click()}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-neutral-300 bg-neutral-50 px-4 py-3 text-sm font-semibold text-primary-700 transition-colors hover:border-primary-400 hover:bg-primary-50/40 disabled:opacity-60"
                >
                  {uploadingImages ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Upload size={16} />
                  )}
                  {uploadingImages ? 'Uploading to Cloudinary…' : 'Upload Equipment Photos'}
                </button>

                {backendStatus?.cloudinary === 'unconfigured' && (
                  <div className="flex gap-2">
                    <input
                      type="url"
                      className="input-field text-xs"
                      placeholder="Or paste HTTPS image URL (Cloudinary unconfigured)"
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                    />
                    <Button type="button" size="sm" variant="outline" onClick={handleAddImageUrl}>
                      Add URL
                    </Button>
                  </div>
                )}
              </div>
            )}

            {(imageUploadError || errors.images) && (
              <p role="alert" className="form-error flex items-center gap-1">
                <AlertCircle size={13} /> {imageUploadError || errors.images}
              </p>
            )}
          </div>

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Button
              variant="ghost"
              onClick={() => setModalOpen(false)}
              disabled={saving || uploadingImages}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={saving || uploadingImages}
              icon={saving ? <Loader2 size={17} className="animate-spin" /> : <Tractor size={17} />}
            >
              {saving ? 'Saving…' : editingItem ? 'Save Changes' : 'Publish Listing'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
