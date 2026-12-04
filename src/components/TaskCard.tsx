import { useState } from 'react';
import {
  MapPin,
  Users,
  CalendarDays,
  DollarSign,
  CheckCircle2,
  Phone,
  User,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import type { FarmingTask } from '@/types';
import { useApp } from '@/context/AppContext';
import { useNavigate } from '@/router';
import { formatIsoDate } from '@/utils/date';
import { getFriendlyErrorMessage } from '@/services/api';

export default function TaskCard({ task }: { task: FarmingTask }) {
  const { appliedTaskIds, applyToTask, loggedIn, user } = useApp();
  const { navigate } = useNavigate();
  const [applying, setApplying] = useState(false);
  const [applyError, setApplyError] = useState('');

  const applied = Boolean(task.applied || appliedTaskIds.includes(task.id));
  const isRejected = task.applicationStatus === 'rejected';
  const isOwnTask = loggedIn && task.ownerId === user.id;
  const status = task.status ?? 'open';
  const isClosed = status !== 'open';
  const canViewContact = Boolean(
    (task.canViewContact || applied || isOwnTask) && task.contactName && task.contactPhone
  );

  const handleApply = async () => {
    if (!loggedIn) {
      navigate('/login');
      return;
    }
    setApplyError('');
    setApplying(true);
    try {
      await applyToTask(task.id);
    } catch (err) {
      setApplyError(getFriendlyErrorMessage(err, 'Unable to submit application.'));
    } finally {
      setApplying(false);
    }
  };

  return (
    <article className="flex h-full flex-col rounded-2xl border border-neutral-200 bg-white p-6 shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-lifted">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-secondary-100 px-3 py-1 text-xs font-semibold text-secondary-800">
            {task.category}
          </span>
          {status !== 'open' && (
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                status === 'filled'
                  ? 'bg-primary-100 text-primary-800'
                  : 'bg-neutral-200 text-neutral-700'
              }`}
            >
              {status === 'filled' ? 'Filled' : 'Closed'}
            </span>
          )}
          {isOwnTask && (
            <span className="rounded-full bg-earth-100 px-2.5 py-0.5 text-xs font-semibold text-earth-800">
              Your post
            </span>
          )}
        </div>
        <span className="text-xs text-neutral-400">
          Posted {formatIsoDate(task.postedDate)}
        </span>
      </div>

      <h3 className="font-display text-lg font-semibold leading-snug text-neutral-900">{task.title}</h3>
      <p className="mt-2 line-clamp-3 text-sm text-neutral-500">{task.description}</p>

      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div className="flex items-center gap-2 text-neutral-600">
          <MapPin size={15} className="shrink-0 text-primary-600" />
          <span className="truncate">{task.location}</span>
        </div>
        <div className="flex items-center gap-2 text-neutral-600">
          <Users size={15} className="shrink-0 text-primary-600" />
          {task.workersNeeded} {task.workersNeeded === 1 ? 'worker' : 'workers'}
        </div>
        <div className="flex items-center gap-2 text-neutral-600">
          <CalendarDays size={15} className="shrink-0 text-primary-600" />
          <span>
            {task.workDate ? `${formatIsoDate(task.workDate)} · ` : ''}
            {task.duration}
          </span>
        </div>
        <div className="flex items-center gap-2 text-neutral-600">
          <DollarSign size={15} className="shrink-0 text-primary-600" />
          ${task.wage}/hour
        </div>
      </dl>

      <div className="mt-auto pt-5">
        {applyError && (
          <p role="alert" className="mb-3 flex items-center gap-1.5 text-xs font-medium text-red-600">
            <AlertCircle size={13} /> {applyError}
          </p>
        )}

        {isOwnTask ? (
          <div className="space-y-2 rounded-xl bg-earth-50 px-4 py-3 text-sm text-neutral-700">
            <p className="text-xs font-semibold text-neutral-600">
              {task.applicants ?? 0} {(task.applicants ?? 0) === 1 ? 'applicant' : 'applicants'} · Manage in Dashboard
            </p>
            {canViewContact && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-neutral-600">
                <span className="inline-flex items-center gap-1">
                  <User size={13} className="text-primary-700" /> {task.contactName}
                </span>
                <span>{task.contactPhone}</span>
              </div>
            )}
          </div>
        ) : isClosed ? (
          <div className="rounded-xl bg-neutral-100 px-4 py-2.5 text-center text-sm font-medium text-neutral-500">
            {status === 'filled' ? 'Crew filled — applications closed' : 'This job posting is closed'}
          </div>
        ) : applied && canViewContact ? (
          <div className="animate-fade-in space-y-2.5 rounded-xl bg-primary-50 px-4 py-3">
            <p className="flex items-center gap-2 text-sm font-medium text-primary-800">
              <CheckCircle2 size={16} className="shrink-0 text-secondary-600" />
              {task.applicationStatus === 'accepted'
                ? 'Application accepted! Reach out below.'
                : 'Application sent — contact details unlocked.'}
            </p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-primary-100 pt-2 text-sm text-primary-900">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <User size={14} className="text-primary-700" /> {task.contactName}
              </span>
              <a
                href={`tel:${(task.contactPhone ?? '').replace(/[^+\d]/g, '')}`}
                className="inline-flex items-center gap-1.5 font-semibold text-primary-700 hover:underline"
              >
                <Phone size={14} /> {task.contactPhone}
              </a>
            </div>
          </div>
        ) : isRejected ? (
          <div className="rounded-xl bg-red-50 px-4 py-2.5 text-center text-sm font-medium text-red-700">
            Application not selected
          </div>
        ) : applied ? (
          <div className="rounded-xl bg-primary-50 px-4 py-3 text-sm font-medium text-primary-800">
            <p className="flex items-center gap-2">
              <CheckCircle2 size={16} className="shrink-0 text-secondary-600" />
              Application submitted.
            </p>
          </div>
        ) : (
          <button
            type="button"
            disabled={applying}
            onClick={() => void handleApply()}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary-700 px-4 py-2.5 text-sm font-semibold text-white shadow-soft transition-all hover:-translate-y-0.5 hover:bg-primary-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {applying && <Loader2 size={15} className="animate-spin" />}
            {applying ? 'Submitting…' : 'Apply & View Contact'}
          </button>
        )}
      </div>
    </article>
  );
}
