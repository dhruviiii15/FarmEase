import { useCallback, useEffect, useState } from 'react';
import {
  MapPin,
  Star,
  CalendarDays,
  Phone,
  ShieldCheck,
  ArrowLeft,
  Heart,
  CheckCircle2,
  BadgeCheck,
  AlertCircle,
  Loader2,
  Clock,
} from 'lucide-react';
import { useNavigate, Link } from '@/router';
import { useApp } from '@/context/AppContext';
import { AvailabilityBadge } from '@/components/Badges';
import Button from '@/components/Button';
import Modal from '@/components/Modal';
import EquipmentCard from '@/components/EquipmentCard';
import EmptyState from '@/components/EmptyState';
import { api, getFriendlyErrorMessage } from '@/services/api';
import { addDaysIso, formatIsoDate, rangesOverlap, todayIstIso } from '@/utils/date';
import type { Equipment } from '@/types';

export default function EquipmentDetailPage({ id }: { id: string }) {
  const { equipment, loggedIn, user, requestRental, savedEquipmentIds, toggleSaveEquipment } = useApp();
  const { navigate } = useNavigate();

  const cachedItem = equipment.find((e) => e.id === id) ?? null;
  const [detailItem, setDetailItem] = useState<Equipment | null>(cachedItem);
  const [loadingDetail, setLoadingDetail] = useState(true);
  const [detailError, setDetailError] = useState('');

  const [activeImage, setActiveImage] = useState(0);
  const [rentOpen, setRentOpen] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [days, setDays] = useState(1);
  const [message, setMessage] = useState('');
  const [submittingRent, setSubmittingRent] = useState(false);
  const [rented, setRented] = useState(false);
  const [dateError, setDateError] = useState('');
  const [savingFavorite, setSavingFavorite] = useState(false);

  const [contactOpen, setContactOpen] = useState(false);

  const loadDetail = useCallback(async () => {
    setLoadingDetail(true);
    setDetailError('');
    try {
      const fresh = await api.equipment.getById(id);
      setDetailItem(fresh);
    } catch (err) {
      setDetailError(getFriendlyErrorMessage(err, 'Equipment listing not found.'));
    } finally {
      setLoadingDetail(false);
    }
  }, [id]);

  useEffect(() => {
    setActiveImage(0);
    setRentOpen(false);
    setStartDate('');
    setDays(1);
    setMessage('');
    setSubmittingRent(false);
    setRented(false);
    setDateError('');
    setContactOpen(false);
    void loadDetail();
  }, [id, loggedIn, loadDetail]);

  useEffect(() => {
    setDetailItem((prev) => {
      if (prev && prev.id === id) return prev;
      return equipment.find((e) => e.id === id) ?? null;
    });
  }, [id, equipment]);

  const item = detailItem;

  if (loadingDetail && !item) {
    return (
      <div className="container-page flex items-center justify-center py-24">
        <Loader2 size={28} className="animate-spin text-primary-700" />
      </div>
    );
  }

  if (!item) {
    return (
      <div className="container-page py-24">
        <EmptyState
          icon={<ArrowLeft size={24} />}
          title="Equipment not found"
          description={detailError || 'This listing may have been removed or is no longer available.'}
          action={<Button onClick={() => navigate('/browse')}>Browse all equipment</Button>}
        />
      </div>
    );
  }

  const saved = savedEquipmentIds.includes(item.id);
  const isOwnListing = loggedIn && user.id === item.owner.id;
  const total = item.pricePerDay * days;
  const bookedRanges = item.bookedRanges ?? [];
  const endDatePreview = startDate ? addDaysIso(startDate, days) : '';
  const hasDateConflict = Boolean(
    startDate &&
      endDatePreview &&
      bookedRanges.some((r) => rangesOverlap(startDate, endDatePreview, r.startDate, r.endDate))
  );

  const itemHasReviews = item.rating != null && item.reviews > 0;
  const ownerHasReviews = item.owner.rating != null && item.owner.reviews > 0;

  const related = equipment.filter((e) => e.id !== item.id && e.category === item.category).slice(0, 3);
  const relatedFallback = related.length === 0 ? equipment.filter((e) => e.id !== item.id).slice(0, 3) : related;

  const openRent = () => {
    if (!loggedIn) {
      navigate('/login');
      return;
    }
    setDateError('');
    setRented(false);
    setRentOpen(true);
  };

  const handleToggleSave = async () => {
    if (!loggedIn) {
      navigate('/login');
      return;
    }
    if (savingFavorite) return;
    setSavingFavorite(true);
    try {
      await toggleSaveEquipment(item.id);
    } finally {
      setSavingFavorite(false);
    }
  };

  const submitRent = async () => {
    if (!startDate) {
      setDateError('Choose a start date.');
      return;
    }
    const todayIst = todayIstIso();
    if (startDate < todayIst) {
      setDateError(`Start date cannot be earlier than today (${todayIst}).`);
      return;
    }
    const computedEndDate = addDaysIso(startDate, days);
    if (bookedRanges.some((r) => rangesOverlap(startDate, computedEndDate, r.startDate, r.endDate))) {
      setDateError('Selected dates overlap an existing approved booking. Choose open dates.');
      return;
    }

    setDateError('');
    setSubmittingRent(true);
    try {
      await requestRental({
        equipmentId: item.id,
        startDate,
        endDate: computedEndDate,
        days,
        message: message.trim() || undefined,
      });
      setRented(true);
      await loadDetail();
    } catch (err) {
      setDateError(getFriendlyErrorMessage(err, 'Unable to submit rental request.'));
    } finally {
      setSubmittingRent(false);
    }
  };

  const ownerInitials = item.owner.name
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .join('');

  return (
    <div className="pb-24 md:pb-20">
      <div className="container-page pt-6">
        <Link to="/browse" className="inline-flex items-center gap-1.5 text-sm font-medium text-neutral-600 transition-colors hover:text-primary-700">
          <ArrowLeft size={16} />
          Back to Browse Tools
        </Link>
      </div>

      <div className="container-page mt-6 grid gap-10 lg:grid-cols-[1.6fr_1fr]">
        {/* Gallery + info */}
        <div>
          <div className="overflow-hidden rounded-2xl bg-neutral-200 shadow-soft">
            <img
              src={item.images[activeImage] ?? item.images[0]}
              alt={`${item.name} — photo ${activeImage + 1} of ${item.images.length}`}
              className="aspect-[16/10] w-full object-cover"
            />
          </div>
          {item.images.length > 1 && (
            <div className="mt-3 flex gap-3">
              {item.images.map((src, i) => (
                <button
                  key={src + i}
                  onClick={() => setActiveImage(i)}
                  aria-label={`Show photo ${i + 1}`}
                  aria-pressed={activeImage === i}
                  className={`overflow-hidden rounded-xl ring-2 transition-all ${
                    activeImage === i ? 'ring-primary-600' : 'ring-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={src} alt="" className="h-20 w-28 object-cover" />
                </button>
              ))}
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <AvailabilityBadge status={item.availability} isBookedToday={item.isBookedToday} />
            <span className="rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-800">
              {item.category}
            </span>
            <span className="inline-flex items-center gap-1 text-sm font-medium text-neutral-600">
              <Star
                size={15}
                className={itemHasReviews ? 'fill-amber-400 text-amber-400' : 'text-neutral-300'}
              />
              {itemHasReviews ? `${item.rating!.toFixed(1)} · ${item.reviews} reviews` : 'No reviews yet'}
            </span>
          </div>

          <h1 className="mt-3 font-display text-3xl font-semibold text-neutral-900 sm:text-4xl">{item.name}</h1>

          <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm text-neutral-500">
            <span className="inline-flex items-center gap-1.5">
              <MapPin size={15} className="text-primary-600" /> {item.location}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays size={15} className="text-primary-600" /> {item.year} model · listed{' '}
              {formatIsoDate(item.postedDate)}
            </span>
          </div>

          <section className="mt-8" aria-label="Description">
            <h2 className="font-display text-xl font-semibold text-neutral-900">About this equipment</h2>
            <p className="mt-3 leading-relaxed text-neutral-600">{item.description}</p>
          </section>

          <section className="mt-8 rounded-2xl border border-neutral-200 bg-white p-6" aria-label="Owner information">
            <h2 className="font-display text-xl font-semibold text-neutral-900">Meet the owner</h2>
            <div className="mt-4 flex items-start gap-4">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary-100 font-display text-lg font-semibold text-primary-800">
                {ownerInitials || 'FE'}
              </span>
              <div className="flex-1">
                <p className="flex items-center gap-1.5 font-semibold text-neutral-900">
                  {item.owner.name}
                  <BadgeCheck size={17} className="text-secondary-600" aria-label="Verified owner" />
                </p>
                <p className="text-sm text-neutral-500">
                  {item.owner.location || item.location} · member since {item.owner.joinedYear}
                </p>
                <p className="mt-1 inline-flex items-center gap-1 text-sm font-medium text-neutral-700">
                  <Star
                    size={14}
                    className={ownerHasReviews ? 'fill-amber-400 text-amber-400' : 'text-neutral-300'}
                  />
                  {ownerHasReviews
                    ? `${item.owner.rating!.toFixed(1)} · ${item.owner.reviews} reviews`
                    : 'No reviews yet'}
                </p>
                {item.owner.phone ? (
                  <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-neutral-600">
                    <Phone size={14} className="text-primary-600" />
                    <a href={`tel:${item.owner.phone.replace(/[^+\d]/g, '')}`} className="hover:underline">
                      {item.owner.phone}
                    </a>
                  </p>
                ) : (
                  <p className="mt-2 text-xs text-neutral-500">
                    <Link to="/login" className="font-semibold text-primary-700 hover:underline">
                      Sign in
                    </Link>{' '}
                    to view the owner&apos;s phone number.
                  </p>
                )}
              </div>
            </div>
          </section>
        </div>

        {/* Booking card */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-soft">
            <div className="flex items-end justify-between">
              <div>
                <span className="font-display text-3xl font-semibold text-neutral-900">${item.pricePerDay}</span>
                <span className="text-neutral-500">/day</span>
              </div>
              <button
                type="button"
                disabled={savingFavorite}
                onClick={() => void handleToggleSave()}
                aria-label={saved ? 'Remove from saved' : 'Save equipment'}
                aria-pressed={saved}
                className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors disabled:opacity-60 ${
                  saved ? 'bg-red-50 text-red-600' : 'bg-neutral-100 text-neutral-500 hover:text-red-600'
                }`}
              >
                <Heart size={18} fill={saved ? 'currentColor' : 'none'} />
              </button>
            </div>

            <dl className="mt-5 space-y-2.5 border-t border-neutral-100 pt-5 text-sm">
              <div className="flex justify-between">
                <dt className="text-neutral-500">Availability</dt>
                <dd className="font-semibold text-neutral-800">
                  {item.availability === 'maintenance'
                    ? 'Under maintenance'
                    : item.isBookedToday
                      ? 'Booked today · open dates available'
                      : 'Ready for booking'}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-neutral-500">Minimum rental</dt>
                <dd className="font-semibold text-neutral-800">1 day</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-neutral-500">Pickup</dt>
                <dd className="font-semibold text-neutral-800">{item.location}</dd>
              </div>
            </dl>

            {bookedRanges.length > 0 && (
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs">
                <p className="flex items-center gap-1.5 font-semibold text-amber-900">
                  <Clock size={13} /> Upcoming booked dates
                </p>
                <ul className="mt-2 space-y-1 text-amber-800">
                  {bookedRanges.slice(0, 5).map((r, i) => (
                    <li key={`${r.startDate}-${r.endDate}-${i}`}>
                      {formatIsoDate(r.startDate)} → {formatIsoDate(r.endDate)}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-6 space-y-3">
              {isOwnListing ? (
                <Button
                  size="lg"
                  variant="outline"
                  className="w-full"
                  onClick={() => navigate('/owner-dashboard')}
                >
                  Manage in Owner Dashboard
                </Button>
              ) : item.availability === 'available' ? (
                <Button size="lg" className="w-full" onClick={openRent}>
                  Rent Now
                </Button>
              ) : (
                <Button size="lg" className="w-full" disabled>
                  Under Maintenance
                </Button>
              )}
              {!isOwnListing && (
                <Button
                  size="lg"
                  variant="outline"
                  className="w-full"
                  onClick={() => setContactOpen(true)}
                >
                  Contact Owner
                </Button>
              )}
            </div>

            <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-neutral-500">
              <ShieldCheck size={15} className="mt-0.5 shrink-0 text-secondary-600" />
              Verified owner, transparent daily pricing, and date-conflict protected booking.
            </p>
          </div>
        </aside>
      </div>

      {/* Related */}
      {relatedFallback.length > 0 && (
        <section className="container-page mt-16" aria-labelledby="related-heading">
          <h2 id="related-heading" className="mb-6 font-display text-2xl font-semibold text-neutral-900">
            Similar equipment
          </h2>
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {relatedFallback.map((e) => (
              <EquipmentCard key={e.id} equipment={e} />
            ))}
          </div>
        </section>
      )}

      {/* Rent modal */}
      <Modal
        open={rentOpen}
        onClose={() => {
          if (submittingRent) return;
          setRentOpen(false);
          setRented(false);
        }}
        title={rented ? 'Request sent' : `Rent — ${item.name}`}
      >
        {rented ? (
          <div role="status" className="animate-fade-up py-4 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary-100 text-secondary-600">
              <CheckCircle2 size={28} />
            </span>
            <p className="mt-4 font-semibold text-neutral-900">Your rental request is in.</p>
            <p className="mx-auto mt-2 max-w-sm text-sm text-neutral-600">
              {item.owner.name} has been notified and will review your request shortly. Track it
              anytime from your dashboard.
            </p>
            <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
              <Button onClick={() => navigate('/farmer-dashboard')}>Go to My Requests</Button>
              <Button
                variant="outline"
                onClick={() => {
                  setRentOpen(false);
                  setRented(false);
                }}
              >
                Keep Browsing
              </Button>
            </div>
          </div>
        ) : (
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              void submitRent();
            }}
          >
            {bookedRanges.length > 0 && (
              <div className="rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                <p className="font-semibold">Already booked dates (choose other dates):</p>
                <p className="mt-1 text-amber-800">
                  {bookedRanges
                    .slice(0, 4)
                    .map((r) => `${formatIsoDate(r.startDate)}–${formatIsoDate(r.endDate)}`)
                    .join(' · ')}
                </p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="rent-date" className="input-label">Start date</label>
                <input
                  id="rent-date"
                  type="date"
                  className={`input-field ${dateError || hasDateConflict ? 'border-red-400' : ''}`}
                  value={startDate}
                  min={todayIstIso()}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    setDateError('');
                  }}
                />
              </div>
              <div>
                <label htmlFor="rent-days" className="input-label">Days</label>
                <input
                  id="rent-days"
                  type="number"
                  min={1}
                  max={60}
                  className="input-field"
                  value={days}
                  onChange={(e) => setDays(Math.max(1, Math.min(60, Number(e.target.value) || 1)))}
                />
              </div>
            </div>

            {endDatePreview && (
              <p className="text-xs text-neutral-500">
                Rental window: <span className="font-semibold text-neutral-800">{formatIsoDate(startDate)} → {formatIsoDate(endDatePreview)}</span>
              </p>
            )}

            {(dateError || hasDateConflict) && (
              <p role="alert" className="form-error flex items-center gap-1">
                <AlertCircle size={13} />{' '}
                {dateError || 'Selected dates overlap an existing approved booking.'}
              </p>
            )}

            <div>
              <label htmlFor="rent-msg" className="input-label">
                Message to owner <span className="font-normal text-neutral-400">(optional)</span>
              </label>
              <textarea
                id="rent-msg"
                rows={3}
                className="input-field resize-none"
                placeholder="Anything the owner should know — pickup time, job type…"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </div>

            <div className="rounded-xl bg-primary-50 px-4 py-3 text-sm">
              <div className="flex justify-between text-neutral-600">
                <span>${item.pricePerDay} × {days} {days === 1 ? 'day' : 'days'}</span>
                <span className="font-semibold text-neutral-900">${total}</span>
              </div>
              <div className="mt-1 flex justify-between text-neutral-600">
                <span>Service fee</span>
                <span className="font-semibold text-secondary-700">$0</span>
              </div>
              <div className="mt-2 flex justify-between border-t border-primary-100 pt-2 text-base font-semibold text-neutral-900">
                <span>Estimated Total</span>
                <span>${total}</span>
              </div>
            </div>

            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={submittingRent}
              icon={submittingRent ? <Loader2 size={16} className="animate-spin" /> : undefined}
            >
              {submittingRent ? 'Sending Request…' : 'Send Rental Request'}
            </Button>
          </form>
        )}
      </Modal>

      {/* Contact owner modal */}
      <Modal
        open={contactOpen}
        onClose={() => setContactOpen(false)}
        title={`Contact ${item.owner.name}`}
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3 rounded-xl bg-earth-50 p-3.5 ring-1 ring-neutral-200">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-100 font-display text-sm font-semibold text-primary-800">
                {ownerInitials || 'FE'}
              </span>
              <div>
                <p className="text-sm font-semibold text-neutral-900">{item.owner.name}</p>
                <p className="text-xs text-neutral-500">{item.owner.location || item.location}</p>
              </div>
            </div>
            {item.owner.phone && (
              <a
                href={`tel:${item.owner.phone.replace(/[^+\d]/g, '')}`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-primary-700 ring-1 ring-neutral-200 hover:bg-primary-50"
              >
                <Phone size={13} />
                {item.owner.phone}
              </a>
            )}
          </div>

          {!loggedIn ? (
            <div className="space-y-3 rounded-xl border border-neutral-200 bg-white p-4 text-sm text-neutral-600">
              <p>
                Sign in to view the owner&apos;s direct phone number or send a rental request with
                questions about pickup and attachments.
              </p>
              <Button
                className="w-full"
                onClick={() => {
                  setContactOpen(false);
                  navigate('/login');
                }}
              >
                Sign In to Contact Owner
              </Button>
            </div>
          ) : (
            <div className="space-y-3 text-sm text-neutral-600">
              <p>
                You can call {item.owner.name} directly{item.owner.phone ? ` at ${item.owner.phone}` : ''},
                or send a rental request with your questions attached so the owner receives an in-app
                notification.
              </p>
              {item.availability === 'available' && (
                <Button
                  className="w-full"
                  onClick={() => {
                    setContactOpen(false);
                    openRent();
                  }}
                >
                  Open Rental Request Form
                </Button>
              )}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
