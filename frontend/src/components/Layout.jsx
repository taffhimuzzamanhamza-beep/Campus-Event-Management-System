import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Search,
  UserCheck,
  Bell,
  User,
  LogOut,
  GraduationCap,
  CalendarCog,
  Users,
  ShieldCheck,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { getInitials } from '../utils/format.js';

export default function Layout({ title, subtitle, actions, children }) {
  const { user, unreadCount, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [];
  if (user?.role === 'admin') {
    navItems.push(
      { to: '/admin', label: 'Admin Dashboard', icon: ShieldCheck, end: true },
      { to: '/organizer', label: 'Manage Events', icon: CalendarCog },
      { to: '/admin/users', label: 'Users & Roles', icon: Users },
      { to: '/events', label: 'Browse Events', icon: Search },
      { to: '/notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
      { to: '/profile', label: 'Profile', icon: User }
    );
  } else if (user?.role === 'organizer') {
    navItems.push(
      { to: '/organizer', label: 'Organizer Dashboard', icon: CalendarCog, end: true },
      { to: '/events', label: 'Browse Events', icon: Search },
      { to: '/notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
      { to: '/profile', label: 'Profile', icon: User }
    );
  } else {
    navItems.push(
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/events', label: 'Browse Events', icon: Search },
      { to: '/my-registrations', label: 'My Registrations', icon: UserCheck },
      { to: '/notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
      { to: '/profile', label: 'Profile', icon: User }
    );
  }

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-white border-r border-slate-200/80">
      {/* Brand */}
      <div className="px-5 py-5 border-b border-slate-100 flex items-center justify-between">
        <NavLink
          to={user?.role === 'admin' ? '/admin' : user?.role === 'organizer' ? '/organizer' : '/dashboard'}
          className="flex items-center gap-3"
          onClick={() => setMobileOpen(false)}
        >
          <div className="w-9 h-9 rounded-xl bg-rose-900 flex items-center justify-center shadow-sm shadow-rose-900/20">
            <GraduationCap className="w-5 h-5 text-white" />
          </div>
          <div className="leading-tight">
            <div className="text-sm font-bold text-slate-900">UniEvents</div>
            <div className="text-xs text-slate-500">Event System</div>
          </div>
        </NavLink>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-rose-50 text-rose-600 border border-rose-100'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-transparent'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="flex-1 truncate">{item.label}</span>
              {item.badge > 0 && (
                <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-rose-500 text-white">
                  {item.badge > 99 ? '99+' : item.badge}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom user profile card */}
      <div className="p-3 border-t border-slate-100">
        <div className="flex items-center gap-3 px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-100">
          <div
            className="w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
            style={{ backgroundColor: user?.avatarColor || '#059669' }}
          >
            {getInitials(user?.name || 'U')}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-semibold text-slate-900 truncate">{user?.name}</div>
            <div className="text-xs text-slate-500 capitalize truncate">{user?.role}</div>
          </div>
          <button
            onClick={handleLogout}
            title="Sign out"
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
            aria-label="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#f4f6fa]">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile sidebar drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-50 w-64 h-full shadow-2xl">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-200/80 px-4 sm:px-8 py-4">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                onClick={() => setMobileOpen(true)}
                className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h1 className="text-lg sm:text-xl font-bold text-slate-900 truncate">{title}</h1>
                {subtitle && (
                  <p className="text-xs sm:text-sm text-slate-500 truncate mt-0.5">{subtitle}</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {actions}
              <button
                onClick={() => navigate('/notifications')}
                className="relative p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                aria-label="Notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white" />
                )}
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-8 py-6">
          <div className="max-w-6xl mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}
