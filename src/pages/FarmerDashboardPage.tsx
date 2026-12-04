import { useMemo, useState } from 'react';
import {
  Tractor,
  Briefcase,
  ClipboardList,
  Wallet,
  Plus,
  Bell,
  Search,
  ChevronRight,
  MapPin,
  CalendarDays,
  User,
  XCircle,
  CheckCircle2,
  Clock,
  Wrench,
} from 'lucide-react';
import { Link } from '@/router';
import { useApp } from '@/context/AppContext';
import EquipmentCard from '@/components/EquipmentCard';
import Button from '@/components/Button';
import EmptyState from '@/components/EmptyState';
import { RequestStatusBadge, AvailabilityBadge } from '@/components/Badges';

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

const QUICK_ACTIONS = [
  { label: 'Rent Equipment', to: '/browse', icon: Tractor },
  { label: 'Find Work', to: '/tasks', icon: Briefcase },
  { label: 'Post a Task', to: '/tasks', icon: Plus },
  { label: 'My Profile', to: '/about', icon: User },
];

export default function FarmerDashboardPage() {
  const { userName, equipment, rentalRequests } = useApp();
  const [notifOpen, setNotifOpen] = useState(false);
  const [availableQuery, setAvailableQuery] = useState('');

  const activeRentals = myActiveRentals;
  const requests = rentalRequests;
  const unread = myNotifications.filter((n) => !n.read).length;

  const available = useMemo(() => {
    const q = availableQuery.trim().toLowerCase();
    return equipment
      .filter((e) => e.availability === 'available')
      .filter((e) => !q || e.name.toLowerCase().includes(q) || e.location.toLowerCase().includes(q))
      .slice(0, 6);
  }, [equipment, availableQuery]);

  const stats = [
    { label: 'Active Rentals', value: activeRentals.length, icon: Wallet, tone: 'bg-primary-100 text-primary-700' },
    { label: 'Pending Requests', value: requests.filter((r) => r.status === 'pending').length, icon: Clock, tone: 'bg-amber-100 text-amber-700' },
    { label: 'Tasks Posted', value: myPostedTasks.length, icon: ClipboardList, tone: 'bg-secondary-100 text-secondary-700' },
    { label: 'Open Jobs', value: equipment.filter((e) => e.availability === 'available').length, icon: Briefcase, tone: 'bg-earth-200 text-earth-800' },
  ];

  return (
    <div className="container-page py-8 pb-24 md:pb-16">
      {/* Welcome */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-secondary-600">{greeting()},</p>
          <h1 className="font-display text-3xl font-semibold text-neutral-900">{userName} Fielding</h1>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-neutral-500">
            <MapPin size={14} className="text-primary-600" /> Farmer · Springfield, IL
          </p>
        </div>
        <div className="relative">
          <button
            onClick={() => setNotifOpen(!notifOpen)}
            className="relative flex h-11 w-11 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-600 transition-colors hover:bg-neutral-50"
            aria-label={`Notifications${unread ? ` (${unread} unread)` : ''}`}
            aria-expanded={notifOpen}
          >
            <Bell size={19} />
            {unread > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                {unread}
              </span>
            )}
          </button>
          {notifOpen && (
            <div className="animate-fade-up absolute right-0 z-30 mt-2 w-80 overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-lifted sm:w-96">
              <div className="border-b border-neutral-100 px-5 py-3.5">
                <p className="font-semibold text-neutral-900">Notifications</p>
              </div>
              <ul className="max-h-80 overflow-y-auto">
                {myNotifications.map((n) => (
                  <li key={n.id} className={`flex gap-3 border-b border-neutral-50 px-5 py-3.5 ${!n.read ? 'bg-primary-50/50' : ''}`}>
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-100 text-primary-700">
                      {n.type === 'rental' ? <Tractor size={15} /> : n.type === 'task' ? <ClipboardList size={15} /> : <Bell size={15} />}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-neutral-900">{n.title}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-neutral-600">{n.body}</p>
                      <p className="mt-1 text-[11px] text-neutral-400">{n.time}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Stats */}
      <dl className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-soft">
            <dt className="flex items-center gap-3">
              <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${s.tone}`}>
                <s.icon size={18} />
              </span>
              <span className="text-xs font-medium text-neutral-500">{s.label}</span>
            </dt>
            <dd className="mt-3 font-display text-3xl font-semibold text-neutral-900">{s.value}</dd>
          </div>
        ))}
      </dl>

      {/* Quick actions */}
      <section className="mt-10" aria-label="Quick actions">
        <h2 className="font-display text-xl font-semibold text-neutral-900">Quick Actions</h2>
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {QUICK_ACTIONS.map((a) => (
            <Link
              key={a.label}
              to={a.to}
              className="group flex items-center gap-3 rounded-2xl border border-neutral-200 bg-white p-4 shadow-soft transition-all hover:-translate-y-0.5 hover:border-primary-300 hover:shadow-lifted"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-700 transition-colors group-hover:bg-primary-100">
                <a.icon size={18} />
              </span>
              <span className="text-sm font-semibold text-neutral-800">{a.label}</span>
            </Link>
          ))}
        </div>
      </section>

      <div className="mt-12 grid gap-10 lg:grid-cols-[1.7fr_1fr]">
        <div className="space-y-12">
          {/* My rental requests */}
          <section aria-labelledby="requests-heading">
            <div className="mb-5 flex items-center justify-between">
              <h2 id="requests-heading" className="font-display text-xl font-semibold text-neutral-900">
                My Rental Requests
              </h2>
              <Link to="/browse" className="inline-flex items-center gap-1 text-sm font-semibold text-primary-700 hover:underline">
                Rent more <ChevronRight size={15} />
              </Link>
            </div>
            {requests.length === 0 ? (
              <EmptyState
                icon={<Tractor size={24} />}
                title="No rental requests yet"
                description="Browse the marketplace and request the equipment you need."
                action={<Link to="/browse"><Button>Browse Equipment</Button></Link>}
              />
            ) : (
              <ul className="space-y-3">
                {requests.map((r) => (
                  <li key={r.id} className="flex flex-col gap-4 rounded-2xl border border-neutral-200 bg-white p-4 shadow-soft sm:flex-row sm:items-center">
                    <img src={r.equipmentImage} alt="" className="h-24 w-full rounded-xl object-cover sm:h-20 sm:w-28" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-neutral-900">{r.equipmentName}</p>
                      <p className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-neutral-500">
                        <span className="inline-flex items-center gap-1"><CalendarDays size={12} /> {r.startDate} · {r.days} {r.days === 1 ? 'day' : 'days'}</span>
                        <span className="font-semibold text-neutral-700">${r.totalPrice}</span>
                      </p>
                    </div>
                    <div className="shrink-0">
                      <RequestStatusBadge status={r.status} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Active rentals */}
          <section aria-labelledby="active-heading">
            <h2 id="active-heading" className="mb-5 font-display text-xl font-semibold text-neutral-900">
              My Active Rentals
            </h2>
            <ul className="space-y-3">
              {activeRentals.map((r) => (
                <li key={r.id} className="flex flex-col gap-4 rounded-2xl border border-secondary-200 bg-secondary-50/60 p-4 sm:flex-row sm:items-center">
                  <img src={r.image} alt="" className="h-24 w-full rounded-xl object-cover sm:h-20 sm:w-28" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-neutral-900">{r.equipmentName}</p>
                    <p className="mt-0.5 text-xs text-neutral-600">Owner: {r.owner}</p>
                    <p className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-neutral-500">
                      <span className="inline-flex items-center gap-1"><CalendarDays size={12} /> {r.startDate} → {r.endDate}</span>
                      <span className="font-semibold text-neutral-700">${r.totalPrice}</span>
                    </p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-secondary-100 px-3 py-1 text-xs font-semibold text-secondary-800">
                    <CheckCircle2 size={13} /> Confirmed
                  </span>
                </li>
              ))}
            </ul>
          </section>

          {/* Tasks posted */}
          <section aria-labelledby="posted-heading">
            <h2 id="posted-heading" className="mb-5 font-display text-xl font-semibold text-neutral-900">
              Farming Tasks I Posted
            </h2>
            <ul className="space-y-3">
              {myPostedTasks.map((t) => (
                <li key={t.id} className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-soft">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-neutral-900">{t.title}</p>
                      <p className="mt-1 text-xs text-neutral-500">
                        {t.location} · {t.duration} · needs {t.workersNeeded} workers
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        t.status === 'open'
                          ? 'bg-secondary-100 text-secondary-800'
                          : t.status === 'filled'
                            ? 'bg-primary-100 text-primary-800'
                            : 'bg-neutral-200 text-neutral-600'
                      }`}
                    >
                      {t.status === 'open' ? 'Open' : t.status === 'filled' ? 'Filled' : 'Closed'}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-neutral-100 pt-3">
                    <p className="text-xs text-neutral-500">
                      {t.applicants} {t.applicants === 1 ? 'applicant' : 'applicants'}
                    </p>
                    <p className="text-xs text-neutral-400">Posted {t.postedDate}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Sidebar: notifications + available tools */}
        <aside className="space-y-10">
          <section aria-labelledby="notif-heading" className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-soft">
            <h2 id="notif-heading" className="flex items-center gap-2 font-display text-lg font-semibold text-neutral-900">
              <Bell size={17} className="text-primary-700" />
              Notifications
            </h2>
            <ul className="mt-4 space-y-4">
              {myNotifications.map((n) => (
                <li key={n.id} className={`rounded-xl p-3 ${!n.read ? 'bg-primary-50' : ''}`}>
                  <p className="text-sm font-semibold text-neutral-900">{n.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-neutral-600">{n.body}</p>
                  <p className="mt-1 text-[11px] text-neutral-400">{n.time}</p>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="avail-heading">
            <div className="mb-5 flex items-center justify-between gap-3">
              <h2 id="avail-heading" className="font-display text-xl font-semibold text-neutral-900">
                Available Tools
              </h2>
              <Link to="/browse" className="text-sm font-semibold text-primary-700 hover:underline">
                View all
              </Link>
            </div>
            <div className="relative mb-4">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
              <input
                type="search"
                className="input-field pl-9"
                placeholder="Search available tools…"
                aria-label="Search available tools"
                value={availableQuery}
                onChange={(e) => setAvailableQuery(e.target.value)}
              />
            </div>
            {available.length === 0 ? (
              <EmptyState icon={<Wrench size={22} />} title="Nothing free right now" description="Try another search term or check back soon." />
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-1">
                {available.map((e) => (
                  <EquipmentCard key={e.id} equipment={e} showSave={false} />
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl bg-primary-900 p-6 text-white" aria-label="Listing status">
            <h2 className="font-display text-lg font-semibold">Your listings at a glance</h2>
            <ul className="mt-4 space-y-3 text-sm">
              <li className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-primary-100"><CheckCircle2 size={15} className="text-secondary-300" /> Available</span>
                <span className="font-semibold">{equipment.filter((e) => e.availability === 'available').length}</span>
              </li>
              <li className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-primary-100"><Clock size={15} className="text-secondary-300" /> Rented</span>
                <span className="font-semibold">{equipment.filter((e) => e.availability === 'rented').length}</span>
              </li>
              <li className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-primary-100"><Wrench size={15} className="text-secondary-300" /> Maintenance</span>
                <span className="font-semibold">{equipment.filter((e) => e.availability === 'maintenance').length}</span>
              </li>
              <li className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-primary-100"><XCircle size={15} className="text-secondary-300" /> Requests declined</span>
                <span className="font-semibold">{requests.filter((r) => r.status === 'declined').length}</span>
              </li>
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
