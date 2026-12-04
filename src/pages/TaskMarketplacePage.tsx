import { useMemo, useState } from 'react';
import {
  Search,
  Briefcase,
  ChevronDown,
  Plus,
  CheckCircle2,
  AlertCircle,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import type { FarmingTask } from '@/types';
import { useApp } from '@/context/AppContext';
import { useNavigate } from '@/router';
import TaskCard from '@/components/TaskCard';
import TaskFormModal from '@/components/TaskFormModal';
import EmptyState from '@/components/EmptyState';
import PageHeader from '@/components/PageHeader';
import Button from '@/components/Button';

const CATEGORIES: Array<FarmingTask['category'] | 'All'> = [
  'All',
  'Harvesting',
  'Planting',
  'Weeding',
  'Irrigation',
  'Livestock',
  'General Labor',
];

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest Posted' },
  { value: 'wage-desc', label: 'Wage: High to Low' },
  { value: 'wage-asc', label: 'Wage: Low to High' },
] as const;

type SortValue = (typeof SORT_OPTIONS)[number]['value'];

export default function TaskMarketplacePage() {
  const { tasks, loggedIn, dataLoading, dataError, refreshTasks } = useApp();
  const { navigate } = useNavigate();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<FarmingTask['category'] | 'All'>('All');
  const [sort, setSort] = useState<SortValue>('newest');
  const [postOpen, setPostOpen] = useState(false);
  const [banner, setBanner] = useState('');

  const filtered = useMemo(() => {
    let list = [...tasks];
    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.location.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q)
      );
    }
    if (category !== 'All') list = list.filter((t) => t.category === category);
    switch (sort) {
      case 'wage-desc':
        list.sort((a, b) => b.wage - a.wage);
        break;
      case 'wage-asc':
        list.sort((a, b) => a.wage - b.wage);
        break;
      default:
        list.sort((a, b) => b.postedDate.localeCompare(a.postedDate));
    }
    return list;
  }, [tasks, query, category, sort]);

  const handleOpenPost = () => {
    if (!loggedIn) {
      navigate('/login');
      return;
    }
    setPostOpen(true);
  };

  return (
    <div className="pb-24 md:pb-20">
      <PageHeader
        title="Find Farming Work"
        subtitle="Harvest crews, planting help, irrigation installs and more — posted by farmers who need hands this week."
        actions={
          <Button icon={<Plus size={17} />} onClick={handleOpenPost}>
            Post a Farming Task
          </Button>
        }
      />

      <div className="sticky top-16 z-30 border-b border-neutral-200 bg-earth-50/95 py-4 backdrop-blur">
        <div className="container-page flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input
              type="search"
              className="input-field pl-10"
              placeholder="Search by job title, crop or location…"
              aria-label="Search farming jobs"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-3">
            <label htmlFor="task-sort" className="sr-only">Sort jobs</label>
            <div className="relative">
              <select
                id="task-sort"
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
          </div>
        </div>

        <div className="container-page mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="tablist" aria-label="Job categories">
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

      <div className="container-page pt-8">
        {dataError && (
          <div
            role="alert"
            className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900 ring-1 ring-amber-200"
          >
            <span className="flex items-center gap-2">
              <AlertCircle size={17} className="shrink-0 text-amber-600" />
              {dataError}
            </span>
            <Button
              size="sm"
              variant="outline"
              icon={<RefreshCw size={14} />}
              onClick={() => void refreshTasks()}
            >
              Retry
            </Button>
          </div>
        )}

        {banner && (
          <div
            role="status"
            className="animate-fade-up mb-6 flex items-center justify-between gap-3 rounded-xl bg-secondary-50 px-4 py-3 text-sm font-medium text-secondary-800 ring-1 ring-secondary-200"
          >
            <span className="flex items-center gap-2">
              <CheckCircle2 size={17} className="shrink-0 text-secondary-600" />
              {banner}
            </span>
            <button
              type="button"
              onClick={() => setBanner('')}
              className="text-xs font-semibold text-secondary-700 hover:underline"
            >
              Dismiss
            </button>
          </div>
        )}

        <p className="mb-6 text-sm text-neutral-500" role="status">
          {dataLoading ? (
            <span className="inline-flex items-center gap-2">
              <Loader2 size={14} className="animate-spin" /> Loading farming jobs…
            </span>
          ) : (
            <>
              Showing {filtered.length} of {tasks.length} jobs
              {query && <> for “{query}”</>}
            </>
          )}
        </p>

        {!dataLoading && filtered.length === 0 ? (
          <EmptyState
            icon={<Briefcase size={26} />}
            title={dataError ? 'Unable to load farming tasks' : 'No jobs match your search'}
            description={
              dataError
                ? 'Connect MongoDB Atlas and retry to view live farming work postings.'
                : 'Try a broader keyword or another category — new jobs are posted every day.'
            }
            action={
              <Button
                variant="outline"
                onClick={() => {
                  setQuery('');
                  setCategory('All');
                  if (dataError) void refreshTasks();
                }}
              >
                {dataError ? 'Retry' : 'Clear filters'}
              </Button>
            }
          />
        ) : (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((t) => (
              <TaskCard key={t.id} task={t} />
            ))}
          </div>
        )}
      </div>

      <TaskFormModal
        open={postOpen}
        onClose={() => setPostOpen(false)}
        onSuccess={(title) => setBanner(`“${title}” has been posted to the Task Marketplace.`)}
      />
    </div>
  );
}
