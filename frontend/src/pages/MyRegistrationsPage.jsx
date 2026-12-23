import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Award, Trash2, ArrowRight, UserCheck } from 'lucide-react';
import Layout from '../components/Layout.jsx';
import { AttendeeStatusBadge } from '../components/StatusBadge.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatReadableDate, formatTime } from '../utils/format.js';

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'registered', label: 'Registered' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' },
];

export default function MyRegistrationsPage() {
  const { refreshUnreadCount } = useAuth();
  const toast = useToast();
  const [tab, setTab] = useState('all');
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [target, setTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.myRegistrations(tab);
      setRegistrations(res.registrations || []);
    } catch (err) {
      toast.error(err.message || 'Failed to load registrations.');
    } finally {
      setLoading(false);
    }
  }, [tab, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleConfirmCancel = async () => {
    if (!target) return;
    setCancelling(true);
    try {
      const res = await api.cancelRegistration(target.id);
      toast.success(res.message || 'Registration cancelled.');
      setTarget(null);
      await Promise.all([load(), refreshUnreadCount()]);
    } catch (err) {
      toast.error(err.message || 'Could not cancel registration.');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <Layout
      title="My Registrations"
      subtitle="Track your registered events, participation status, and certificates."
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="inline-flex bg-white border border-slate-200/80 p-1 rounded-xl">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                tab === t.key
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <span className="text-xs font-medium text-slate-500">
          {registrations.length} record{registrations.length === 1 ? '' : 's'}
        </span>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 bg-white rounded-2xl border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : registrations.length === 0 ? (
        <EmptyState
          icon={UserCheck}
          title="No registrations here yet"
          description="Discover upcoming workshops, seminars, and cultural events to reserve your seat."
          action={
            <Link
              to="/events"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700"
            >
              Browse Events <ArrowRight className="w-4 h-4" />
            </Link>
          }
        />
      ) : (
        <div className="space-y-3.5">
          {registrations.map((reg) => {
            const ev = reg.event;
            return (
              <div
                key={reg.id}
                className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-rose-200 transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <AttendeeStatusBadge status={reg.status} />
                    <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                      {ev.category}
                    </span>
                    {ev.isCancelled && (
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                        Event Cancelled
                      </span>
                    )}
                    {reg.certificateIssued && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                        <Award className="w-3 h-3" /> Certificate
                      </span>
                    )}
                  </div>
                  <Link
                    to={`/events/${ev._id}`}
                    className="text-base font-bold text-slate-900 hover:text-rose-600 transition-colors"
                  >
                    {ev.title}
                  </Link>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 mt-1.5">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      {formatReadableDate(ev.date)} at {formatTime(ev.date)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      {ev.venue}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <Link
                    to={`/events/${ev._id}`}
                    className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors"
                  >
                    View Event
                  </Link>
                  {reg.canCancel && (
                    <button
                      onClick={() => setTarget(reg)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-rose-200 text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(target)}
        title="Cancel Registration?"
        message={
          target
            ? `Are you sure you want to cancel your registration for "${target.event?.title}"?`
            : ''
        }
        confirmLabel="Cancel Registration"
        loading={cancelling}
        onConfirm={handleConfirmCancel}
        onClose={() => setTarget(null)}
      />
    </Layout>
  );
}
