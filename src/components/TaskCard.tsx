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
    <article className="flex h-full flex-col rounded-2xl border border-neutral-200 bg-white shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-lifted">
      {/* Top bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="rounded-full bg-secondary-100 px-2.5 py-0.5 text-xs font-semibold text-secondary-800">
            {task.category}
          </span>
          {status !== 'open' && (
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                status === 'filled'
                  ? 'bg-primary-100 text-primary-800'
                  : 'bg-neutral-200 text-neutral-600'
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
          {formatIsoDate(task.postedDate)}
        </span>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-lg font-semibold leading-snug text-neutral-900">
          {task.title}
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-neutral-500">
          {task.description}
        </p>

        {/* Meta grid */}
        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm text-neutral-600">
          <div className="flex items-center gap-1.5">
            <MapPin size={14} className="shrink-0 text-primary-500" />
            <span className="truncate">{task.location}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Users size={14} className="shrink-0 text-primary-500" />
            <span>
              {task.workersNeeded} {task.workersNeeded === 1 ? 'worker' : 'workers'}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <CalendarDays size={14} className="shrink-0 text-primary-500" />
            <span className="truncate">
              {task.workDate ? `${formatIsoDate(task.workDate)} · ` : ''}
              {task.duration}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <DollarSign size={14} className="shrink-0 text-primary-500" />
            <span>${task.wage}/hour</span>
          </div>
        </dl>

        {/* Action area */}
        <div className="mt-auto border-t border-neutral-100 pt-4">
          {applyError && (
            <p
              role="alert"
              className="mb-3 flex items-center gap-1.5 text-xs font-medium text-red-600"
            >
              <AlertCircle size={13} /> {applyError}
            </p>
          )}

          {isOwnTask ? (
            <div className="rounded-xl bg-earth-50 px-4 py-3 text-sm text-neutral-600">
              <p className="text-xs font-semibold text-neutral-500">
                {task.applicants ?? 0}{' '}
                {(task.applicants ?? 0) === 1 ? 'applicant' : 'applicants'} · Manage in Dashboard
              </p>
              {canViewContact && (
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-neutral-600">
                  <span className="inline-flex items-center gap-1">
                    <User size={12} className="text-primary-600" /> {task.contactName}
                  </span>
                  <span>{task.contactPhone}</span>
                </div>
              )}
            </div>
          ) : isClosed ? (
            <div className="rounded-xl bg-neutral-100 px-4 py-2.5 text-center text-sm font-medium text-neutral-500">
              {status === 'filled'
                ? 'Crew filled — applications closed'
                : 'This job posting is closed'}
            </div>
          ) : applied && canViewContact ? (
            <div className="animate-fade-in space-y-2 rounded-xl bg-primary-50 px-4 py-3">
              <p className="flex items-center gap-2 text-sm font-medium text-primary-800">
                <CheckCircle2 size={15} className="shrink-0 text-secondary-600" />
                {task.applicationStatus === 'accepted'
                  ? 'Accepted! Contact details below.'
                  : 'Application sent — contact unlocked.'}
              </p>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-primary-100 pt-2 text-sm text-primary-900">
                <span className="inline-flex items-center gap-1 font-medium">
                  <User size={13} className="text-primary-700" /> {task.contactName}
                </span>
                <a
                  href={`tel:${(task.contactPhone ?? '').replace(/[^+\d]/g, '')}`}
                  className="inline-flex items-center gap-1 font-semibold text-primary-700 hover:underline"
                >
                  <Phone size={13} /> {task.contactPhone}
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
                <CheckCircle2 size={15} className="shrink-0 text-secondary-600" />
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
              {applying && <Loader2 size={14} className="animate-spin" />}
              {applying ? 'Submitting…' : 'Apply & View Contact'}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
