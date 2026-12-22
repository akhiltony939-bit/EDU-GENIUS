import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  ClipboardCheck,
  LayoutDashboard,
  LogOut,
  Menu,
  Shield,
  Trophy,
  UserCircle,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import type { NotificationItem } from '../types';

interface AppShellProps {
  title: string;
  breadcrumb: string;
  actions?: ReactNode;
  children: ReactNode;
}

export function AppShell({ title, breadcrumb, actions, children }: AppShellProps) {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  useEffect(() => {
    let active = true;
    apiRequest<{ notifications: NotificationItem[] }>('/api/notifications')
      .then((res) => {
        if (active) setNotifications(res.notifications);
      })
      .catch(() => {
        // Ignore transient fetch errors in shell notification badge
      });
    return () => {
      active = false;
    };
  }, [title]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAllRead = async () => {
    try {
      await apiRequest('/api/notifications/read-all', { method: 'POST' });
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch {
      // Leave unread state unchanged on failure
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const studentLinks = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/courses', label: 'Courses', icon: BookOpen },
    { to: '/quizzes', label: 'Assessments', icon: ClipboardCheck },
    { to: '/assistant', label: 'AI Assistant', icon: Bot },
    { to: '/analytics', label: 'Analytics', icon: BarChart3 },
    { to: '/leaderboard', label: 'Leaderboard', icon: Trophy },
    { to: '/profile', label: 'Profile', icon: UserCircle },
  ];

  const adminLinks = [
    { to: '/admin', label: 'Overview', icon: Shield, end: true },
    { to: '/admin/courses', label: 'Manage Courses', icon: BookOpen, end: false },
    { to: '/admin/quizzes', label: 'Quizzes & AI Gen', icon: ClipboardCheck, end: false },
    { to: '/admin/students', label: 'Students & Attempts', icon: BarChart3, end: false },
    { to: '/profile', label: 'Account', icon: UserCircle, end: false },
  ];

  const links = isAdmin ? adminLinks : studentLinks;

  const navContent = (
    <div className="flex flex-col h-full">
      <div className="h-16 px-6 flex items-center justify-between border-b border-slate-800/80">
        <Link
          to={isAdmin ? '/admin' : '/dashboard'}
          className="font-display text-lg font-bold tracking-tight text-[#F8FAFC] whitespace-nowrap shrink-0"
        >
          EDU GENIUS
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 text-[#94A3B8] hover:text-white rounded-md"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
        {links.map((item) => {
          const Icon = item.icon;
          const endProp = 'end' in item ? Boolean(item.end) : false;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={endProp}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#2563EB]/20 text-[#38BDF8] border border-[#38BDF8]/25'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#11243A]/70 border border-transparent'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800/80 space-y-3">
        <div className="px-2">
          <div className="text-sm font-semibold text-[#F8FAFC] truncate">{user?.name}</div>
          <div className="text-xs text-[#94A3B8] truncate">
            {isAdmin ? 'Administrator' : `Student · ${user?.points ?? 0} pts`}
            {user?.isDemo ? ' · Demo' : ''}
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-[#94A3B8] hover:text-white bg-[#11243A]/80 hover:bg-[#1E3A5F] border border-slate-700/60 rounded-lg transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#07111F] text-[#F8FAFC] flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 border-r border-slate-800/80 bg-[#0D1B2A]/95 sticky top-0 h-screen">
        {navContent}
      </aside>

      {/* Mobile drawer */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-64 max-w-[82vw] bg-[#0D1B2A] border-r border-slate-800 h-full z-10">
            {navContent}
          </aside>
        </div>
      )}

      {/* Main content area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 border-b border-slate-800/80 bg-[#07111F]/90 backdrop-blur-md px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 text-[#94A3B8] hover:text-white rounded-lg hover:bg-[#11243A]"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="text-xs text-[#94A3B8] truncate">{breadcrumb}</div>
              <h1 className="font-display text-lg font-bold text-[#F8FAFC] truncate leading-tight">
                {title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {actions}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                className="relative p-2 text-[#94A3B8] hover:text-white bg-[#11243A]/70 border border-slate-700/60 rounded-lg transition-colors cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 text-[10px] font-bold bg-[#2563EB] text-white rounded-full flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-xl border border-slate-700/80 bg-[#0D1B2A] shadow-2xl overflow-hidden z-50">
                  <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
                    <span className="text-sm font-semibold text-[#F8FAFC]">Notifications</span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllRead}
                        className="text-xs text-[#38BDF8] hover:underline cursor-pointer"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-800/80">
                    {notifications.length === 0 ? (
                      <div className="px-4 py-6 text-sm text-[#94A3B8] text-center">
                        No notifications yet.
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`px-4 py-3 text-sm ${n.read ? 'opacity-70' : 'bg-[#11243A]/60'}`}
                        >
                          <div className="font-medium text-[#F8FAFC]">{n.title}</div>
                          <div className="text-xs text-[#94A3B8] mt-1 leading-relaxed">
                            {n.message}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
