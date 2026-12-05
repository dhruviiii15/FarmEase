import { useEffect, useMemo, useState } from 'react';
import {
  Search,
  SlidersHorizontal,
  Tractor,
  ChevronDown,
  AlertCircle,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import type { Equipment, EquipmentCategory } from '@/types';
import { useApp } from '@/context/AppContext';
import { useNavigate } from '@/router';
import { api, getFriendlyErrorMessage } from '@/services/api';
import { todayIstIso } from '@/utils/date';
import EquipmentCard from '@/components/EquipmentCard';
import EmptyState from '@/components/EmptyState';
import PageHeader from '@/components/PageHeader';
import Button from '@/components/Button';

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
  const { equipment, dataLoading, dataError, refreshEquipment } = useApp();
  const { route } = useNavigate();

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<EquipmentCategory | 'All'>('All');
  const [sort, setSort] = useState<SortValue>('recommended');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [dateFilteredItems, setDateFilteredItems] = useState<Equipment[] | null>(null);
  const [dateFilterLoading, setDateFilterLoading] = useState(false);
  const [dateFilterError, setDateFilterError] = useState('');
  const [dateRetryTick, setDateRetryTick] = useState(0);

  useEffect(() => {
    if (route.name === 'browse') {
      const requested = route.category;
      if (requested && CATEGORIES.includes(requested as EquipmentCategory | 'All')) {
        setCategory(requested as EquipmentCategory | 'All');
      } else {
        setCategory('All');
      }
    }
  }, [route]);

  useEffect(() => {
    if (!startDate || !endDate) {
      setDateFilteredItems(null);
      setDateFilterError('');
      return;
    }
    if (endDate <= startDate) {
      setDateFilterError('End date must be after start date.');
      setDateFilteredItems(null);
      return;
    }

    let cancelled = false;
    setDateFilterLoading(true);
    setDateFilterError('');
    void api.equipment
      .list({
        startDate,
        endDate,
        availableOnly,
        limit: 50,
      })
      .then((res) => {
        if (!cancelled) setDateFilteredItems(res.items);
      })
      .catch((err) => {
        if (!cancelled) {
          setDateFilterError(getFriendlyErrorMessage(err, 'Unable to check date availability.'));
        }
      })
      .finally(() => {
        if (!cancelled) setDateFilterLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [startDate, endDate, availableOnly, dateRetryTick]);

  const sourceList = dateFilteredItems ?? equipment;

  const filtered = useMemo(() => {
    let list = [...sourceList];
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
    if (availableOnly && !dateFilteredItems) {
      list = list.filter((e) => e.availability === 'available');
    }
    switch (sort) {
      case 'price-asc':
        list.sort((a, b) => a.pricePerDay - b.pricePerDay);
        break;
      case 'price-desc':
        list.sort((a, b) => b.pricePerDay - a.pricePerDay);
        break;
      case 'rating':
        list.sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1));
        break;
      case 'newest':
        list.sort((a, b) => b.postedDate.localeCompare(a.postedDate));
        break;
      default:
        list.sort((a, b) => Number(b.popular ?? false) - Number(a.popular ?? false));
    }
    return list;
  }, [sourceList, query, category, sort, availableOnly, dateFilteredItems]);

  const activeError = dateFilterError || dataError;

  return (
    <div className="pb-24 md:pb-20">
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

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <input
                type="date"
                aria-label="Filter start date"
                min={todayIstIso()}
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="input-field w-auto py-2 text-xs"
              />
              <span className="text-xs text-neutral-400">to</span>
              <input
                type="date"
                aria-label="Filter end date"
                min={startDate || todayIstIso()}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="input-field w-auto py-2 text-xs"
              />
            </div>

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
        {activeError && (
          <div
            role="alert"
            className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900 ring-1 ring-amber-200"
          >
            <span className="flex items-center gap-2">
              <AlertCircle size={17} className="shrink-0 text-amber-600" />
              {activeError}
            </span>
            <Button
              size="sm"
              variant="outline"
              icon={<RefreshCw size={14} />}
              onClick={() => {
                if (dateFilterError) setDateRetryTick((t) => t + 1);
                void refreshEquipment();
              }}
            >
              Retry
            </Button>
          </div>
        )}

        <p className="mb-6 flex items-center gap-2 text-sm text-neutral-500" role="status">
          <SlidersHorizontal size={15} />
          {dataLoading || dateFilterLoading ? (
            <span className="inline-flex items-center gap-2">
              <Loader2 size={14} className="animate-spin" /> Loading equipment listings…
            </span>
          ) : (
            <>
              Showing {filtered.length} of {sourceList.length} listings
              {query && <> for “{query}”</>}
            </>
          )}
        </p>

        {!dataLoading && !dateFilterLoading && filtered.length === 0 ? (
          <EmptyState
            icon={<Tractor size={26} />}
            title={
              activeError
                ? 'Unable to load equipment listings'
                : 'No equipment matches your search'
            }
            description={
              activeError
                ? 'Check your filters or MongoDB Atlas connection and retry to browse live equipment listings.'
                : 'Try a different keyword, widen your category filter or clear the availability filter.'
            }
            action={
              <Button
                variant="outline"
                onClick={() => {
                  setQuery('');
                  setCategory('All');
                  setAvailableOnly(false);
                  setStartDate('');
                  setEndDate('');
                  if (dateFilterError) setDateRetryTick((t) => t + 1);
                  if (dataError) void refreshEquipment();
                }}
              >
                {activeError ? 'Retry' : 'Clear filters'}
              </Button>
            }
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
