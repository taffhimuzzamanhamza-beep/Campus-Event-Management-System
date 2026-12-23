import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Users,
  ShieldCheck,
  TicketCheck,
  Plus,
  ArrowRight,
  BarChart3,
} from 'lucide-react';
import Layout from '../components/Layout.jsx';
import EventFormModal from '../components/EventFormModal.jsx';
import { RegistrationStatusBadge } from '../components/StatusBadge.jsx';
import { api } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import { formatReadableDate } from '../utils/format.js';

export default function AdminDashboard() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [organizers, setOrganizers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const [dash, orgRes] = await Promise.all([api.adminDashboard(), api.listOrganizers()]);
      setData(dash);
      setOrganizers(orgRes.organizers || []);
    } catch (err) {
      toast.error(err.message || 'Failed to load admin overview.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (payload) => {
    setSaving(true);
    try {
      await api.createEvent(payload);
      toast.success('Event created successfully!');
      setCreateOpen(false);
      await load();
    } finally {
      setSaving(false);
    }
  };

  const stats = data?.stats || {
    totalEvents: 0,
    upcomingEvents: 0,
    totalStudents: 0,
    totalOrganizers: 0,
    activeRegistrations: 0,
  };

  const cards = [
    { label: 'Total Events', value: stats.totalEvents, sub: `${stats.upcomingEvents} upcoming`, icon: Calendar, bg: 'bg-rose-600' },
    { label: 'Active Registrations', value: stats.activeRegistrations, sub: 'Confirmed seats', icon: TicketCheck, bg: 'bg-emerald-500' },
    { label: 'Students', value: stats.totalStudents, sub: 'Registered accounts', icon: Users, bg: 'bg-amber-500' },
    { label: 'Organizers', value: stats.totalOrganizers, sub: 'Event managers', icon: ShieldCheck, bg: 'bg-rose-600' },
  ];

  const categoryStats = data?.categoryStats || [];
  const maxCatRegs = Math.max(1, ...categoryStats.map((c) => c.registrations || 0));

  return (
    <Layout
      title="Admin Dashboard"
      subtitle="Platform-wide oversight of events, registrations, and user roles."
      actions={
        <div className="flex items-center gap-2">
          <Link
            to="/admin/users"
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs sm:text-sm font-semibold hover:bg-slate-50"
          >
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            Organizers & Users
          </Link>
          <button
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 text-white text-xs sm:text-sm font-semibold hover:bg-rose-700 shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Create Event
          </button>
        </div>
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
                <div className="text-[11px] text-slate-400 mt-0.5">{c.sub}</div>
              </div>
              <div className={`w-11 h-11 rounded-xl ${c.bg} text-white flex items-center justify-center`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Events */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900">Recent Events</h2>
            <Link
              to="/organizer"
              className="text-xs font-semibold text-rose-600 hover:text-rose-700 inline-flex items-center gap-1"
            >
              Manage all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {(data?.recentEvents || []).map((ev) => (
              <div
                key={ev._id}
                className="py-3.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <Link
                    to={`/manage/events/${ev._id}`}
                    className="text-sm font-bold text-slate-900 hover:text-rose-600 truncate block"
                  >
                    {ev.title}
                  </Link>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {formatReadableDate(ev.date)} · {ev.registeredCount}/{ev.maxCapacity} seats ·{' '}
                    {(ev.authorizedOrganizers || []).length} organizer
                    {(ev.authorizedOrganizers || []).length === 1 ? '' : 's'}
                  </div>
                </div>
                <RegistrationStatusBadge status={ev.registrationStatus} />
              </div>
            ))}
          </div>
        </div>

        {/* Category Breakdown */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 mb-4">
            <BarChart3 className="w-4 h-4 text-rose-600" />
            Registrations by Category
          </h2>
          {categoryStats.length === 0 ? (
            <p className="text-sm text-slate-500">No category data yet.</p>
          ) : (
            <div className="space-y-4">
              {categoryStats.map((cat) => {
                const width = Math.round(((cat.registrations || 0) / maxCatRegs) * 100);
                return (
                  <div key={cat._id}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-semibold text-slate-700">{cat._id}</span>
                      <span className="text-slate-500">
                        {cat.registrations} regs · {cat.events} event{cat.events === 1 ? '' : 's'}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-rose-500 to-rose-600"
                        style={{ width: `${Math.max(4, width)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-6 pt-4 border-t border-slate-100">
            <Link
              to="/admin/users"
              className="w-full py-2.5 px-4 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 flex items-center justify-center gap-2"
            >
              Manage Users & Organizers <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      <EventFormModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSubmit={handleCreate}
        organizers={organizers}
        isAdmin
        submitting={saving}
      />
    </Layout>
  );
}
