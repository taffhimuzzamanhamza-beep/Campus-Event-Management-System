import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  CATEGORY_OPTIONS,
  LEVEL_OPTIONS,
  formatDateTimeLocalInput,
} from '../utils/format.js';

const defaultFutureIso = (days, hour = 10) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0);
  return formatDateTimeLocalInput(d);
};

export default function EventFormModal({
  open,
  onClose,
  onSubmit,
  initialEvent = null,
  organizers = [],
  isAdmin = false,
  submitting = false,
}) {
  const [form, setForm] = useState({
    title: '',
    description: '',
    venue: '',
    category: 'Technology',
    level: 'All Levels',
    tagsText: '',
    date: defaultFutureIso(7, 10),
    endDate: defaultFutureIso(7, 13),
    durationHours: 3,
    registrationDeadline: defaultFutureIso(6, 18),
    maxCapacity: 50,
    hostName: '',
    allowCancellation: true,
    isFeatured: false,
    authorizedOrganizers: [],
  });
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (initialEvent) {
      setForm({
        title: initialEvent.title || '',
        description: initialEvent.description || '',
        venue: initialEvent.venue || '',
        category: initialEvent.category || 'General',
        level: initialEvent.level || 'All Levels',
        tagsText: (initialEvent.tags || []).join(', '),
        date: formatDateTimeLocalInput(initialEvent.date),
        endDate: initialEvent.endDate ? formatDateTimeLocalInput(initialEvent.endDate) : '',
        durationHours: initialEvent.durationHours ?? 2,
        registrationDeadline: formatDateTimeLocalInput(initialEvent.registrationDeadline),
        maxCapacity: initialEvent.maxCapacity ?? 50,
        hostName: initialEvent.hostName || '',
        allowCancellation: initialEvent.allowCancellation !== false,
        isFeatured: Boolean(initialEvent.isFeatured),
        authorizedOrganizers: (initialEvent.authorizedOrganizers || []).map((o) =>
          typeof o === 'object' ? String(o._id || o.id) : String(o)
        ),
      });
    } else {
      setForm({
        title: '',
        description: '',
        venue: '',
        category: 'Technology',
        level: 'All Levels',
        tagsText: '',
        date: defaultFutureIso(7, 10),
        endDate: defaultFutureIso(7, 13),
        durationHours: 3,
        registrationDeadline: defaultFutureIso(6, 18),
        maxCapacity: 50,
        hostName: '',
        allowCancellation: true,
        isFeatured: false,
        authorizedOrganizers: [],
      });
    }
  }, [open, initialEvent]);

  if (!open) return null;

  const toggleOrganizer = (id) => {
    setForm((prev) => {
      const exists = prev.authorizedOrganizers.includes(id);
      return {
        ...prev,
        authorizedOrganizers: exists
          ? prev.authorizedOrganizers.filter((x) => x !== id)
          : [...prev.authorizedOrganizers, id],
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const eventDate = new Date(form.date);
    const deadlineDate = new Date(form.registrationDeadline);
    if (Number.isNaN(eventDate.getTime()) || Number.isNaN(deadlineDate.getTime())) {
      setError('Please provide valid event date and registration deadline.');
      return;
    }
    if (deadlineDate > eventDate) {
      setError('Registration deadline must be on or before the event date.');
      return;
    }
    if (form.endDate && new Date(form.endDate) < eventDate) {
      setError('Event end time cannot be before start time.');
      return;
    }
    const cap = Number(form.maxCapacity);
    if (!Number.isInteger(cap) || cap < 1) {
      setError('Maximum capacity must be a positive whole number.');
      return;
    }
    if (initialEvent && cap < (initialEvent.registeredCount || 0)) {
      setError(
        `Capacity cannot be less than current registered count (${initialEvent.registeredCount}).`
      );
      return;
    }

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      venue: form.venue.trim(),
      category: form.category,
      level: form.level,
      tags: form.tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 8),
      date: new Date(form.date).toISOString(),
      endDate: form.endDate ? new Date(form.endDate).toISOString() : null,
      durationHours: Number(form.durationHours) || 2,
      registrationDeadline: new Date(form.registrationDeadline).toISOString(),
      maxCapacity: cap,
      hostName: form.hostName.trim(),
      allowCancellation: form.allowCancellation,
      ...(isAdmin
        ? {
            isFeatured: form.isFeatured,
            authorizedOrganizers: form.authorizedOrganizers,
          }
        : {}),
    };

    try {
      await onSubmit(payload);
    } catch (err) {
      setError(err.message || 'Failed to save event.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[2px]">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {initialEvent ? 'Edit Event' : 'Create New Event'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Fill in the event details, schedule, registration deadline, and seat capacity.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5 space-y-4">
          {error && (
            <div className="px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Event Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              minLength={3}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g., Full-Stack Cloud Workshop"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Description <span className="text-rose-500">*</span>
            </label>
            <textarea
              required
              minLength={10}
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe what students will learn or experience at this event..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500 resize-y"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Venue <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={form.venue}
                onChange={(e) => setForm({ ...form, venue: e.target.value })}
                placeholder="e.g., Main Auditorium"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Host / Organizer Display Name
              </label>
              <input
                type="text"
                value={form.hostName}
                onChange={(e) => setForm({ ...form, hostName: e.target.value })}
                placeholder="e.g., Dr. Sarah Johnson"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500"
              >
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Level</label>
              <select
                value={form.level}
                onChange={(e) => setForm({ ...form, level: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500"
              >
                {LEVEL_OPTIONS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Duration (hours)
              </label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                max="100"
                value={form.durationHours}
                onChange={(e) => setForm({ ...form, durationHours: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Start Date & Time <span className="text-rose-500">*</span>
              </label>
              <input
                type="datetime-local"
                required
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                End Date & Time (optional)
              </label>
              <input
                type="datetime-local"
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Registration Deadline <span className="text-rose-500">*</span>
              </label>
              <input
                type="datetime-local"
                required
                value={form.registrationDeadline}
                onChange={(e) => setForm({ ...form, registrationDeadline: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Maximum Capacity <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                required
                min={initialEvent ? Math.max(1, initialEvent.registeredCount || 0) : 1}
                step="1"
                value={form.maxCapacity}
                onChange={(e) => setForm({ ...form, maxCapacity: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Tags (comma-separated, up to 8)
            </label>
            <input
              type="text"
              value={form.tagsText}
              onChange={(e) => setForm({ ...form, tagsText: e.target.value })}
              placeholder="e.g., React, Node.js, Web3"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-1">
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.allowCancellation}
                onChange={(e) => setForm({ ...form, allowCancellation: e.target.checked })}
                className="w-4 h-4 rounded border-slate-300 text-rose-600 focus:ring-rose-500"
              />
              Allow students to cancel before deadline
            </label>
            {isAdmin && (
              <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isFeatured}
                  onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                  className="w-4 h-4 rounded border-slate-300 text-rose-600 focus:ring-rose-500"
                />
                Feature on student dashboard
              </label>
            )}
          </div>

          {isAdmin && organizers.length > 0 && (
            <div className="pt-2 border-t border-slate-100">
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Authorized Organizers (can edit, cancel & view attendees)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-36 overflow-y-auto pr-1">
                {organizers.map((org) => {
                  const id = String(org._id || org.id);
                  const checked = form.authorizedOrganizers.includes(id);
                  return (
                    <label
                      key={id}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border text-xs cursor-pointer transition-colors ${
                        checked
                          ? 'bg-rose-50 border-rose-200 text-rose-900'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleOrganizer(id)}
                        className="rounded border-slate-300 text-rose-600 focus:ring-rose-500"
                      />
                      <div className="min-w-0">
                        <div className="font-semibold truncate">{org.name}</div>
                        <div className="text-[11px] text-slate-500 truncate">{org.email}</div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl text-sm font-semibold bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-60 transition-colors shadow-sm"
            >
              {submitting ? 'Saving...' : initialEvent ? 'Save Changes' : 'Create Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
