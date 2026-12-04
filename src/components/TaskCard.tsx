import { useState } from 'react';
import { MapPin, Users, CalendarDays, DollarSign, CheckCircle2, Phone, User } from 'lucide-react';
import type { FarmingTask } from '@/types';
import { useApp } from '@/context/AppContext';

export default function TaskCard({ task }: { task: FarmingTask }) {
  const { appliedTaskIds, applyToTask } = useApp();
  const [showContact, setShowContact] = useState(false);
  const applied = appliedTaskIds.includes(task.id);

  return (
    <article className="flex h-full flex-col rounded-2xl border border-neutral-200 bg-white p-6 shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-lifted">
      <div className="mb-3 flex items-start justify-between gap-3">
        <span className="rounded-full bg-secondary-100 px-3 py-1 text-xs font-semibold text-secondary-800">
          {task.category}
        </span>
        <span className="text-xs text-neutral-400">
          Posted {new Date(task.postedDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
        </span>
      </div>

      <h3 className="font-display text-lg font-semibold leading-snug text-neutral-900">{task.title}</h3>
      <p className="mt-2 line-clamp-3 text-sm text-neutral-500">{task.description}</p>

      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div className="flex items-center gap-2 text-neutral-600">
          <MapPin size={15} className="shrink-0 text-primary-600" />
          {task.location}
        </div>
        <div className="flex items-center gap-2 text-neutral-600">
          <Users size={15} className="shrink-0 text-primary-600" />
          {task.workersNeeded} workers
        </div>
        <div className="flex items-center gap-2 text-neutral-600">
          <CalendarDays size={15} className="shrink-0 text-primary-600" />
          {task.duration}
        </div>
        <div className="flex items-center gap-2 text-neutral-600">
          <DollarSign size={15} className="shrink-0 text-primary-600" />
          ${task.wage}/hour
        </div>
      </dl>

      <div className="mt-auto pt-5">
        {applied || showContact ? (
          <div className="animate-fade-in rounded-xl bg-primary-50 px-4 py-3">
            {applied ? (
              <p className="flex items-center gap-2 text-sm font-medium text-primary-800">
                <CheckCircle2 size={16} className="text-secondary-600" />
                Application sent — the farmer will contact you.
              </p>
            ) : (
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-primary-900">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <User size={14} /> {task.contactName}
                </span>
                <a href={`tel:${task.contactPhone.replace(/[^+\d]/g, '')}`} className="inline-flex items-center gap-1.5 font-semibold text-primary-700 hover:underline">
                  <Phone size={14} /> {task.contactPhone}
                </a>
              </div>
            )}
          </div>
        ) : (
          <button
            onClick={() => {
              applyToTask(task.id);
              setShowContact(true);
            }}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary-700 px-4 py-2.5 text-sm font-semibold text-white shadow-soft transition-all hover:-translate-y-0.5 hover:bg-primary-800"
          >
            {applied ? 'Applied' : 'Apply & View Contact'}
          </button>
        )}
      </div>
    </article>
  );
}
