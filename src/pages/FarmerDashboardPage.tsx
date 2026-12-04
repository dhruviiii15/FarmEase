import { useEffect, useMemo, useRef, useState } from 'react';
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
  LogOut,
  CheckCheck,
  Heart,
  Pencil,
  Trash2,
  LogIn,
  AlertCircle,
  Loader2,
  Users,
  Phone,
  Ban,
} from 'lucide-react';
import { Link, useNavigate } from '@/router';
import { useApp } from '@/context/AppContext';
import EquipmentCard from '@/components/EquipmentCard';
import Button from '@/components/Button';
import EmptyState from '@/components/EmptyState';
import Modal from '@/components/Modal';
import TaskFormModal from '@/components/TaskFormModal';
import { AvailabilityBadge, RequestStatusBadge } from '@/components/Badges';
import { api, getFriendlyErrorMessage } from '@/services/api';
import { formatIsoDate, todayIstIso } from '@/utils/date';
import type {
  FarmingTask,
  RentalRequestStatus,
  TaskApplicationItem,
  TaskStatus,
} from '@/types';

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

const RENTAL_FILTERS: Array<{ value: RentalRequestStatus | 'all'; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'declined', label: 'Declined' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'completed', label: 'Completed' },
];

export default function FarmerDashboardPage() {
  const {
    authLoading,
    dataError,
    loggedIn,
    user,
    equipment,
    tasks,
    myPostedTasks,
    myTaskApplications,
    rentalRequests,
    savedEquipment,
    toggleSaveEquipment,
    cancelRental,
    requestRentalReturn,
    updateTask,
    deleteTask,
    withdrawTaskApplication,
    refreshTasks,
    notifications,
    unreadNotificationsCount,
    markNotificationRead,
    markAllNotificationsRead,
    logout,
  } = useApp();
  const { navigate } = useNavigate();

  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement | null>(null);
  const [availableQuery, setAvailableQuery] = useState('');
  const [rentalFilter, setRentalFilter] = useState<RentalRequestStatus | 'all'>('all');

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<FarmingTask | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [applicantsTask, setApplicantsTask] = useState<FarmingTask | null>(null);
  const [applicantsList, setApplicantsList] = useState<TaskApplicationItem[]>([]);
  const [applicantsLoading, setApplicantsLoading] = useState(false);
  const [applicantsError, setApplicantsError] = useState('');
  const [busyAppId, setBusyAppId] = useState<string | null>(null);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    if (!notifOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setNotifOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [notifOpen]);

  const myRequests = useMemo(
    () => rentalRequests.filter((r) => r.renterId === user.id),
    [rentalRequests, user.id]
  );

  const filteredRequests = useMemo(
    () =>
      rentalFilter === 'all'
        ? myRequests
        : myRequests.filter((r) => r.status === rentalFilter),
    [myRequests, rentalFilter]
  );

  const activeRentals = useMemo(
    () => myRequests.filter((r) => r.status === 'approved'),
    [myRequests]
  );

  const available = useMemo(() => {
    const q = availableQuery.trim().toLowerCase();
    return equipment
      .filter((e) => e.availability === 'available')
      .filter((e) => !q || e.name.toLowerCase().includes(q) || e.location.toLowerCase().includes(q))
      .slice(0, 4);
  }, [equipment, availableQuery]);

  const openApplicantsModal = async (task: FarmingTask) => {
    setApplicantsTask(task);
    setApplicantsList([]);
    setApplicantsError('');
    setApplicantsLoading(true);
    try {
      const items = await api.tasks.getApplications(task.id);
      setApplicantsList(items);
    } catch (err) {
      setApplicantsError(getFriendlyErrorMessage(err, 'Unable to load applicants.'));
    } finally {
      setApplicantsLoading(false);
    }
  };

  const handleApplicationDecision = async (
    taskId: string,
    applicationId: string,
    status: 'accepted' | 'rejected'
  ) => {
    setApplicantsError('');
    setBusyAppId(applicationId);
    try {
      await api.tasks.updateApplicationStatus(taskId, applicationId, status);
      setApplicantsList((prev) =>
        prev.map((a) => (a.id === applicationId ? { ...a, status } : a))
      );
      await refreshTasks();
      setFeedback(
        status === 'accepted'
          ? 'Accepted applicant — they have been notified.'
          : 'Updated applicant status.'
      );
    } catch (err) {
      setApplicantsError(getFriendlyErrorMessage(err, 'Unable to update application status.'));
    } finally {
      setBusyAppId(null);
    }
  };

  if (authLoading) {
    return (
      <div className="container-page flex items-center justify-center py-24">
        <Loader2 size={28} className="animate-spin text-primary-700" />
      </div>
    );
  }

  if (!loggedIn) {
    return (
      <div className="container-page py-20">
        <EmptyState
          icon={<Tractor size={26} />}
          title="Sign in to access your Farmer Dashboard"
          description="Track your rental requests, saved equipment, and farming crew postings in one place."
          action={
            <Button icon={<LogIn size={16} />} onClick={() => navigate('/login')}>
              Sign In
            </Button>
          }
        />
      </div>
    );
  }

  const todayIst = todayIstIso();
  const openJobsCount = tasks.filter((t) => (t.status ?? 'open') === 'open').length;

  const stats = [
    { label: 'Active Rentals', value: activeRentals.length, icon: Wallet, tone: 'bg-primary-100 text-primary-700' },
    { label: 'Pending Requests', value: myRequests.filter((r) => r.status === 'pending').length, icon: Clock, tone: 'bg-amber-100 text-amber-700' },
    { label: 'Tasks Posted', value: myPostedTasks.length, icon: ClipboardList, tone: 'bg-secondary-100 text-secondary-700' },
    { label: 'Open Jobs', value: openJobsCount, icon: Briefcase, tone: 'bg-earth-200 text-earth-800' },
  ];

  const runAction = async (id: string, fn: () => Promise<void>) => {
    setActionError('');
    setBusyId(id);
    try {
      await fn();
    } catch (err) {
      setActionError(getFriendlyErrorMessage(err, 'Action could not be completed.'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="container-page py-8 pb-24 md:pb-16">
      {/* Welcome */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-secondary-600">{greeting()},</p>
          <h1 className="font-display text-3xl font-semibold text-neutral-900">{user.fullName}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-neutral-500">
            <span className="inline-flex items-center gap-1.5">
              <MapPin size={14} className="text-primary-600" />
              Farmer{user.location ? ` · ${user.location}` : ''}
            </span>
            {user.farmName && <span className="text-neutral-400">· {user.farmName}</span>}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative" ref={notifRef}>
            <button
              onClick={() => setNotifOpen(!notifOpen)}
              className="relative flex h-11 w-11 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-600 transition-colors hover:bg-neutral-50"
              aria-label={`Notifications${unreadNotificationsCount ? ` (${unreadNotificationsCount} unread)` : ''}`}
              aria-expanded={notifOpen}
            >
              <Bell size={19} />
              {unreadNotificationsCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                  {unreadNotificationsCount}
                </span>
              )}
            </button>
            {notifOpen && (
              <div className="animate-fade-up absolute right-0 z-30 mt-2 w-80 overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-lifted sm:w-96">
                <div className="flex items-center justify-between border-b border-neutral-100 px-5 py-3.5">
                  <p className="font-semibold text-neutral-900">Notifications</p>
                  {unreadNotificationsCount > 0 && (
                    <button
                      type="button"
                      onClick={() => void markAllNotificationsRead()}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-primary-700 hover:underline"
                    >
                      <CheckCheck size={14} />
                      Mark all read
                    </button>
                  )}
                </div>
                {notifications.length === 0 ? (
                  <p className="px-5 py-6 text-center text-sm text-neutral-500">
                    You are all caught up.
                  </p>
                ) : (
                  <ul className="max-h-80 overflow-y-auto">
                    {notifications.map((n) => (
                      <li key={n.id}>
                        <button
                          type="button"
                          onClick={() => void markNotificationRead(n.id)}
                          className={`flex w-full gap-3 border-b border-neutral-50 px-5 py-3.5 text-left transition-colors hover:bg-neutral-50 ${
                            !n.read ? 'bg-primary-50/50' : ''
                          }`}
                        >
                          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-100 text-primary-700">
                            {n.type === 'rental' ? <Tractor size={15} /> : n.type === 'task' ? <ClipboardList size={15} /> : <Bell size={15} />}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-neutral-900">{n.title}</p>
                            <p className="mt-0.5 text-xs leading-relaxed text-neutral-600">{n.body}</p>
                            <p className="mt-1 text-[11px] text-neutral-400">{n.time}</p>
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
          {user.roles.includes('owner') && (
            <Link to="/owner-dashboard">
              <Button variant="outline" icon={<Tractor size={16} />}>
                Owner Portal
              </Button>
            </Link>
          )}
          <Link to="/profile">
            <Button variant="outline" icon={<User size={16} />}>
              Profile
            </Button>
          </Link>
          <Button
            variant="outline"
            icon={<LogOut size={16} />}
            onClick={() => {
              void logout().then(() => navigate('/'));
            }}
          >
            Sign Out
          </Button>
        </div>
      </div>

      {(dataError || actionError) && (
        <div
          role="alert"
          className="mt-6 flex items-center justify-between gap-3 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700 ring-1 ring-red-200"
        >
          <span className="flex items-center gap-2">
            <AlertCircle size={17} className="shrink-0" />
            {actionError || dataError}
          </span>
          {actionError && (
            <button
              type="button"
              onClick={() => setActionError('')}
              className="text-xs font-semibold hover:underline"
            >
              Dismiss
            </button>
          )}
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className="animate-fade-up mt-6 flex items-center justify-between gap-3 rounded-xl bg-secondary-50 px-4 py-3 text-sm font-medium text-secondary-800 ring-1 ring-secondary-200"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 size={17} className="shrink-0 text-secondary-600" />
            {feedback}
          </span>
          <button
            type="button"
            onClick={() => setFeedback('')}
            className="text-xs font-semibold text-secondary-700 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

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
          <Link
            to="/browse"
            className="group flex items-center gap-3 rounded-2xl border border-neutral-200 bg-white p-4 shadow-soft transition-all hover:-translate-y-0.5 hover:border-primary-300 hover:shadow-lifted"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-700 transition-colors group-hover:bg-primary-100">
              <Tractor size={18} />
            </span>
            <span className="text-sm font-semibold text-neutral-800">Rent Equipment</span>
          </Link>
          <Link
            to="/tasks"
            className="group flex items-center gap-3 rounded-2xl border border-neutral-200 bg-white p-4 shadow-soft transition-all hover:-translate-y-0.5 hover:border-primary-300 hover:shadow-lifted"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-700 transition-colors group-hover:bg-primary-100">
              <Briefcase size={18} />
            </span>
            <span className="text-sm font-semibold text-neutral-800">Find Work</span>
          </Link>
          <button
            type="button"
            onClick={() => {
              setEditingTask(null);
              setTaskModalOpen(true);
            }}
            className="group flex items-center gap-3 rounded-2xl border border-neutral-200 bg-white p-4 text-left shadow-soft transition-all hover:-translate-y-0.5 hover:border-primary-300 hover:shadow-lifted"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-700 transition-colors group-hover:bg-primary-100">
              <Plus size={18} />
            </span>
            <span className="text-sm font-semibold text-neutral-800">Post a Task</span>
          </button>
          <Link
            to="/profile"
            className="group flex items-center gap-3 rounded-2xl border border-neutral-200 bg-white p-4 shadow-soft transition-all hover:-translate-y-0.5 hover:border-primary-300 hover:shadow-lifted"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-700 transition-colors group-hover:bg-primary-100">
              <User size={18} />
            </span>
            <span className="text-sm font-semibold text-neutral-800">My Profile</span>
          </Link>
        </div>
      </section>

      <div className="mt-12 grid gap-10 lg:grid-cols-[1.7fr_1fr]">
        <div className="space-y-12">
          {/* Active rentals */}
          <section aria-labelledby="active-heading">
            <h2 id="active-heading" className="mb-5 font-display text-xl font-semibold text-neutral-900">
              My Active Rentals
            </h2>
            {activeRentals.length === 0 ? (
              <EmptyState
                icon={<CheckCircle2 size={24} />}
                title="No active rentals"
                description="Approved equipment rentals will show up here with pickup dates and return actions."
                action={<Link to="/browse"><Button variant="outline">Browse Equipment</Button></Link>}
              />
            ) : (
              <ul className="space-y-3">
                {activeRentals.map((r) => {
                  const returnRequested = Boolean(r.returnRequestedByRenterAt);
                  const canCancelBeforeStart = todayIst < r.startDate && !returnRequested;
                  return (
                    <li key={r.id} className="flex flex-col gap-4 rounded-2xl border border-secondary-200 bg-secondary-50/60 p-4 sm:flex-row sm:items-center">
                      {r.equipmentImage && (
                        <img src={r.equipmentImage} alt="" className="h-24 w-full rounded-xl object-cover sm:h-20 sm:w-28" />
                      )}
                      <div className="min-w-0 flex-1">
                        <Link
                          to={`/equipment/${r.equipmentId}`}
                          className="truncate font-semibold text-neutral-900 hover:text-primary-700 hover:underline"
                        >
                          {r.equipmentName}
                        </Link>
                        <p className="mt-0.5 text-xs text-neutral-600">
                          Owner: {r.ownerName}
                          {r.ownerPhone ? ` · ${r.ownerPhone}` : ''}
                        </p>
                        <p className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-neutral-500">
                          <span className="inline-flex items-center gap-1">
                            <CalendarDays size={12} /> {formatIsoDate(r.startDate)} → {formatIsoDate(r.endDate)}
                          </span>
                          <span className="font-semibold text-neutral-700">${r.totalPrice}</span>
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <RequestStatusBadge status={r.status} />
                        {returnRequested ? (
                          <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                            Return Requested · Awaiting Owner
                          </span>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busyId === r.id}
                            onClick={() =>
                              void runAction(r.id, async () => {
                                await requestRentalReturn(r.id);
                                setFeedback(`Return requested for “${r.equipmentName}”. The owner will confirm completion.`);
                              })
                            }
                          >
                            {busyId === r.id ? 'Submitting…' : 'Request Return'}
                          </Button>
                        )}
                        {canCancelBeforeStart && (
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={busyId === r.id}
                            onClick={() =>
                              void runAction(r.id, async () => {
                                await cancelRental(r.id);
                                setFeedback(`Cancelled rental for “${r.equipmentName}”.`);
                              })
                            }
                          >
                            Cancel
                          </Button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* My rental requests */}
          <section aria-labelledby="requests-heading">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 id="requests-heading" className="font-display text-xl font-semibold text-neutral-900">
                My Rental Requests
              </h2>
              <Link to="/browse" className="inline-flex items-center gap-1 text-sm font-semibold text-primary-700 hover:underline">
                Rent more <ChevronRight size={15} />
              </Link>
            </div>
            <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Filter rental requests">
              {RENTAL_FILTERS.map((f) => {
                const count =
                  f.value === 'all'
                    ? myRequests.length
                    : myRequests.filter((r) => r.status === f.value).length;
                return (
                  <button
                    key={f.value}
                    role="tab"
                    aria-selected={rentalFilter === f.value}
                    onClick={() => setRentalFilter(f.value)}
                    className={`rounded-full px-3.5 py-1 text-xs font-semibold transition-colors ${
                      rentalFilter === f.value
                        ? 'bg-primary-700 text-white'
                        : 'bg-white text-neutral-600 ring-1 ring-neutral-200 hover:bg-neutral-50'
                    }`}
                  >
                    {f.label} ({count})
                  </button>
                );
              })}
            </div>
            {filteredRequests.length === 0 ? (
              <EmptyState
                icon={<Tractor size={24} />}
                title={myRequests.length === 0 ? 'No rental requests yet' : `No ${rentalFilter} requests`}
                description={
                  myRequests.length === 0
                    ? 'Browse the marketplace and request the equipment you need.'
                    : 'Try another status filter to view your other requests.'
                }
                action={
                  myRequests.length === 0 ? (
                    <Link to="/browse"><Button>Browse Equipment</Button></Link>
                  ) : (
                    <Button variant="outline" onClick={() => setRentalFilter('all')}>Show all</Button>
                  )
                }
              />
            ) : (
              <ul className="space-y-3">
                {filteredRequests.map((r) => (
                  <li key={r.id} className="flex flex-col gap-4 rounded-2xl border border-neutral-200 bg-white p-4 shadow-soft sm:flex-row sm:items-center">
                    {r.equipmentImage && (
                      <img src={r.equipmentImage} alt="" className="h-24 w-full rounded-xl object-cover sm:h-20 sm:w-28" />
                    )}
                    <div className="min-w-0 flex-1">
                      <Link
                        to={`/equipment/${r.equipmentId}`}
                        className="truncate font-semibold text-neutral-900 hover:text-primary-700 hover:underline"
                      >
                        {r.equipmentName}
                      </Link>
                      <p className="mt-0.5 text-xs text-neutral-500">Owner: {r.ownerName}</p>
                      <p className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-neutral-500">
                        <span className="inline-flex items-center gap-1">
                          <CalendarDays size={12} /> {formatIsoDate(r.startDate)} → {formatIsoDate(r.endDate)} · {r.days} {r.days === 1 ? 'day' : 'days'}
                        </span>
                        <span className="font-semibold text-neutral-700">${r.totalPrice}</span>
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <RequestStatusBadge status={r.status} />
                      {(r.status === 'pending' || (r.status === 'approved' && todayIst < r.startDate && !r.returnRequestedByRenterAt)) && (
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={busyId === r.id}
                          onClick={() =>
                            void runAction(r.id, async () => {
                              await cancelRental(r.id);
                              setFeedback(`Cancelled request for “${r.equipmentName}”.`);
                            })
                          }
                        >
                          {busyId === r.id ? 'Cancelling…' : 'Cancel'}
                        </Button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Saved equipment */}
          <section aria-labelledby="saved-heading">
            <div className="mb-5 flex items-center justify-between gap-3">
              <h2 id="saved-heading" className="flex items-center gap-2 font-display text-xl font-semibold text-neutral-900">
                <Heart size={18} className="text-red-500" />
                Saved Equipment
                <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-xs font-semibold text-neutral-600">
                  {savedEquipment.length}
                </span>
              </h2>
              <Link to="/browse" className="inline-flex items-center gap-1 text-sm font-semibold text-primary-700 hover:underline">
                Browse tools <ChevronRight size={15} />
              </Link>
            </div>
            {savedEquipment.length === 0 ? (
              <EmptyState
                icon={<Heart size={24} />}
                title="No saved equipment yet"
                description="Tap the heart icon on any machine in the marketplace to bookmark it for later."
                action={<Link to="/browse"><Button variant="outline">Explore Equipment</Button></Link>}
              />
            ) : (
              <ul className="grid gap-4 sm:grid-cols-2">
                {savedEquipment.map((item) => (
                  <li key={item.id} className="flex flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-soft">
                    <div className="flex gap-4 p-4">
                      <img
                        src={item.images[0]}
                        alt={item.name}
                        className="h-20 w-24 shrink-0 rounded-xl object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            to={`/equipment/${item.id}`}
                            className="line-clamp-2 font-display text-base font-semibold text-neutral-900 hover:text-primary-700"
                          >
                            {item.name}
                          </Link>
                        </div>
                        <p className="mt-1 text-xs text-neutral-500">{item.location}</p>
                        <div className="mt-2 flex items-center justify-between gap-2">
                          <span className="font-semibold text-neutral-900">${item.pricePerDay}/day</span>
                          <AvailabilityBadge status={item.availability} isBookedToday={item.isBookedToday} />
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between border-t border-neutral-100 bg-neutral-50/70 px-4 py-2.5">
                      <Link
                        to={`/equipment/${item.id}`}
                        className="text-xs font-semibold text-primary-700 hover:underline"
                      >
                        View details
                      </Link>
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() =>
                          void runAction(item.id, async () => {
                            await toggleSaveEquipment(item.id);
                            setFeedback(`Removed “${item.name}” from saved equipment.`);
                          })
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:underline disabled:opacity-60"
                      >
                        <Trash2 size={13} />
                        Remove
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Tasks posted */}
          <section aria-labelledby="posted-heading">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2 id="posted-heading" className="font-display text-xl font-semibold text-neutral-900">
                Farming Tasks I Posted
              </h2>
              <Button
                size="sm"
                icon={<Plus size={15} />}
                onClick={() => {
                  setEditingTask(null);
                  setTaskModalOpen(true);
                }}
              >
                Post a Task
              </Button>
            </div>
            {myPostedTasks.length === 0 ? (
              <EmptyState
                icon={<ClipboardList size={24} />}
                title="No tasks posted yet"
                description="Need harvest hands or planting help? Post a task so local workers can apply."
                action={
                  <Button
                    icon={<Plus size={15} />}
                    onClick={() => {
                      setEditingTask(null);
                      setTaskModalOpen(true);
                    }}
                  >
                    Post Your First Task
                  </Button>
                }
              />
            ) : (
              <ul className="space-y-3">
                {myPostedTasks.map((t) => {
                  const status = t.status ?? 'open';
                  return (
                    <li key={t.id} className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-soft">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold text-neutral-900">{t.title}</p>
                            <span className="rounded-full bg-secondary-100 px-2.5 py-0.5 text-[11px] font-semibold text-secondary-800">
                              {t.category}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-neutral-500">
                            {t.location} · {t.workDate ? `Starts ${formatIsoDate(t.workDate)} · ` : ''}{t.duration} · needs {t.workersNeeded} {t.workersNeeded === 1 ? 'worker' : 'workers'} · ${t.wage}/hr
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <select
                            aria-label={`Status for ${t.title}`}
                            value={status}
                            disabled={busyId === t.id}
                            onChange={(e) => {
                              const nextStatus = e.target.value as TaskStatus;
                              void runAction(t.id, async () => {
                                await updateTask(t.id, { status: nextStatus });
                                setFeedback(`Updated status for “${t.title}”.`);
                              });
                            }}
                            className="rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-neutral-700"
                          >
                            <option value="open">Open</option>
                            <option value="filled">Filled</option>
                            <option value="closed">Closed</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingTask(t);
                              setTaskModalOpen(true);
                            }}
                            aria-label={`Edit ${t.title}`}
                            className="rounded-lg p-2 text-neutral-500 transition-colors hover:bg-primary-50 hover:text-primary-700"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(t.id)}
                            aria-label={`Delete ${t.title}`}
                            className="rounded-lg p-2 text-neutral-400 transition-colors hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>

                      {confirmDeleteId === t.id && (
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
                          <span>Delete this task from the marketplace?</span>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="danger"
                              disabled={busyId === t.id}
                              onClick={() =>
                                void runAction(t.id, async () => {
                                  await deleteTask(t.id);
                                  setConfirmDeleteId(null);
                                  setFeedback(`Deleted task “${t.title}”.`);
                                })
                              }
                            >
                              Delete
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      )}

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-neutral-100 pt-3">
                        <button
                          type="button"
                          onClick={() => void openApplicantsModal(t)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary-700 hover:underline"
                        >
                          <Users size={13} />
                          View Applicants ({t.applicants ?? 0})
                        </button>
                        <p className="text-xs text-neutral-400">Posted {formatIsoDate(t.postedDate)}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* My Task Applications */}
          <section aria-labelledby="my-apps-heading">
            <div className="mb-5 flex items-center justify-between gap-3">
              <h2 id="my-apps-heading" className="font-display text-xl font-semibold text-neutral-900">
                Tasks I Applied To
              </h2>
              <Link to="/tasks" className="inline-flex items-center gap-1 text-sm font-semibold text-primary-700 hover:underline">
                Browse jobs <ChevronRight size={15} />
              </Link>
            </div>
            {myTaskApplications.length === 0 ? (
              <EmptyState
                icon={<Briefcase size={24} />}
                title="No task applications yet"
                description="Apply to seasonal farm jobs in the Task Marketplace to unlock employer contact info."
                action={<Link to="/tasks"><Button variant="outline">Find Work</Button></Link>}
              />
            ) : (
              <ul className="space-y-3">
                {myTaskApplications.map((app) => (
                  <li key={app.id} className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-soft">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-neutral-900">{app.task.title}</p>
                        <p className="mt-0.5 text-xs text-neutral-500">
                          {app.task.location} · ${app.task.wage}/hr · {app.task.duration}
                        </p>
                        {app.task.contactName && app.task.contactPhone && app.status !== 'withdrawn' && (
                          <p className="mt-1.5 text-xs font-medium text-primary-800">
                            Contact: {app.task.contactName} ({app.task.contactPhone})
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                            app.status === 'accepted'
                              ? 'bg-secondary-100 text-secondary-800'
                              : app.status === 'rejected'
                                ? 'bg-red-100 text-red-700'
                                : app.status === 'withdrawn'
                                  ? 'bg-neutral-200 text-neutral-700'
                                  : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {app.status}
                        </span>
                        {app.status === 'applied' && (
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={busyId === app.id}
                            onClick={() =>
                              void runAction(app.id, async () => {
                                await withdrawTaskApplication(app.task.id, app.id);
                                setFeedback(`Withdrew application for “${app.task.title}”.`);
                              })
                            }
                          >
                            Withdraw
                          </Button>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Sidebar: notifications + available tools */}
        <aside className="space-y-10">
          <section aria-labelledby="notif-heading" className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-soft">
            <div className="flex items-center justify-between gap-2">
              <h2 id="notif-heading" className="flex items-center gap-2 font-display text-lg font-semibold text-neutral-900">
                <Bell size={17} className="text-primary-700" />
                Notifications
              </h2>
              {unreadNotificationsCount > 0 && (
                <button
                  type="button"
                  onClick={() => void markAllNotificationsRead()}
                  className="text-xs font-semibold text-primary-700 hover:underline"
                >
                  Mark all read
                </button>
              )}
            </div>
            {notifications.length === 0 ? (
              <p className="mt-4 text-sm text-neutral-500">No notifications yet.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {notifications.map((n) => (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => void markNotificationRead(n.id)}
                      className={`w-full rounded-xl p-3 text-left transition-colors hover:bg-neutral-50 ${
                        !n.read ? 'bg-primary-50' : ''
                      }`}
                    >
                      <p className="text-sm font-semibold text-neutral-900">{n.title}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-neutral-600">{n.body}</p>
                      <p className="mt-1 text-[11px] text-neutral-400">{n.time}</p>
                    </button>
                  </li>
                ))}
              </ul>
            )}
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

          <section className="rounded-2xl bg-primary-900 p-6 text-white" aria-label="Marketplace summary">
            <h2 className="font-display text-lg font-semibold">Rental Summary</h2>
            <ul className="mt-4 space-y-3 text-sm">
              <li className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-primary-100"><CheckCircle2 size={15} className="text-secondary-300" /> Approved</span>
                <span className="font-semibold">{myRequests.filter((r) => r.status === 'approved').length}</span>
              </li>
              <li className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-primary-100"><Clock size={15} className="text-secondary-300" /> Pending</span>
                <span className="font-semibold">{myRequests.filter((r) => r.status === 'pending').length}</span>
              </li>
              <li className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-primary-100"><Wrench size={15} className="text-secondary-300" /> Completed</span>
                <span className="font-semibold">{myRequests.filter((r) => r.status === 'completed').length}</span>
              </li>
              <li className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-primary-100"><XCircle size={15} className="text-secondary-300" /> Declined</span>
                <span className="font-semibold">{myRequests.filter((r) => r.status === 'declined').length}</span>
              </li>
              <li className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-primary-100"><Ban size={15} className="text-secondary-300" /> Cancelled</span>
                <span className="font-semibold">{myRequests.filter((r) => r.status === 'cancelled').length}</span>
              </li>
            </ul>
          </section>
        </aside>
      </div>

      <TaskFormModal
        open={taskModalOpen}
        onClose={() => {
          setTaskModalOpen(false);
          setEditingTask(null);
        }}
        task={editingTask}
        onSuccess={(title, mode) =>
          setFeedback(
            mode === 'edit'
              ? `Updated task “${title}”.`
              : `Posted “${title}” — it is now live in the Task Marketplace.`
          )
        }
      />

      {/* Applicants viewer modal */}
      <Modal
        open={Boolean(applicantsTask)}
        onClose={() => setApplicantsTask(null)}
        title={applicantsTask ? `Applicants — ${applicantsTask.title}` : 'Applicants'}
        maxWidth="max-w-xl"
      >
        {applicantsLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 size={24} className="animate-spin text-primary-700" />
          </div>
        ) : (
          <div className="space-y-4">
            {applicantsError && (
              <div role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                {applicantsError}
              </div>
            )}
            {applicantsList.length === 0 ? (
              <p className="py-6 text-center text-sm text-neutral-500">
                No applicants yet for this task.
              </p>
            ) : (
              <ul className="space-y-3">
                {applicantsList.map((app) => (
                  <li key={app.id} className="rounded-xl border border-neutral-200 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-neutral-900">
                          {app.applicant?.fullName || 'Applicant'}
                        </p>
                        <p className="text-xs text-neutral-500">
                          {app.applicant?.location || 'Location not listed'}
                          {app.applicant?.phone ? (
                            <>
                              {' · '}
                              <a
                                href={`tel:${app.applicant.phone.replace(/[^+\d]/g, '')}`}
                                className="inline-flex items-center gap-1 font-medium text-primary-700 hover:underline"
                              >
                                <Phone size={11} /> {app.applicant.phone}
                              </a>
                            </>
                          ) : null}
                        </p>
                        {app.message && (
                          <p className="mt-2 text-xs italic text-neutral-600">“{app.message}”</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {app.status === 'applied' && applicantsTask ? (
                          <>
                            <Button
                              size="sm"
                              disabled={busyAppId === app.id}
                              onClick={() =>
                                void handleApplicationDecision(applicantsTask.id, app.id, 'accepted')
                              }
                            >
                              Accept
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={busyAppId === app.id}
                              onClick={() =>
                                void handleApplicationDecision(applicantsTask.id, app.id, 'rejected')
                              }
                            >
                              Reject
                            </Button>
                          </>
                        ) : (
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                              app.status === 'accepted'
                                ? 'bg-secondary-100 text-secondary-800'
                                : app.status === 'rejected'
                                  ? 'bg-red-100 text-red-700'
                                  : 'bg-neutral-200 text-neutral-700'
                            }`}
                          >
                            {app.status}
                          </span>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
