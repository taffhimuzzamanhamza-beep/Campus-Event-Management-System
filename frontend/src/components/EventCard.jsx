import { Link } from 'react-router-dom';
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  Star,
  Timer,
  CheckCircle2,
  Settings,
} from 'lucide-react';
import {
  formatCountdown,
  formatDate,
  formatTimeRange,
  getInitials,
  getMonogramColor,
  getTagColor,
} from '../utils/format.js';

export default function EventCard({
  event,
  userRole,
  onRegister,
  registeringId,
}) {
  const isStudent = userRole === 'student';
  const isBusy = registeringId === event._id;
  const countdown = event.lifecycleStatus === 'upcoming' ? formatCountdown(event.date) : null;
  const timeRange = formatTimeRange(event.date, event.endDate);

  const renderAction = () => {
    if (event.canManage && (userRole === 'admin' || userRole === 'organizer')) {
      return (
        <Link
          to={`/manage/events/${event._id}`}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 transition-colors"
        >
          <Settings className="w-3.5 h-3.5" />
          Manage Event
        </Link>
      );
    }

    if (event.isRegistered) {
      return (
        <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="w-3.5 h-3.5" />
          {event.myRegistration?.status === 'completed' ? 'Completed' : 'Registered'}
        </span>
      );
    }

    if (event.isCancelled) {
      return (
        <span className="inline-flex items-center px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-100 text-slate-500 border border-slate-200">
          Cancelled
        </span>
      );
    }

    if (event.isPast) {
      return (
        <span className="inline-flex items-center px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-100 text-slate-500 border border-slate-200">
          Past Event
        </span>
      );
    }

    if (event.isDeadlinePassed) {
      return (
        <span className="inline-flex items-center px-3.5 py-2 rounded-lg text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
          Deadline Passed
        </span>
      );
    }

    if (event.isFull) {
      return (
        <span className="inline-flex items-center px-3.5 py-2 rounded-lg text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
          Event Full
        </span>
      );
    }

    if (isStudent && onRegister) {
      return (
        <button
          onClick={() => onRegister(event._id)}
          disabled={isBusy}
          className="inline-flex items-center justify-center px-4 py-2 rounded-lg text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-60 transition-colors shadow-sm shadow-rose-600/20 cursor-pointer"
        >
          {isBusy ? 'Registering...' : 'Register Now'}
        </button>
      );
    }

    return (
      <Link
        to={`/events/${event._id}`}
        className="inline-flex items-center px-4 py-2 rounded-lg text-xs font-semibold bg-rose-50 text-rose-600 hover:bg-rose-100 transition-colors"
      >
        View Details
      </Link>
    );
  };

  return (
    <div className="group bg-white border border-slate-200/80 rounded-2xl p-5 hover:border-rose-200 hover:shadow-md transition-all">
      <div className="flex flex-col sm:flex-row gap-4">
        {/* Monogram Badge */}
        <Link
          to={`/events/${event._id}`}
          className={`w-11 h-11 rounded-full ${getMonogramColor(event.category)} text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-sm`}
        >
          {getInitials(event.title)}
        </Link>

        {/* Body */}
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <Link
              to={`/events/${event._id}`}
              className="text-base font-bold text-slate-900 group-hover:text-rose-600 transition-colors"
            >
              {event.title}
            </Link>
            {event.isCancelled && (
              <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                Cancelled
              </span>
            )}
          </div>

          <p className="text-sm text-slate-600 mt-1 line-clamp-2">{event.description}</p>

          {/* Meta row */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500 mt-3">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              {formatDate(event.date)}
            </span>
            {timeRange && (
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                {timeRange}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-slate-400" />
              {event.venue}
            </span>
          </div>

          {/* Badges row */}
          <div className="flex flex-wrap items-center gap-2 mt-3">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200/70">
              {event.category}
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200/70">
              {event.level || 'All Levels'}
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              {Number(event.rating || 4.8).toFixed(1)}
            </span>
          </div>

          {/* Topic tags + right stats */}
          <div className="flex flex-wrap items-center justify-between gap-3 mt-3.5 pt-3 border-t border-slate-100">
            <div className="flex flex-wrap items-center gap-1.5">
              {(event.tags || []).slice(0, 4).map((tag, idx) => (
                <span
                  key={tag}
                  className={`px-2 py-0.5 rounded-md text-[11px] font-medium border ${getTagColor(idx)}`}
                >
                  {tag}
                </span>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-4 ml-auto">
              <div className="flex flex-col items-end gap-0.5">
                <div className="flex items-center gap-3 text-xs text-slate-500">
                  <span
                    className={`inline-flex items-center gap-1 font-medium ${
                      event.isFull ? 'text-rose-600' : 'text-slate-600'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    {event.registeredCount}/{event.maxCapacity}
                  </span>
                  {countdown && (
                    <span className="inline-flex items-center gap-1 text-slate-500">
                      <Timer className="w-3.5 h-3.5" />
                      {countdown}
                    </span>
                  )}
                </div>
                <span className="text-[11px] text-slate-400">
                  by {event.hostName || event.createdBy?.name || 'Campus Admin'}
                </span>
              </div>
              {renderAction()}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
