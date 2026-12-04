import type { AvailabilityStatus, RentalRequestStatus } from '@/types';
import { AlertTriangle, Ban, CheckCircle2, Clock, Wrench, XCircle } from 'lucide-react';

const AVAILABILITY_STYLES: Record<AvailabilityStatus, { label: string; classes: string }> = {
  available: { label: 'Available', classes: 'bg-secondary-100 text-secondary-800' },
  maintenance: { label: 'Under Maintenance', classes: 'bg-red-100 text-red-700' },
};

export function AvailabilityBadge({
  status,
  isBookedToday = false,
  availableForRequestedDates,
}: {
  status: AvailabilityStatus;
  isBookedToday?: boolean;
  availableForRequestedDates?: boolean;
}) {
  if (status === 'available' && availableForRequestedDates === false) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
        <Clock size={13} />
        Booked for Dates
      </span>
    );
  }
  if (status === 'available' && isBookedToday) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-earth-200 px-3 py-1 text-xs font-semibold text-earth-800">
        <Clock size={13} />
        Booked Today
      </span>
    );
  }
  const s = AVAILABILITY_STYLES[status] ?? AVAILABILITY_STYLES.available;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${s.classes}`}>
      {status === 'available' && <CheckCircle2 size={13} />}
      {status === 'maintenance' && <Wrench size={13} />}
      {s.label}
    </span>
  );
}

const REQUEST_STYLES: Record<
  RentalRequestStatus,
  { label: string; classes: string; icon: typeof Clock }
> = {
  pending: { label: 'Pending', classes: 'bg-amber-100 text-amber-800', icon: Clock },
  approved: { label: 'Approved', classes: 'bg-secondary-100 text-secondary-800', icon: CheckCircle2 },
  declined: { label: 'Declined', classes: 'bg-red-100 text-red-700', icon: XCircle },
  cancelled: { label: 'Cancelled', classes: 'bg-neutral-200 text-neutral-700', icon: Ban },
  completed: { label: 'Completed', classes: 'bg-neutral-200 text-neutral-700', icon: CheckCircle2 },
};

export function RequestStatusBadge({ status }: { status: RentalRequestStatus }) {
  const s = REQUEST_STYLES[status] ?? REQUEST_STYLES.pending;
  const Icon = s.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${s.classes}`}>
      <Icon size={13} />
      {s.label}
    </span>
  );
}

export function CategoryBadge({ children }: { children: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-800">
      <AlertTriangle size={12} className="hidden" />
      {children}
    </span>
  );
}
