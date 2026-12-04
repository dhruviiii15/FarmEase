import { useMemo, useState } from 'react';
import { Search, SlidersHorizontal, Tractor, ChevronDown } from 'lucide-react';
import type { EquipmentCategory } from '@/types';
import { useApp } from '@/context/AppContext';
import EquipmentCard from '@/components/EquipmentCard';
import EmptyState from '@/components/EmptyState';
import PageHeader from '@/components/PageHeader';

const CATEGORIES: Array<EquipmentCategory | 'All'> = [
  'All',
  'Tractors',
  'Harvesters',
  'Seed Drills',
  'Cultivators',
  'Irrigation',
  'Other Tools',
];

const SORT_OPTIONS = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'rating', label: 'Highest Rated' },
  { value: 'newest', label: 'Newest Listings' },
] as const;

type SortValue = (typeof SORT_OPTIONS)[number]['value'];

export default function EquipmentMarketplacePage() {
  const { equipment } = useApp();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<EquipmentCategory | 'All'>('All');
  const [sort, setSort] = useState<SortValue>('recommended');
  const [availableOnly, setAvailableOnly] = useState(false);

  const filtered = useMemo(() => {
    let list = [...equipment];
    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (e) =>
          e.name.toLowerCase().includes(q) ||
          e.description.toLowerCase().includes(q) ||
          e.location.toLowerCase().includes(q) ||
          e.category.toLowerCase().includes(q)
      );
    }
    if (category !== 'All') list = list.filter((e) => e.category === category);
    if (availableOnly) list = list.filter((e) => e.availability === 'available');
    switch (sort) {
      case 'price-asc':
        list.sort((a, b) => a.pricePerDay - b.pricePerDay);
        break;
      case 'price-desc':
        list.sort((a, b) => b.pricePerDay - a.pricePerDay);
        break;
      case 'rating':
        list.sort((a, b) => b.rating - a.rating);
        break;
      case 'newest':
        list.sort((a, b) => b.postedDate.localeCompare(a.postedDate));
        break;
      default:
        list.sort((a, b) => Number(b.popular ?? false) - Number(a.popular ?? false));
    }
    return list;
  }, [equipment, query, category, sort, availableOnly]);

  return (
    <div className="pb-20">
      <PageHeader
        title="Browse Equipment"
        subtitle="Tractors, harvesters, seed drills and more — rented from verified owners near you."
      />

      {/* Search + filters */}
      <div className="sticky top-16 z-30 border-b border-neutral-200 bg-earth-50/95 py-4 backdrop-blur">
        <div className="container-page flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input
              type="search"
              className="input-field pl-10"
              placeholder="Search by name, type or location…"
              aria-label="Search equipment"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <div className="flex items-center gap-3">
            <label htmlFor="sort" className="sr-only">Sort results</label>
            <div className="relative">
              <select
                id="sort"
                className="input-field appearance-none pr-10 font-medium"
                value={sort}
                onChange={(e) => setSort(e.target.value as SortValue)}
              >
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
              <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400" />
            </div>

            <label className="flex cursor-pointer select-none items-center gap-2 whitespace-nowrap rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-sm font-medium text-neutral-700">
              <input
                type="checkbox"
                checked={availableOnly}
                onChange={(e) => setAvailableOnly(e.target.checked)}
                className="h-4 w-4 rounded border-neutral-300 text-primary-700 focus:ring-primary-600"
              />
              Available only
            </label>
          </div>
        </div>

        <div className="container-page mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="tablist" aria-label="Equipment categories">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              role="tab"
              aria-selected={category === c}
              onClick={() => setCategory(c)}
              className={`whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-medium transition-all ${
                category === c
                  ? 'bg-primary-700 text-white shadow-soft'
                  : 'bg-white text-neutral-600 ring-1 ring-neutral-200 hover:bg-neutral-50 hover:text-neutral-900'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Results */}
      <div className="container-page pt-8">
        <p className="mb-6 flex items-center gap-2 text-sm text-neutral-500" role="status">
          <SlidersHorizontal size={15} />
          Showing {filtered.length} of {equipment.length} listings
          {query && <> for “{query}”</>}
        </p>

        {filtered.length === 0 ? (
          <EmptyState
            icon={<Tractor size={26} />}
            title="No equipment matches your search"
            description="Try a different keyword, widen your category filter or clear the availability filter."
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {filtered.map((e) => (
              <EquipmentCard key={e.id} equipment={e} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
