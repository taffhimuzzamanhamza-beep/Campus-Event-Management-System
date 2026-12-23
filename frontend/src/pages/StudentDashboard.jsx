import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Award,
  BookOpen,
  Star,
  Zap,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import Layout from '../components/Layout.jsx';
import EventCard from '../components/EventCard.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export default function StudentDashboard() {
  const { user, refreshUnreadCount } = useAuth();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [registeringId, setRegisteringId] = useState(null);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await api.studentDashboard();
      setData(res);
    } catch (err) {
      toast.error(err.message || 'Failed to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleRegister = async (eventId) => {
    setRegisteringId(eventId);
    try {
      const res = await api.registerForEvent(eventId);
      toast.success(res.message || 'Registered successfully!');
      await Promise.all([loadDashboard(), refreshUnreadCount()]);
    } catch (err) {
      toast.error(err.message || 'Registration failed.');
    } finally {
      setRegisteringId(null);
    }
  };

  const stats = data?.stats || {
    registeredEvents: 0,
    completedEvents: 0,
    learningHours: 0,
    certificates: 0,
    newThisWeek: 0,
  };

  const statCards = [
    {
      label: 'Registered Events',
      value: stats.registeredEvents,
      icon: Calendar,
      bg: 'bg-rose-600',
    },
    {
      label: 'Completed Events',
      value: stats.completedEvents,
      icon: Award,
      bg: 'bg-emerald-500',
    },
    {
      label: 'Learning Hours',
      value: `${stats.learningHours}h`,
      icon: BookOpen,
      bg: 'bg-amber-500',
    },
    {
      label: 'Certificates',
      value: stats.certificates,
      icon: Star,
      bg: 'bg-rose-600',
    },
  ];

  return (
    <Layout
      title="Student Dashboard"
      subtitle={`Welcome back, ${user?.name || 'Student'}! Manage your events and activities.`}
    >
      {/* KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white rounded-2xl border border-slate-200/80 p-5 flex items-center justify-between shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
            >
              <div>
                <div className="text-xs font-medium text-slate-500">{card.label}</div>
                <div className="text-2xl font-bold text-slate-900 mt-1">
                  {loading ? '—' : card.value}
                </div>
              </div>
              <div
                className={`w-11 h-11 rounded-xl ${card.bg} text-white flex items-center justify-center shadow-sm`}
              >
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-rose-500 via-rose-600 to-rose-600 p-6 sm:p-7 text-white mb-6 shadow-md shadow-rose-500/15">
        <div className="absolute -right-10 -top-10 w-56 h-56 rounded-full bg-white/10" />
        <div className="relative z-10 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold flex items-center gap-2">
              Discover Amazing Events!
              <Sparkles className="w-5 h-5 text-amber-300" />
            </h2>
            <p className="text-sm text-rose-100 mt-1">
              Expand your knowledge and connect with fellow students across campus.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 mt-4">
              <span className="px-3 py-1 rounded-full bg-white/20 backdrop-blur text-xs font-medium">
                {stats.newThisWeek} Event{stats.newThisWeek === 1 ? '' : 's'} This Week
              </span>
              <Link
                to="/events"
                className="px-3 py-1 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur text-xs font-medium inline-flex items-center gap-1 transition-colors"
              >
                Explore All Events
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>
          <div className="hidden sm:flex w-16 h-16 rounded-full bg-white/15 backdrop-blur items-center justify-center shrink-0">
            <Zap className="w-8 h-8 text-white" />
          </div>
        </div>
      </div>

      {/* Featured Events */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-slate-600" />
          <h3 className="text-base font-bold text-slate-900">Featured Events</h3>
        </div>
        <Link
          to="/events"
          className="text-xs font-semibold text-rose-600 hover:text-rose-700 inline-flex items-center gap-1"
        >
          View all <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-36 rounded-2xl bg-white border border-slate-200 animate-pulse"
            />
          ))}
        </div>
      ) : (data?.featuredEvents || []).length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No upcoming events right now"
          description="Check back soon or browse past events from the catalog."
          action={
            <Link
              to="/events?status=all"
              className="px-4 py-2 rounded-xl text-sm font-semibold bg-rose-600 text-white hover:bg-rose-700"
            >
              Browse All Events
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {data.featuredEvents.map((ev) => (
            <EventCard
              key={ev._id}
              event={ev}
              userRole={user?.role}
              onRegister={handleRegister}
              registeringId={registeringId}
            />
          ))}
        </div>
      )}
    </Layout>
  );
}
