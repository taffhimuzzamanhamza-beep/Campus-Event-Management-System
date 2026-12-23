import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Calendar, Filter, RotateCcw } from 'lucide-react';
import Layout from '../components/Layout.jsx';
import EventCard from '../components/EventCard.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { CATEGORY_OPTIONS } from '../utils/format.js';

const STATUS_TABS = [
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'past', label: 'Past' },
  { key: 'cancelled', label: 'Cancelled' },
  { key: 'all', label: 'All Events' },
];

export default function BrowseEventsPage() {
  const { user, refreshUnreadCount } = useAuth();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'All');
  const [date, setDate] = useState(searchParams.get('date') || '');
  const [status, setStatus] = useState(searchParams.get('status') || 'upcoming');
  const [sort, setSort] = useState('date_asc');

  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState(CATEGORY_OPTIONS);
  const [loading, setLoading] = useState(true);
  const [registeringId, setRegisteringId] = useState(null);

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.listEvents({
        search: search.trim(),
        category: category === 'All' ? '' : category,
        date,
        status,
        sort: status === 'past' ? 'date_desc' : sort,
      });
      setEvents(res.events || []);
      if (res.categories?.length) setCategories(res.categories);
    } catch (err) {
      toast.error(err.message || 'Failed to load events.');
    } finally {
      setLoading(false);
    }
  }, [search, category, date, status, sort, toast]);

  useEffect(() => {
    const timer = setTimeout(fetchEvents, 200);
    return () => clearTimeout(timer);
  }, [fetchEvents]);

  const handleStatusChange = (nextStatus) => {
    setStatus(nextStatus);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('status', nextStatus);
    setSearchParams(nextParams, { replace: true });
  };

  const resetFilters = () => {
    setSearch('');
    setCategory('All');
    setDate('');
    setStatus('upcoming');
    setSort('date_asc');
    setSearchParams({}, { replace: true });
  };

  const handleRegister = async (eventId) => {
    setRegisteringId(eventId);
    try {
      const res = await api.registerForEvent(eventId);
      toast.success(res.message || 'Registered successfully!');
      await Promise.all([fetchEvents(), refreshUnreadCount()]);
    } catch (err) {
      toast.error(err.message || 'Could not complete registration.');
    } finally {
      setRegisteringId(null);
    }
  };

  const hasFilters = Boolean(search || category !== 'All' || date);

  return (
    <Layout
      title="Browse Events"
      subtitle="Search upcoming, past, and campus-wide events by title, category, or date."
    >
      {/* Status Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="inline-flex bg-white border border-slate-200/80 p-1 rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => handleStatusChange(tab.key)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                status === tab.key
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <span className="text-xs font-medium text-slate-500">
          {loading ? 'Loading...' : `${events.length} event${events.length === 1 ? '' : 's'} found`}
        </span>
      </div>

      {/* Filters bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 mb-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
          <div className="relative lg:col-span-5">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title, venue, host, or tag..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500"
            />
          </div>

          <div className="relative lg:col-span-3">
            <Filter className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500"
            >
              <option value="All">All Categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="relative lg:col-span-2">
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              aria-label="Filter by date"
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500"
            />
          </div>

          <div className="lg:col-span-2 flex gap-2">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500"
            >
              <option value="date_asc">Soonest</option>
              <option value="popular">Most Popular</option>
              <option value="newest">Newest</option>
            </select>
            {hasFilters && (
              <button
                onClick={resetFilters}
                title="Reset filters"
                className="p-2.5 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-900 shrink-0"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-36 rounded-2xl bg-white border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No events match your filters"
          description="Try clearing your search term, selecting a different category, or switching to All Events."
          action={
            <button
              onClick={resetFilters}
              className="px-4 py-2 rounded-xl text-sm font-semibold bg-rose-600 text-white hover:bg-rose-700"
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="space-y-4">
          {events.map((ev) => (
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
