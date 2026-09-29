import React, { useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  Stethoscope,
  Calendar,
  Sparkles,
  Pill,
  Package,
  HeartHandshake,
  Bell,
  User,
  LogOut,
  ChevronRight,
  Menu,
  X,
  Droplet,
  Heart,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.js';
import axiosClient from '../../api/axiosClient.js';
import { Notification, formatBloodGroup } from '../../types/index.js';

export const UserLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showNotifDropdown, setShowNotifDropdown] = useState<boolean>(false);

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 20000);
    return () => clearInterval(interval);
  }, []);

  const fetchNotifications = async () => {
    try {
      const res = await axiosClient.get<{ success: boolean; unreadCount: number; notifications: Notification[] }>('/patient/notifications');
      if (res.data?.success) {
        setUnreadCount(res.data.unreadCount || 0);
        setNotifications(res.data.notifications || []);
      }
    } catch {
      try {
        const res = await axiosClient.get<{ success: boolean; unreadCount: number; notifications: Notification[] }>('/user/notifications');
        if (res.data?.success) {
          setUnreadCount(res.data.unreadCount || 0);
          setNotifications(res.data.notifications || []);
        }
      } catch {}
    }
  };

  const navItems = [
    {
      label: 'Dashboard',
      path: '/patient/dashboard',
      icon: LayoutDashboard,
      badge: null,
    },
    {
      label: 'Reports',
      path: '/patient/reports',
      icon: FileText,
      badge: null,
    },
    {
      label: 'Doctors',
      path: '/patient/doctors',
      icon: Stethoscope,
      badge: user?.profile?.preferred_doctor ? 'Primary' : null,
      badgeColor: 'bg-sky-100 text-river-700',
    },
    {
      label: 'Meetings',
      path: '/patient/meetings',
      icon: Calendar,
      badge: null,
    },
    {
      label: 'Chatbot',
      path: '/patient/chatbot',
      icon: Sparkles,
      badge: 'AI',
      badgeColor: 'bg-mint-100 text-river-700 font-semibold',
    },
    {
      label: 'Medicines',
      path: '/patient/medicines',
      icon: Pill,
      badge: null,
    },
    {
      label: 'Orders',
      path: '/patient/orders',
      icon: Package,
      badge: null,
    },
    {
      label: 'Camps',
      path: '/patient/camps',
      icon: HeartHandshake,
      badge: null,
    },
    {
      label: 'Notifications',
      path: '/patient/notifications',
      icon: Bell,
      badge: unreadCount > 0 ? `${unreadCount}` : null,
      badgeColor: 'bg-sky-500 text-white',
    },
    {
      label: 'Profile',
      path: '/patient/profile',
      icon: User,
      badge: null,
    },
  ];

  const handleMarkRead = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await axiosClient.patch(`/patient/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, readAt: new Date().toISOString(), read_at: new Date().toISOString() } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch {
      try {
        await axiosClient.patch(`/user/notifications/${id}/read`);
        setNotifications((prev) => (prev.map((n) => (n.id === id ? { ...n, read_at: new Date().toISOString() } : n))));
        setUnreadCount((prev) => Math.max(0, prev - 1));
      } catch {}
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col md:flex-row bg-gradient-to-b from-sky-50/40 via-mist-50 to-white text-ink-900">
      {/* Mobile Top App Bar */}
      <div className="md:hidden flex items-center justify-between px-4 py-3 bg-white/90 backdrop-blur-md border-b border-sky-100">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-sky-500 flex items-center justify-center text-white shadow-soft">
            <Droplet className="w-4 h-4 fill-current" />
          </div>
          <span className="font-heading font-semibold text-sm text-ink-900">Hemocare</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate('/patient/notifications')}
            className="relative p-2 rounded-btn bg-sky-50 text-ink-600"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 px-1.5 py-0.2 text-[10px] font-bold bg-sky-500 text-white rounded-full">
                {unreadCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="p-2 rounded-btn bg-sky-50 text-ink-600"
          >
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Sidebar Navigation */}
      <aside
        className={`${
          isMobileMenuOpen ? 'block' : 'hidden'
        } md:flex flex-col w-full md:w-64 bg-white/90 backdrop-blur-md border-r border-sky-100 flex-shrink-0 transition-calm z-20`}
      >
        {/* Sidebar Header Brand */}
        <div className="p-5 border-b border-sky-100/70 bg-gradient-to-br from-sky-50/70 to-transparent">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-sky-500 to-river-600 flex items-center justify-center text-white font-semibold text-sm shadow-soft">
              {user?.name ? user.name.slice(0, 2).toUpperCase() : 'PT'}
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-heading font-semibold text-xs text-ink-900 truncate">{user?.name || 'Patient'}</h3>
              <p className="text-[11px] text-ink-600 truncate">{user?.email}</p>
              <div className="flex items-center gap-1.5 mt-1">
                <span className="inline-flex items-center gap-1 px-2 py-0.2 rounded-full text-[10px] font-medium bg-sky-100/70 text-river-700">
                  <Heart className="w-2.5 h-2.5 fill-sky-500 text-sky-500" />
                  {formatBloodGroup(user?.blood_group || user?.profile?.blood_group)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Items (10 Patient Features) */}
        <nav className="p-3.5 space-y-1 flex-1 overflow-y-auto">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-ink-600 px-3 py-1">
            Patient Portal
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => setIsMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between px-3 py-2 rounded-full font-medium text-xs transition-calm ${
                    isActive
                      ? 'bg-sky-500 text-white shadow-soft font-semibold'
                      : 'text-ink-600 hover:bg-sky-50 hover:text-river-700'
                  }`
                }
              >
                <div className="flex items-center gap-2.5">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-sky-500'}`} />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span
                    className={`px-2 py-0.5 text-[10px] font-medium rounded-full ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : item.badgeColor || 'bg-sky-100 text-river-700'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Bottom User Area & Logout */}
        <div className="p-4 border-t border-sky-100/70 bg-mist-50/50">
          <button
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-full text-ink-600 hover:text-danger hover:bg-white text-xs font-medium transition-calm cursor-pointer border border-transparent hover:border-sky-100"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Feature Content Viewport */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Desktop Header Breadcrumb Bar */}
        <header className="hidden md:flex items-center justify-between px-8 py-3.5 bg-white/70 backdrop-blur-md border-b border-sky-100/60 sticky top-0 z-10">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-medium text-ink-600">Hemocare</span>
            <ChevronRight className="w-3 h-3 text-ink-400" />
            <span className="font-semibold text-river-600">
              {navItems.find((n) => n.path === location.pathname)?.label || 'Overview'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* Notifications Dropdown Pill */}
            <div className="relative">
              <button
                onClick={() => setShowNotifDropdown(!showNotifDropdown)}
                className="relative p-2 rounded-full bg-sky-50/80 hover:bg-sky-100/80 text-ink-600 hover:text-river-700 transition-calm cursor-pointer"
                title="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 px-1.5 py-0.2 text-[10px] font-bold bg-sky-500 text-white rounded-full">
                    {unreadCount}
                  </span>
                )}
              </button>

              {showNotifDropdown && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-card shadow-soft-md border border-sky-100 overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-150">
                  <div className="flex items-center justify-between px-4 py-3 bg-sky-50/60 border-b border-sky-100">
                    <span className="font-semibold text-xs text-ink-900 flex items-center gap-1.5">
                      <Bell className="w-3.5 h-3.5 text-sky-500" />
                      Alerts ({unreadCount} unread)
                    </span>
                    <button
                      onClick={() => {
                        setShowNotifDropdown(false);
                        navigate('/patient/notifications');
                      }}
                      className="text-[11px] text-sky-600 font-medium hover:underline"
                    >
                      View All
                    </button>
                  </div>

                  <div className="max-h-72 overflow-y-auto divide-y divide-sky-50">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-ink-600 text-xs">
                        No notifications yet.
                      </div>
                    ) : (
                      notifications.slice(0, 4).map((notif) => {
                        const isRead = Boolean(notif.readAt || notif.read_at);
                        return (
                          <div
                            key={notif.id}
                            onClick={() => {
                              setShowNotifDropdown(false);
                              navigate('/patient/notifications');
                            }}
                            className={`p-3 hover:bg-sky-50/50 cursor-pointer transition-calm text-xs ${
                              !isRead ? 'bg-sky-50/30' : ''
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <h5 className="font-semibold text-ink-900 text-xs">{notif.title}</h5>
                              {!isRead && (
                                <button
                                  onClick={(e) => handleMarkRead(notif.id, e)}
                                  className="text-[10px] text-sky-600 hover:underline flex-shrink-0"
                                >
                                  Mark
                                </button>
                              )}
                            </div>
                            <p className="text-[11px] text-ink-600 mt-0.5 line-clamp-2">{notif.message}</p>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Quick Action Button */}
            <button
              onClick={() => navigate('/patient/chatbot')}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-sky-500 hover:bg-sky-600 text-white font-medium text-xs shadow-soft hover-lift transition-calm"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Ask Health AI</span>
            </button>
          </div>
        </header>

        {/* Content Outlet */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default UserLayout;
