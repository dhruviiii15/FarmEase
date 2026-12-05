import type { AvailabilityStatus, RentalRequestStatus } from '@/types';
import { Ban, CheckCircle2, Clock, Wrench, XCircle } from 'lucide-react';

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
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
        <Clock size={12} />
        Booked for dates
      </span>
    );
  }
  if (status === 'available' && isBookedToday) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-earth-200 px-2.5 py-0.5 text-xs font-semibold text-earth-800">
        <Clock size={12} />
        Booked today
      </span>
    );
  }
  if (status === 'maintenance') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700">
        <Wrench size={12} />
        Maintenance
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-secondary-100 px-2.5 py-0.5 text-xs font-semibold text-secondary-800">
      <CheckCircle2 size={12} />
      Available
    </span>
  );
}

const REQUEST_STYLES: Record<
  RentalRequestStatus,
  { label: string; classes: string; Icon: typeof Clock }
> = {
  pending:   { label: 'Pending',   classes: 'bg-amber-100 text-amber-800',      Icon: Clock },
  approved:  { label: 'Approved',  classes: 'bg-secondary-100 text-secondary-800', Icon: CheckCircle2 },
  declined:  { label: 'Declined',  classes: 'bg-red-100 text-red-700',          Icon: XCircle },
  cancelled: { label: 'Cancelled', classes: 'bg-neutral-200 text-neutral-600',  Icon: Ban },
  completed: { label: 'Completed', classes: 'bg-neutral-200 text-neutral-600',  Icon: CheckCircle2 },
};

export function RequestStatusBadge({ status }: { status: RentalRequestStatus }) {
  const s = REQUEST_STYLES[status] ?? REQUEST_STYLES.pending;
  const { Icon } = s;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${s.classes}`}
    >
      <Icon size={12} />
      {s.label}
    </span>
  );
}

export function CategoryBadge({ children }: { children: string }) {
  return (
    <span className="inline-flex items-center rounded-full bg-primary-50 px-2.5 py-0.5 text-xs font-semibold text-primary-800">
      {children}
    </span>
  );
}
