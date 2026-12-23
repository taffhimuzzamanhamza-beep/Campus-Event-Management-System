import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, Calendar, CheckCircle2, AlertTriangle, Info } from 'lucide-react';
import Layout from '../components/Layout.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { relativeTime } from '../utils/format.js';

export default function NotificationsPage() {
  const { setUnreadCount } = useAuth();
  const toast = useToast();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await api.listNotifications();
      setNotifications(res.notifications || []);
      setUnreadCount(res.unreadCount || 0);
    } catch (err) {
      toast.error(err.message || 'Failed to load notifications.');
    } finally {
      setLoading(false);
    }
  }, [setUnreadCount, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleMarkRead = async (id) => {
    try {
      await api.markNotificationRead(id);
      await load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleMarkAll = async () => {
    try {
      await api.markAllNotificationsRead();
      toast.success('All notifications marked as read.');
      await load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const getIcon = (type) => {
    switch (type) {
      case 'success':
        return { Icon: CheckCircle2, cls: 'bg-emerald-50 text-emerald-600' };
      case 'warning':
        return { Icon: AlertTriangle, cls: 'bg-amber-50 text-amber-600' };
      case 'event':
      case 'registration':
        return { Icon: Calendar, cls: 'bg-rose-50 text-rose-600' };
      default:
        return { Icon: Info, cls: 'bg-slate-100 text-slate-600' };
    }
  };

  const hasUnread = notifications.some((n) => !n.read);

  return (
    <Layout
      title="Notifications"
      subtitle="Stay up to date with event registrations, cancellations, and certificates."
      actions={
        hasUnread ? (
          <button
            onClick={handleMarkAll}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <CheckCheck className="w-4 h-4" />
            Mark all read
          </button>
        ) : null
      }
    >
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 rounded-2xl bg-white border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="All caught up!"
          description="You don't have any notifications right now."
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => {
            const { Icon, cls } = getIcon(n.type);
            return (
              <div
                key={n._id}
                className={`rounded-2xl border p-4 flex items-start gap-4 transition-colors ${
                  n.read
                    ? 'bg-white border-slate-200/80'
                    : 'bg-rose-50/40 border-rose-200/80 shadow-[0_1px_2px_rgba(37,99,235,0.06)]'
                }`}
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${cls}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900">{n.title}</h3>
                    <span className="text-[11px] text-slate-400 shrink-0">
                      {relativeTime(n.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 mt-0.5">{n.message}</p>
                  <div className="flex items-center gap-4 mt-2">
                    {n.event?._id && (
                      <Link
                        to={`/events/${n.event._id}`}
                        className="text-xs font-semibold text-rose-600 hover:text-rose-700"
                      >
                        View Event →
                      </Link>
                    )}
                    {!n.read && (
                      <button
                        onClick={() => handleMarkRead(n._id)}
                        className="text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
                      >
                        Mark read
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Layout>
  );
}
