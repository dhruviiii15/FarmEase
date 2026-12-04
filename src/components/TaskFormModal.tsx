import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, ClipboardList, Loader2 } from 'lucide-react';
import Modal from '@/components/Modal';
import Button from '@/components/Button';
import { useApp, type TaskDraft } from '@/context/AppContext';
import type { FarmingTask } from '@/types';
import { todayIstIso } from '@/utils/date';
import { getFriendlyErrorMessage } from '@/services/api';

const CATEGORIES: FarmingTask['category'][] = [
  'Harvesting',
  'Planting',
  'Weeding',
  'Irrigation',
  'Livestock',
  'General Labor',
];

interface TaskFormModalProps {
  open: boolean;
  onClose: () => void;
  task?: FarmingTask | null;
  onSuccess?: (title: string, mode: 'create' | 'edit') => void;
}

type Errors = Partial<Record<keyof TaskDraft, string>>;

export default function TaskFormModal({ open, onClose, task, onSuccess }: TaskFormModalProps) {
  const { user, createTask, updateTask } = useApp();
  const isEdit = Boolean(task);

  const [form, setForm] = useState<TaskDraft>({
    title: '',
    description: '',
    category: 'Harvesting',
    location: '',
    wage: 20,
    workDate: todayIstIso(),
    duration: '',
    workersNeeded: 2,
    contactName: '',
    contactPhone: '',
  });
  const [errors, setErrors] = useState<Errors>({});
  const [submitError, setSubmitError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setSubmitError('');
    setSaving(false);
    setSaved(false);
    if (task) {
      setForm({
        title: task.title,
        description: task.description,
        category: task.category,
        location: task.location,
        wage: task.wage,
        workDate: task.workDate || todayIstIso(),
        duration: task.duration,
        workersNeeded: task.workersNeeded,
        contactName: task.contactName ?? user.fullName,
        contactPhone: task.contactPhone ?? user.phone,
      });
    } else {
      setForm({
        title: '',
        description: '',
        category: 'Harvesting',
        location: user.location,
        wage: 20,
        workDate: todayIstIso(),
        duration: '',
        workersNeeded: 2,
        contactName: user.fullName,
        contactPhone: user.phone,
      });
    }
  }, [open, task, user.fullName, user.location, user.phone]);

  const setField = <K extends keyof TaskDraft>(key: K, value: TaskDraft[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
    setSubmitError('');
  };

  const validate = (): Errors => {
    const e: Errors = {};
    if (!form.title.trim()) e.title = 'Task title is required.';
    else if (form.title.trim().length < 3) e.title = 'Enter at least 3 characters.';
    if (!form.description.trim()) e.description = 'Task description is required.';
    else if (form.description.trim().length < 10) e.description = 'Describe the work in at least 10 characters.';
    if (!form.location.trim()) e.location = 'Location is required.';
    if (!Number.isFinite(form.wage) || form.wage < 1) e.wage = 'Enter a valid hourly wage ($1 or more).';
    if (!form.workDate) e.workDate = 'Work start date is required.';
    if (!form.duration.trim()) e.duration = 'Duration is required (e.g. 5 days).';
    if (!Number.isInteger(form.workersNeeded) || form.workersNeeded < 1) {
      e.workersNeeded = 'At least 1 worker is required.';
    }
    if (!form.contactName.trim()) e.contactName = 'Contact name is required.';
    if (!form.contactPhone.trim()) e.contactPhone = 'Contact phone is required.';
    else if (!/^\+?[\d\s()-]{5,20}$/.test(form.contactPhone.trim())) {
      e.contactPhone = 'Enter a valid phone number.';
    }
    return e;
  };

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setSubmitError('');
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length > 0) return;

    const payload: TaskDraft = {
      ...form,
      title: form.title.trim(),
      description: form.description.trim(),
      location: form.location.trim(),
      duration: form.duration.trim(),
      contactName: form.contactName.trim(),
      contactPhone: form.contactPhone.trim(),
    };

    setSaving(true);
    try {
      if (task) {
        await updateTask(task.id, payload);
      } else {
        await createTask(payload);
      }
      setSaved(true);
      onSuccess?.(payload.title, isEdit ? 'edit' : 'create');
    } catch (err) {
      setSubmitError(getFriendlyErrorMessage(err, 'Unable to save task.'));
    } finally {
      setSaving(false);
    }
  };

  const inputClass = (key: keyof TaskDraft) =>
    errors[key]
      ? 'input-field border-red-400 focus:border-red-500 focus:ring-red-400/20'
      : 'input-field';

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!saving) onClose();
      }}
      title={saved ? (isEdit ? 'Task updated' : 'Task posted') : isEdit ? 'Edit Farming Task' : 'Post a Farming Task'}
      maxWidth="max-w-xl"
    >
      {saved ? (
        <div role="status" className="animate-fade-up py-6 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary-100 text-secondary-600">
            <CheckCircle2 size={28} />
          </span>
          <p className="mt-4 font-display text-xl font-semibold text-neutral-900">
            {isEdit ? 'Your task has been updated.' : 'Your task is now live!'}
          </p>
          <p className="mx-auto mt-2 max-w-sm text-sm text-neutral-600">
            “{form.title}” is visible in the Task Marketplace and in your Farmer Dashboard.
          </p>
          <div className="mt-6">
            <Button onClick={onClose}>Done</Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {submitError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700 ring-1 ring-red-200"
            >
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          <div>
            <label htmlFor="task-title" className="input-label">Task Title</label>
            <input
              id="task-title"
              className={inputClass('title')}
              placeholder="e.g. Corn Harvest Crew Needed"
              value={form.title}
              onChange={(e) => setField('title', e.target.value)}
              aria-invalid={!!errors.title}
            />
            {errors.title && (
              <p role="alert" className="form-error flex items-center gap-1">
                <AlertCircle size={13} /> {errors.title}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="task-category" className="input-label">Category</label>
              <select
                id="task-category"
                className="input-field"
                value={form.category}
                onChange={(e) => setField('category', e.target.value as FarmingTask['category'])}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="task-location" className="input-label">Location</label>
              <input
                id="task-location"
                className={inputClass('location')}
                placeholder="City, State"
                value={form.location}
                onChange={(e) => setField('location', e.target.value)}
                aria-invalid={!!errors.location}
              />
              {errors.location && (
                <p role="alert" className="form-error flex items-center gap-1">
                  <AlertCircle size={13} /> {errors.location}
                </p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="task-desc" className="input-label">Description</label>
            <textarea
              id="task-desc"
              rows={3}
              className={`${inputClass('description')} resize-none`}
              placeholder="Describe the crop, equipment provided, schedule, and any experience needed…"
              value={form.description}
              onChange={(e) => setField('description', e.target.value)}
              aria-invalid={!!errors.description}
            />
            {errors.description && (
              <p role="alert" className="form-error flex items-center gap-1">
                <AlertCircle size={13} /> {errors.description}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <label htmlFor="task-wage" className="input-label">Wage ($/hr)</label>
              <input
                id="task-wage"
                type="number"
                min={1}
                className={inputClass('wage')}
                value={form.wage}
                onChange={(e) => setField('wage', Number(e.target.value))}
                aria-invalid={!!errors.wage}
              />
              {errors.wage && (
                <p role="alert" className="form-error flex items-center gap-1">
                  <AlertCircle size={13} /> {errors.wage}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="task-workers" className="input-label">Workers</label>
              <input
                id="task-workers"
                type="number"
                min={1}
                max={100}
                className={inputClass('workersNeeded')}
                value={form.workersNeeded}
                onChange={(e) => setField('workersNeeded', Math.floor(Number(e.target.value)))}
                aria-invalid={!!errors.workersNeeded}
              />
              {errors.workersNeeded && (
                <p role="alert" className="form-error flex items-center gap-1">
                  <AlertCircle size={13} /> {errors.workersNeeded}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="task-date" className="input-label">Work Date</label>
              <input
                id="task-date"
                type="date"
                min={isEdit && task?.workDate && task.workDate < todayIstIso() ? task.workDate : todayIstIso()}
                className={inputClass('workDate')}
                value={form.workDate}
                onChange={(e) => setField('workDate', e.target.value)}
                aria-invalid={!!errors.workDate}
              />
              {errors.workDate && (
                <p role="alert" className="form-error flex items-center gap-1">
                  <AlertCircle size={13} /> {errors.workDate}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="task-duration" className="input-label">Duration</label>
              <input
                id="task-duration"
                className={inputClass('duration')}
                placeholder="e.g. 5 days"
                value={form.duration}
                onChange={(e) => setField('duration', e.target.value)}
                aria-invalid={!!errors.duration}
              />
              {errors.duration && (
                <p role="alert" className="form-error flex items-center gap-1">
                  <AlertCircle size={13} /> {errors.duration}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="task-contact-name" className="input-label">Contact Name</label>
              <input
                id="task-contact-name"
                className={inputClass('contactName')}
                value={form.contactName}
                onChange={(e) => setField('contactName', e.target.value)}
                aria-invalid={!!errors.contactName}
              />
              {errors.contactName && (
                <p role="alert" className="form-error flex items-center gap-1">
                  <AlertCircle size={13} /> {errors.contactName}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="task-contact-phone" className="input-label">Contact Phone</label>
              <input
                id="task-contact-phone"
                type="tel"
                className={inputClass('contactPhone')}
                placeholder="+1 (555) 123-4567"
                value={form.contactPhone}
                onChange={(e) => setField('contactPhone', e.target.value)}
                aria-invalid={!!errors.contactPhone}
              />
              {errors.contactPhone && (
                <p role="alert" className="form-error flex items-center gap-1">
                  <AlertCircle size={13} /> {errors.contactPhone}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Button variant="ghost" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={saving}
              icon={saving ? <Loader2 size={16} className="animate-spin" /> : <ClipboardList size={16} />}
            >
              {saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Publish Task'}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
