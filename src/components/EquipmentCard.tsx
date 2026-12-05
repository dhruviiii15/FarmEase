import { useState } from 'react';
import { MapPin, Star, Heart, ArrowRight } from 'lucide-react';
import type { Equipment } from '@/types';
import { Link, useNavigate } from '@/router';
import { AvailabilityBadge } from '@/components/Badges';
import { useApp } from '@/context/AppContext';

interface EquipmentCardProps {
  equipment: Equipment;
  showSave?: boolean;
}

export default function EquipmentCard({ equipment, showSave = true }: EquipmentCardProps) {
  const { navigate } = useNavigate();
  const { loggedIn, savedEquipmentIds, toggleSaveEquipment } = useApp();
  const [saving, setSaving] = useState(false);

  const saved = savedEquipmentIds.includes(equipment.id);
  const openDetail = () => navigate(`/equipment/${equipment.id}`);
  const hasReviews = equipment.rating != null && equipment.reviews > 0;

  const handleToggleSave = async () => {
    if (!loggedIn) {
      navigate('/login');
      return;
    }
    if (saving) return;
    setSaving(true);
    try {
      await toggleSaveEquipment(equipment.id);
    } catch {
      // Ignore transient toggle errors silently on card button
    } finally {
      setSaving(false);
    }
  };

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-lifted">
      {/* Image */}
      <div className="relative aspect-[4/3] overflow-hidden bg-neutral-100">
        <button
          onClick={openDetail}
          className="block h-full w-full"
          aria-label={`View details for ${equipment.name}`}
        >
          <img
            src={equipment.images[0]}
            alt={equipment.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </button>

        {/* Availability badge */}
        <div className="absolute left-3 top-3">
          <AvailabilityBadge
            status={equipment.availability}
            isBookedToday={equipment.isBookedToday}
            availableForRequestedDates={equipment.availableForRequestedDates}
          />
        </div>

        {/* Save button */}
        {showSave && (
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleToggleSave()}
            aria-label={saved ? `Remove ${equipment.name} from saved` : `Save ${equipment.name}`}
            aria-pressed={saved}
            className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full backdrop-blur transition-all disabled:opacity-60 ${
              saved
                ? 'bg-red-500 text-white'
                : 'bg-white/90 text-neutral-600 hover:bg-white hover:text-red-500'
            }`}
          >
            <Heart size={15} fill={saved ? 'currentColor' : 'none'} />
          </button>
        )}
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col p-5">
        {/* Category + rating row */}
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-secondary-600">
            {equipment.category}
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-neutral-500">
            <Star
              size={12}
              className={hasReviews ? 'fill-amber-400 text-amber-400' : 'text-neutral-300'}
            />
            {hasReviews
              ? `${equipment.rating!.toFixed(1)} (${equipment.reviews})`
              : 'No reviews'}
          </span>
        </div>

        {/* Title */}
        <button onClick={openDetail} className="mt-2 text-left">
          <h3 className="font-display text-lg font-semibold leading-snug text-neutral-900 transition-colors group-hover:text-primary-700">
            {equipment.name}
          </h3>
        </button>

        {/* Description */}
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-neutral-500">
          {equipment.description}
        </p>

        {/* Location */}
        <div className="mt-3 flex items-center gap-1.5 text-sm text-neutral-500">
          <MapPin size={14} className="shrink-0 text-primary-500" />
          <span className="truncate">{equipment.location}</span>
        </div>

        {/* Price + CTA — pushed to bottom */}
        <div className="mt-auto flex items-center justify-between gap-3 border-t border-neutral-100 pt-4">
          <div className="leading-none">
            <span className="font-display text-2xl font-semibold text-neutral-900">
              ${equipment.pricePerDay}
            </span>
            <span className="ml-0.5 text-sm text-neutral-400">/day</span>
          </div>
          <Link
            to={`/equipment/${equipment.id}`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary-700 px-4 py-2 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-primary-800"
          >
            View
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </article>
  );
}
