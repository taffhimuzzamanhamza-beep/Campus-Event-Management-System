import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Calendar,
  Users,
  Armchair,
  TrendingUp,
  Pencil,
  Ban,
  Trash2,
  Eye,
} from 'lucide-react';
import Layout from '../components/Layout.jsx';
import EventFormModal from '../components/EventFormModal.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { RegistrationStatusBadge } from '../components/StatusBadge.jsx';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatReadableDate } from '../utils/format.js';

export default function OrganizerDashboard() {
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = user?.role === 'admin';

  const [data, setData] = useState(null);
  const [organizers, setOrganizers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [saving, setSaving] = useState(false);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [actionBusy, setActionBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [dash, orgRes] = await Promise.all([
        api.organizerDashboard(),
        isAdmin ? api.listOrganizers() : Promise.resolve({ organizers: [] }),
      ]);
      setData(dash);
      setOrganizers(orgRes.organizers || []);
    } catch (err) {
      toast.error(err.message || 'Failed to load events.');
    } finally {
      setLoading(false);
    }
  }, [isAdmin, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (payload) => {
    setSaving(true);
    try {
      if (editingEvent) {
        const res = await api.updateEvent(editingEvent._id, payload);
        toast.success(res.message || 'Event updated!');
      } else {
        const res = await api.createEvent(payload);
        toast.success(res.message || 'Event created!');
      }
      setModalOpen(false);
      setEditingEvent(null);
      await load();
    } finally {
      setSaving(false);
    }
  };

  const handleCancelEvent = async (reason) => {
    if (!cancelTarget) return;
    setActionBusy(true);
    try {
      const res = await api.cancelEvent(cancelTarget._id, reason);
      toast.success(res.message || 'Event cancelled.');
      setCancelTarget(null);
      await load();
    } catch (err) {
      toast.error(err.message || 'Failed to cancel event.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleDeleteEvent = async () => {
    if (!deleteTarget) return;
    setActionBusy(true);
    try {
      const res = await api.deleteEvent(deleteTarget._id);
      toast.success(res.message || 'Event deleted.');
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast.error(err.message || 'Failed to delete event.');
    } finally {
      setActionBusy(false);
    }
  };

  const stats = data?.stats || {
    totalEvents: 0,
    upcomingEvents: 0,
    totalRegistrations: 0,
    availableSeats: 0,
    fillRate: 0,
  };
  const events = data?.events || [];

  const cards = [
    { label: isAdmin ? 'Total Events' : 'Authorized Events', value: stats.totalEvents, icon: Calendar, bg: 'bg-rose-600' },
    { label: 'Total Registrations', value: stats.totalRegistrations, icon: Users, bg: 'bg-emerald-500' },
    { label: 'Available Seats', value: stats.availableSeats, icon: Armchair, bg: 'bg-amber-500' },
    { label: 'Overall Fill Rate', value: `${stats.fillRate}%`, icon: TrendingUp, bg: 'bg-rose-600' },
  ];

  return (
    <Layout
      title={isAdmin ? 'Manage All Events' : 'Organizer Dashboard'}
      subtitle={
        isAdmin
          ? 'Create, update, cancel events and assign authorized organizers.'
          : 'You can manage and view attendees only for events you are authorized to manage.'
      }
      actions={
        <button
          onClick={() => {
            setEditingEvent(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 text-white text-xs sm:text-sm font-semibold hover:bg-rose-700 shadow-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Create Event
        </button>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="bg-white rounded-2xl border border-slate-200/80 p-5 flex items-center justify-between"
            >
              <div>
                <div className="text-xs font-medium text-slate-500">{c.label}</div>
                <div className="text-2xl font-bold text-slate-900 mt-1">
                  {loading ? '—' : c.value}
                </div>
              </div>
              <div className={`w-11 h-11 rounded-xl ${c.bg} text-white flex items-center justify-center`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {loading ? (
        <div className="h-64 bg-white rounded-2xl border border-slate-200 animate-pulse" />
      ) : events.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No authorized events yet"
          description="Create your first event or ask an administrator to authorize you for an existing event."
          action={
            <button
              onClick={() => {
                setEditingEvent(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700"
            >
              <Plus className="w-4 h-4" /> Create Event
            </button>
          }
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200/80 text-xs text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="text-left px-5 py-3.5 font-semibold">Event</th>
                  <th className="text-left px-4 py-3.5 font-semibold">Date & Deadline</th>
                  <th className="text-left px-4 py-3.5 font-semibold">Seats</th>
                  <th className="text-left px-4 py-3.5 font-semibold">Status</th>
                  <th className="text-right px-5 py-3.5 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {events.map((ev) => {
                  const pct = Math.min(
                    100,
                    Math.round((ev.registeredCount / Math.max(1, ev.maxCapacity)) * 100)
                  );
                  return (
                    <tr key={ev._id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-5 py-4 min-w-[220px]">
                        <Link
                          to={`/manage/events/${ev._id}`}
                          className="font-bold text-slate-900 hover:text-rose-600"
                        >
                          {ev.title}
                        </Link>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {ev.category} · {ev.venue}
                        </div>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className="text-slate-900 font-medium">
                          {formatReadableDate(ev.date)}
                        </div>
                        <div className="text-xs text-slate-400">
                          Deadline: {formatReadableDate(ev.registrationDeadline)}
                        </div>
                      </td>
                      <td className="px-4 py-4 min-w-[140px]">
                        <div className="flex items-center justify-between text-xs font-semibold mb-1">
                          <span className="text-slate-700">
                            {ev.registeredCount}/{ev.maxCapacity}
                          </span>
                          <span className="text-slate-400">{ev.availableSeats} left</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              ev.isFull ? 'bg-rose-500' : pct >= 80 ? 'bg-amber-500' : 'bg-rose-600'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <RegistrationStatusBadge status={ev.registrationStatus} />
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            to={`/manage/events/${ev._id}`}
                            title="View attendees & manage"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-semibold"
                          >
                            <Eye className="w-3.5 h-3.5" /> Attendees
                          </Link>
                          <button
                            onClick={() => {
                              setEditingEvent(ev);
                              setModalOpen(true);
                            }}
                            title="Edit event"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          {!ev.isCancelled && (
                            <button
                              onClick={() => setCancelTarget(ev)}
                              title="Cancel event"
                              className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50"
                            >
                              <Ban className="w-4 h-4" />
                            </button>
                          )}
                          {isAdmin && (
                            <button
                              onClick={() => setDeleteTarget(ev)}
                              title="Delete event"
                              className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <EventFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingEvent(null);
        }}
        onSubmit={handleSave}
        initialEvent={editingEvent}
        organizers={organizers}
        isAdmin={isAdmin}
        submitting={saving}
      />

      <ConfirmModal
        open={Boolean(cancelTarget)}
        title="Cancel Event?"
        message={`All registered students for "${cancelTarget?.title}" will be notified that the event is cancelled.`}
        confirmLabel="Cancel Event"
        withReason
        reasonPlaceholder="Reason for cancellation (shown to students)..."
        loading={actionBusy}
        onConfirm={handleCancelEvent}
        onClose={() => setCancelTarget(null)}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Permanently Delete Event?"
        message={`This will permanently remove "${deleteTarget?.title}" and all associated registration records.`}
        confirmLabel="Delete Event"
        loading={actionBusy}
        onConfirm={handleDeleteEvent}
        onClose={() => setDeleteTarget(null)}
      />
    </Layout>
  );
}
