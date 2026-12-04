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
  const { savedEquipmentIds, toggleSaveEquipment } = useApp();
  const saved = savedEquipmentIds.includes(equipment.id);
  const openDetail = () => navigate(`/equipment/${equipment.id}`);

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-lifted">
      <div className="relative aspect-[4/3] overflow-hidden">
        <button onClick={openDetail} className="block h-full w-full" aria-label={`View details for ${equipment.name}`}>
          <img
            src={equipment.images[0]}
            alt={equipment.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </button>
        <div className="absolute left-3 top-3">
          <AvailabilityBadge status={equipment.availability} />
        </div>
        {showSave && (
          <button
            onClick={() => toggleSaveEquipment(equipment.id)}
            aria-label={saved ? `Remove ${equipment.name} from saved` : `Save ${equipment.name}`}
            aria-pressed={saved}
            className={`absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full backdrop-blur transition-all ${
              saved ? 'bg-red-600 text-white' : 'bg-white/90 text-neutral-700 hover:bg-white hover:text-red-600'
            }`}
          >
            <Heart size={17} fill={saved ? 'currentColor' : 'none'} />
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-secondary-600">
            {equipment.category}
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-neutral-600">
            <Star size={13} className="fill-amber-400 text-amber-400" />
            {equipment.rating} ({equipment.reviews})
          </span>
        </div>

        <button onClick={openDetail} className="text-left">
          <h3 className="font-display text-lg font-semibold leading-snug text-neutral-900 transition-colors group-hover:text-primary-700">
            {equipment.name}
          </h3>
        </button>

        <p className="mt-2 line-clamp-2 text-sm text-neutral-500">{equipment.description}</p>

        <div className="mt-3 flex items-center gap-1.5 text-sm text-neutral-500">
          <MapPin size={15} className="shrink-0 text-primary-600" />
          {equipment.location}
        </div>

        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <div>
            <span className="font-display text-2xl font-semibold text-neutral-900">${equipment.pricePerDay}</span>
            <span className="text-sm text-neutral-500">/day</span>
          </div>
          <Link
            to={`/equipment/${equipment.id}`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary-700 px-4 py-2 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-primary-800"
          >
            Details
            <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    </article>
  );
}
