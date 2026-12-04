import { useState } from 'react';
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
} from 'lucide-react';
import { useNavigate, Link } from '@/router';
import { useApp } from '@/context/AppContext';
import { AvailabilityBadge } from '@/components/Badges';
import Button from '@/components/Button';
import Modal from '@/components/Modal';
import EquipmentCard from '@/components/EquipmentCard';
import EmptyState from '@/components/EmptyState';

function fmtDate(iso: string) {
  return new Date(iso + 'T00:00:00').toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function EquipmentDetailPage({ id }: { id: string }) {
  const { equipment, loggedIn, requestRental, savedEquipmentIds, toggleSaveEquipment } = useApp();
  const { navigate } = useNavigate();
  const item = equipment.find((e) => e.id === id);

  const [activeImage, setActiveImage] = useState(0);
  const [rentOpen, setRentOpen] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [days, setDays] = useState(1);
  const [message, setMessage] = useState('');
  const [rented, setRented] = useState(false);
  const [dateError, setDateError] = useState('');

  if (!item) {
    return (
      <div className="container-page py-24">
        <EmptyState
          icon={<ArrowLeft size={24} />}
          title="Equipment not found"
          description="This listing may have been removed or is no longer available."
          action={<Button onClick={() => navigate('/browse')}>Browse all equipment</Button>}
        />
      </div>
    );
  }

  const saved = savedEquipmentIds.includes(item.id);
  const total = item.pricePerDay * days;
  const related = equipment.filter((e) => e.id !== item.id && e.category === item.category).slice(0, 3);
  const relatedFallback = related.length === 0 ? equipment.filter((e) => e.id !== item.id).slice(0, 3) : related;

  const openRent = () => {
    if (!loggedIn) {
      navigate('/login');
      return;
    }
    setRentOpen(true);
  };

  const submitRent = () => {
    if (!startDate) {
      setDateError('Choose a start date.');
      return;
    }
    setDateError('');
    requestRental({ equipmentId: item.id, startDate, days, message: message.trim() || undefined });
    setRented(true);
  };

  return (
    <div className="pb-20">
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
              src={item.images[activeImage]}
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
            <AvailabilityBadge status={item.availability} />
            <span className="rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-800">
              {item.category}
            </span>
            <span className="inline-flex items-center gap-1 text-sm font-medium text-neutral-600">
              <Star size={15} className="fill-amber-400 text-amber-400" />
              {item.rating} · {item.reviews} reviews
            </span>
          </div>

          <h1 className="mt-3 font-display text-3xl font-semibold text-neutral-900 sm:text-4xl">{item.name}</h1>

          <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm text-neutral-500">
            <span className="inline-flex items-center gap-1.5">
              <MapPin size={15} className="text-primary-600" /> {item.location}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays size={15} className="text-primary-600" /> {item.year} model · listed{' '}
              {new Date(item.postedDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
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
                {item.owner.name.split(' ').map((n) => n[0]).join('')}
              </span>
              <div className="flex-1">
                <p className="flex items-center gap-1.5 font-semibold text-neutral-900">
                  {item.owner.name}
                  <BadgeCheck size={17} className="text-secondary-600" aria-label="Verified owner" />
                </p>
                <p className="text-sm text-neutral-500">
                  {item.owner.location} · member since {item.owner.joinedYear}
                </p>
                <p className="mt-1 inline-flex items-center gap-1 text-sm font-medium text-neutral-700">
                  <Star size={14} className="fill-amber-400 text-amber-400" />
                  {item.owner.rating} · {item.owner.reviews} reviews
                </p>
                <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-neutral-600">
                  <Phone size={14} className="text-primary-600" /> {item.owner.phone}
                </p>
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
                onClick={() => toggleSaveEquipment(item.id)}
                aria-label={saved ? 'Remove from saved' : 'Save equipment'}
                aria-pressed={saved}
                className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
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
                  {item.availability === 'available' ? 'Ready to rent now' : item.availability === 'rented' ? 'Booked — join waitlist' : 'In maintenance'}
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

            <div className="mt-6 space-y-3">
              {item.availability === 'available' ? (
                <Button size="lg" className="w-full" onClick={openRent}>
                  Rent Now
                </Button>
              ) : (
                <Button size="lg" className="w-full" disabled>
                  {item.availability === 'rented' ? 'Currently Rented' : 'Unavailable'}
                </Button>
              )}
              <Button size="lg" variant="outline" className="w-full">
                Contact Owner
              </Button>
            </div>

            <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-neutral-500">
              <ShieldCheck size={15} className="mt-0.5 shrink-0 text-secondary-600" />
              Verified owner, transparent pricing and secure checkout. Cancellation free up to
              48 hours before pickup.
            </p>
          </div>
        </aside>
      </div>

      {/* Related */}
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

      {/* Rent modal */}
      <Modal open={rentOpen} onClose={() => { setRentOpen(false); setRented(false); }} title={rented ? 'Request sent' : `Rent — ${item.name}`}>
        {rented ? (
          <div role="status" className="animate-fade-up py-4 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary-100 text-secondary-600">
              <CheckCircle2 size={28} />
            </span>
            <p className="mt-4 font-semibold text-neutral-900">Your rental request is in.</p>
            <p className="mx-auto mt-2 max-w-sm text-sm text-neutral-600">
              {item.owner.name} has been notified and will approve your request shortly. Track it
              anytime from your dashboard.
            </p>
            <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
              <Button onClick={() => navigate('/farmer-dashboard')}>Go to My Requests</Button>
              <Button variant="outline" onClick={() => { setRentOpen(false); setRented(false); }}>
                Keep Browsing
              </Button>
            </div>
          </div>
        ) : (
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              submitRent();
            }}
          >
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="rent-date" className="input-label">Start date</label>
                <input
                  id="rent-date"
                  type="date"
                  className={`input-field ${dateError ? 'border-red-400' : ''}`}
                  value={startDate}
                  min={new Date().toISOString().slice(0, 10)}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    setDateError('');
                  }}
                />
                {dateError && <p role="alert" className="form-error">{dateError}</p>}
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
                <span>Service fee (waived at launch)</span>
                <span className="font-semibold text-secondary-700">$0</span>
              </div>
              <div className="mt-2 flex justify-between border-t border-primary-100 pt-2 text-base font-semibold text-neutral-900">
                <span>Total</span>
                <span>${total}</span>
              </div>
            </div>
            <Button type="submit" size="lg" className="w-full">
              Send Rental Request
            </Button>
            <p className="text-center text-xs text-neutral-400">
              Demo preview — no payment is processed and no data is stored.
            </p>
          </form>
        )}
      </Modal>
    </div>
  );
}
