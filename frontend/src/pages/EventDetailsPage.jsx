import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  Users,
  CheckCircle2,
  AlertCircle,
  Star,
  Timer,
  Settings,
  ShieldCheck,
  Award,
} from 'lucide-react';
import Layout from '../components/Layout.jsx';
import { RegistrationStatusBadge } from '../components/StatusBadge.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import {
  formatCountdown,
  formatReadableDate,
  formatTimeRange,
  getInitials,
  getMonogramColor,
  getTagColor,
} from '../utils/format.js';

export default function EventDetailsPage() {
  const { id } = useParams();
  const { user, refreshUnreadCount } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);

  const loadEvent = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getEvent(id);
      setEvent(res.event);
    } catch (err) {
      setError(err.message || 'Event not found.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadEvent();
  }, [loadEvent]);

  const handleRegister = async () => {
    setBusy(true);
    try {
      const res = await api.registerForEvent(event._id);
      toast.success(res.message || 'Registration confirmed!');
      await Promise.all([loadEvent(), refreshUnreadCount()]);
    } catch (err) {
      toast.error(err.message || 'Registration failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleCancelRegistration = async () => {
    if (!event?.myRegistration?.id) return;
    setBusy(true);
    try {
      const res = await api.cancelRegistration(event.myRegistration.id);
      toast.success(res.message || 'Registration cancelled.');
      setCancelModalOpen(false);
      await Promise.all([loadEvent(), refreshUnreadCount()]);
    } catch (err) {
      toast.error(err.message || 'Could not cancel registration.');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <Layout title="Event Details">
        <div className="h-72 bg-white rounded-2xl border border-slate-200 animate-pulse" />
      </Layout>
    );
  }

  if (error || !event) {
    return (
      <Layout title="Event Details">
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-slate-900">Unable to load event</h2>
          <p className="text-sm text-slate-500 mt-1">{error}</p>
          <button
            onClick={() => navigate('/events')}
            className="mt-5 px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700"
          >
            Back to Events
          </button>
        </div>
      </Layout>
    );
  }

  const fillPercent = Math.min(
    100,
    Math.round((event.registeredCount / Math.max(1, event.maxCapacity)) * 100)
  );
  const canCancelMyReg =
    event.isRegistered &&
    event.myRegistration?.status === 'registered' &&
    (event.isCancelled ||
      (event.allowCancellation && !event.isPast && !event.isDeadlinePassed));

  return (
    <Layout
      title="Event Details"
      subtitle={event.category}
      actions={
        event.canManage ? (
          <Link
            to={`/manage/events/${event._id}`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
          >
            <Settings className="w-3.5 h-3.5" />
            Manage Event
          </Link>
        ) : null
      }
    >
      <Link
        to="/events"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 mb-4"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Events
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main info */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-7">
            <div className="flex flex-wrap items-start gap-4">
              <div
                className={`w-14 h-14 rounded-2xl ${getMonogramColor(event.category)} text-white flex items-center justify-center font-bold text-lg shrink-0`}
              >
                {getInitials(event.title)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <RegistrationStatusBadge status={event.registrationStatus} />
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                    {event.level}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {Number(event.rating || 4.8).toFixed(1)}
                  </span>
                </div>
                <h1 className="text-2xl font-bold text-slate-900">{event.title}</h1>
                <p className="text-sm text-slate-500 mt-1">
                  Hosted by <span className="font-semibold text-slate-700">{event.hostName || event.createdBy?.name}</span>
                </p>
              </div>
            </div>

            {event.isCancelled && (
              <div className="mt-5 px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-start gap-2.5">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-600" />
                <div>
                  <div className="font-semibold">This event has been cancelled.</div>
                  {event.cancellationReason && (
                    <div className="text-xs mt-0.5 text-rose-700">{event.cancellationReason}</div>
                  )}
                </div>
              </div>
            )}

            <div className="mt-6">
              <h2 className="text-sm font-bold text-slate-900 mb-2">About This Event</h2>
              <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                {event.description}
              </p>
            </div>

            {(event.tags || []).length > 0 && (
              <div className="flex flex-wrap gap-2 mt-5 pt-5 border-t border-slate-100">
                {event.tags.map((tag, idx) => (
                  <span
                    key={tag}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium border ${getTagColor(idx)}`}
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Authorized organizers */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-4">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Authorized Organizers
            </h2>
            {(event.authorizedOrganizers || []).length === 0 ? (
              <p className="text-sm text-slate-500">Managed directly by campus administrators.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {event.authorizedOrganizers.map((org) => (
                  <div
                    key={org._id || org.id}
                    className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100"
                  >
                    <div className="w-9 h-9 rounded-full bg-rose-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                      {getInitials(org.name)}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 truncate">{org.name}</div>
                      <div className="text-xs text-slate-500 truncate">
                        {org.department || org.email}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Registration sidebar card */}
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 sticky top-24">
            <h2 className="text-sm font-bold text-slate-900 mb-4">Event Schedule & Seats</h2>

            <div className="space-y-3.5 text-sm">
              <div className="flex items-start gap-3">
                <Calendar className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" />
                <div>
                  <div className="text-xs text-slate-400">Event Date</div>
                  <div className="font-semibold text-slate-900">{formatReadableDate(event.date)}</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" />
                <div>
                  <div className="text-xs text-slate-400">Time & Duration</div>
                  <div className="font-semibold text-slate-900">
                    {formatTimeRange(event.date, event.endDate)} ({event.durationHours}h)
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" />
                <div>
                  <div className="text-xs text-slate-400">Venue</div>
                  <div className="font-semibold text-slate-900">{event.venue}</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Timer className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                <div>
                  <div className="text-xs text-slate-400">Registration Deadline</div>
                  <div className="font-semibold text-slate-900">
                    {formatReadableDate(event.registrationDeadline)}
                  </div>
                  {event.lifecycleStatus === 'upcoming' && !event.isDeadlinePassed && (
                    <div className="text-xs text-emerald-600 font-medium mt-0.5">
                      Closes in {formatCountdown(event.registrationDeadline)}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Seat meter */}
            <div className="mt-5 pt-5 border-t border-slate-100">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-semibold text-slate-700 inline-flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" /> Seats Filled
                </span>
                <span className="font-bold text-slate-900">
                  {event.registeredCount} / {event.maxCapacity}
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    event.isFull ? 'bg-rose-500' : fillPercent >= 80 ? 'bg-amber-500' : 'bg-rose-600'
                  }`}
                  style={{ width: `${fillPercent}%` }}
                />
              </div>
              <div className="text-xs text-slate-500 mt-1.5">
                {event.availableSeats === 0
                  ? 'No seats remaining'
                  : `${event.availableSeats} seat${event.availableSeats === 1 ? '' : 's'} available`}
              </div>
            </div>

            {/* Action area */}
            <div className="mt-6 space-y-2.5">
              {user?.role === 'student' && event.isRegistered && (
                <>
                  <div className="w-full py-2.5 px-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold flex items-center justify-center gap-2">
                    <CheckCircle2 className="w-4 h-4" />
                    {event.myRegistration?.status === 'completed'
                      ? 'Completed'
                      : event.myRegistration?.status === 'attended'
                        ? 'Attended'
                        : 'You are Registered!'}
                  </div>
                  {event.myRegistration?.certificateIssued && (
                    <div className="w-full py-2 px-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center justify-center gap-1.5">
                      <Award className="w-4 h-4" /> Certificate Issued
                    </div>
                  )}
                  {canCancelMyReg && (
                    <button
                      onClick={() => setCancelModalOpen(true)}
                      disabled={busy}
                      className="w-full py-2.5 px-4 rounded-xl border border-rose-200 text-rose-600 text-sm font-semibold hover:bg-rose-50 transition-colors cursor-pointer"
                    >
                      Cancel Registration
                    </button>
                  )}
                </>
              )}

              {user?.role === 'student' && !event.isRegistered && (
                <button
                  onClick={handleRegister}
                  disabled={busy || event.registrationStatus !== 'open'}
                  className="w-full py-2.5 px-4 rounded-xl bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors shadow-sm cursor-pointer"
                >
                  {busy
                    ? 'Registering...'
                    : event.registrationStatus === 'open'
                      ? 'Register Now'
                      : event.registrationStatus === 'full'
                        ? 'Event is Full'
                        : event.registrationStatus === 'deadline_passed'
                          ? 'Registration Deadline Passed'
                          : event.registrationStatus === 'cancelled'
                            ? 'Event Cancelled'
                            : 'Past Event'}
                </button>
              )}

              {event.canManage && (
                <Link
                  to={`/manage/events/${event._id}`}
                  className="w-full py-2.5 px-4 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 flex items-center justify-center gap-2 transition-colors"
                >
                  <Settings className="w-4 h-4" />
                  Open Organizer Console
                </Link>
              )}

              {!event.allowCancellation && user?.role === 'student' && (
                <p className="text-[11px] text-slate-400 text-center">
                  Cancellation is disabled by the organizer for this event.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={cancelModalOpen}
        title="Cancel Registration?"
        message={`Are you sure you want to give up your seat for "${event.title}"?`}
        confirmLabel="Cancel Registration"
        loading={busy}
        onConfirm={handleCancelRegistration}
        onClose={() => setCancelModalOpen(false)}
      />
    </Layout>
  );
}
