import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Search,
  Download,
  Pencil,
  Ban,
  Users,
  Armchair,
  Award,
  CheckCircle2,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import Layout from '../components/Layout.jsx';
import EventFormModal from '../components/EventFormModal.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';
import {
  AttendeeStatusBadge,
  RegistrationStatusBadge,
} from '../components/StatusBadge.jsx';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatReadableDate, getInitials } from '../utils/format.js';

export default function ManageEventPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = user?.role === 'admin';

  const [event, setEvent] = useState(null);
  const [registrations, setRegistrations] = useState([]);
  const [allOrganizers, setAllOrganizers] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('active');
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  const [editOpen, setEditOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);

  const loadData = useCallback(async () => {
    setAuthError('');
    try {
      const [res, orgRes] = await Promise.all([
        api.getEventRegistrations(id, { search: search.trim(), status: statusFilter }),
        isAdmin ? api.listOrganizers() : Promise.resolve({ organizers: [] }),
      ]);
      setEvent(res.event);
      setRegistrations(res.registrations || []);
      setAllOrganizers(orgRes.organizers || []);
    } catch (err) {
      if (err.status === 403) {
        setAuthError(err.message || 'You are not authorized to manage this event.');
      } else {
        toast.error(err.message || 'Failed to load attendee data.');
      }
    } finally {
      setLoading(false);
    }
  }, [id, search, statusFilter, isAdmin, toast]);

  useEffect(() => {
    const timer = setTimeout(loadData, 180);
    return () => clearTimeout(timer);
  }, [loadData]);

  const handleUpdateAttendee = async (regId, payload) => {
    try {
      await api.updateAttendeeStatus(id, regId, payload);
      toast.success('Attendee status updated.');
      await loadData();
    } catch (err) {
      toast.error(err.message || 'Update failed.');
    }
  };

  const handleSaveEvent = async (payload) => {
    setSaving(true);
    try {
      await api.updateEvent(id, payload);
      toast.success('Event updated successfully.');
      setEditOpen(false);
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const handleCancelEvent = async (reason) => {
    setSaving(true);
    try {
      await api.cancelEvent(id, reason);
      toast.success('Event cancelled and registered students notified.');
      setCancelOpen(false);
      await loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to cancel event.');
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const blob = await api.exportAttendeesCsv(id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${(event?.title || 'event').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-attendees.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('Attendee CSV downloaded.');
    } catch (err) {
      toast.error(err.message || 'Export failed.');
    } finally {
      setExporting(false);
    }
  };

  const handleToggleOrganizer = async (orgId) => {
    if (!isAdmin || !event) return;
    const current = (event.authorizedOrganizers || []).map((o) => String(o._id || o.id));
    const next = current.includes(orgId)
      ? current.filter((x) => x !== orgId)
      : [...current, orgId];
    try {
      const res = await api.updateEventOrganizers(id, next);
      setEvent((prev) => ({ ...prev, ...res.event }));
      toast.success('Authorized organizers updated.');
    } catch (err) {
      toast.error(err.message || 'Failed to update organizers.');
    }
  };

  if (loading) {
    return (
      <Layout title="Manage Event">
        <div className="h-72 bg-white rounded-2xl border border-slate-200 animate-pulse" />
      </Layout>
    );
  }

  if (authError) {
    return (
      <Layout title="Access Restricted">
        <div className="bg-white rounded-2xl border border-rose-200 p-10 text-center max-w-lg mx-auto">
          <ShieldAlert className="w-12 h-12 text-rose-500 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-slate-900">Unauthorized Event Access</h2>
          <p className="text-sm text-slate-600 mt-1">{authError}</p>
          <Link
            to="/organizer"
            className="inline-flex mt-5 px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700"
          >
            Back to My Events
          </Link>
        </div>
      </Layout>
    );
  }

  const breakdown = event?.statusBreakdown || {};
  const fillPercent = Math.min(
    100,
    Math.round(((event?.registeredCount || 0) / Math.max(1, event?.maxCapacity || 1)) * 100)
  );

  return (
    <Layout
      title={event?.title || 'Manage Event'}
      subtitle={`${event?.category || ''} · ${event?.venue || ''} · ${formatReadableDate(event?.date)}`}
      actions={
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCsv}
            disabled={exporting}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            CSV
          </button>
          <button
            onClick={() => setEditOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" />
            Edit
          </button>
          {!event?.isCancelled && (
            <button
              onClick={() => setCancelOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 text-rose-600 text-xs font-semibold hover:bg-rose-50 cursor-pointer"
            >
              <Ban className="w-3.5 h-3.5" />
              Cancel
            </button>
          )}
        </div>
      }
    >
      <Link
        to="/organizer"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 mb-4"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Managed Events
      </Link>

      {/* Event KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
          <div className="text-xs font-medium text-slate-500">Total Registrations</div>
          <div className="flex items-end justify-between mt-1">
            <span className="text-2xl font-bold text-slate-900">
              {event?.registeredCount} / {event?.maxCapacity}
            </span>
            <Users className="w-5 h-5 text-rose-600" />
          </div>
          <div className="h-1.5 rounded-full bg-slate-100 mt-3 overflow-hidden">
            <div
              className={`h-full rounded-full ${event?.isFull ? 'bg-rose-500' : 'bg-rose-600'}`}
              style={{ width: `${fillPercent}%` }}
            />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">Available Seats</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{event?.availableSeats}</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Armchair className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">Completed / Attended</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">
              {(breakdown.completed || 0) + (breakdown.attended || 0)}
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <Award className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">Registration Status</div>
            <div className="mt-2">
              <RegistrationStatusBadge status={event?.registrationStatus} />
            </div>
          </div>
          <div className="text-right text-xs text-slate-400">
            <div>Cancelled</div>
            <div className="font-bold text-slate-700 text-base">{breakdown.cancelled || 0}</div>
          </div>
        </div>
      </div>

      {/* Admin: Authorized Organizers Panel */}
      {isAdmin && allOrganizers.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 mb-6">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 mb-3">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            Authorized Organizers for This Event
          </div>
          <div className="flex flex-wrap gap-2">
            {allOrganizers.map((org) => {
              const orgId = String(org._id || org.id);
              const active = (event?.authorizedOrganizers || []).some(
                (o) => String(o._id || o.id) === orgId
              );
              return (
                <button
                  key={orgId}
                  onClick={() => handleToggleOrganizer(orgId)}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {active && <CheckCircle2 className="w-3.5 h-3.5" />}
                  {org.name}
                  <span className="opacity-60 font-normal">({org.role})</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Search & Attendee Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search registered students by name, email, or roll no..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/30"
            >
              <option value="active">Active Attendees</option>
              <option value="registered">Registered Only</option>
              <option value="attended">Attended</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
              <option value="all">All Records</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200/80 text-xs text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="text-left px-5 py-3.5 font-semibold">Student</th>
                <th className="text-left px-4 py-3.5 font-semibold">Academic Info</th>
                <th className="text-left px-4 py-3.5 font-semibold">Registered</th>
                <th className="text-left px-4 py-3.5 font-semibold">Status</th>
                <th className="text-right px-5 py-3.5 font-semibold">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {registrations.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-sm text-slate-500">
                    {search
                      ? 'No registered students match your search.'
                      : 'No registrations found for this filter yet.'}
                  </td>
                </tr>
              ) : (
                registrations.map((reg) => (
                  <tr key={reg.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
                          style={{ backgroundColor: reg.student?.avatarColor || '#4f46e5' }}
                        >
                          {getInitials(reg.student?.name)}
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 truncate">
                            {reg.student?.name}
                          </div>
                          <div className="text-xs text-slate-500 truncate">
                            {reg.student?.email}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      <div>{reg.student?.department || '—'}</div>
                      <div className="text-slate-400">
                        {[reg.student?.rollNumber, reg.student?.year].filter(Boolean).join(' · ') || '—'}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                      {formatReadableDate(reg.registeredAt)}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <AttendeeStatusBadge status={reg.status} />
                        {reg.certificateIssued && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                            Cert
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      {reg.status !== 'cancelled' ? (
                        <div className="inline-flex items-center gap-1.5">
                          <select
                            value={reg.status}
                            onChange={(e) =>
                              handleUpdateAttendee(reg.id, { status: e.target.value })
                            }
                            className="px-2 py-1 rounded-lg border border-slate-200 text-xs bg-white"
                          >
                            <option value="registered">Registered</option>
                            <option value="attended">Attended</option>
                            <option value="completed">Completed</option>
                          </select>
                          <button
                            onClick={() =>
                              handleUpdateAttendee(reg.id, {
                                status: reg.status === 'registered' ? 'completed' : reg.status,
                                certificateIssued: !reg.certificateIssued,
                              })
                            }
                            title={
                              reg.certificateIssued ? 'Revoke certificate' : 'Issue certificate'
                            }
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                              reg.certificateIssued
                                ? 'bg-rose-50 text-rose-700 border-rose-200'
                                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            {reg.certificateIssued ? 'Cert Issued' : 'Issue Cert'}
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <EventFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        onSubmit={handleSaveEvent}
        initialEvent={event}
        organizers={allOrganizers}
        isAdmin={isAdmin}
        submitting={saving}
      />

      <ConfirmModal
        open={cancelOpen}
        title="Cancel This Event?"
        message={`All registered students for "${event?.title}" will receive a cancellation notification.`}
        confirmLabel="Cancel Event"
        withReason
        reasonPlaceholder="Optional cancellation reason..."
        loading={saving}
        onConfirm={handleCancelEvent}
        onClose={() => setCancelOpen(false)}
      />
    </Layout>
  );
}
