import React, { useState, useEffect } from 'react';
import {
  Bell,
  Sparkles,
  Calendar,
  HeartHandshake,
  Package,
  Trash2,
  CheckCheck,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient.js';
import { Notification } from '../../types/index.js';

export const PatientNotifications: React.FC = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [filterType, setFilterType] = useState<string>('ALL');

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const res = await axiosClient.get<{
        success: boolean;
        notifications: Notification[];
        unreadCount: number;
      }>('/patient/notifications');
      if (res.data?.success) {
        setNotifications(res.data.notifications || []);
      }
    } catch {
      try {
        const res = await axiosClient.get<{
          success: boolean;
          notifications: Notification[];
        }>('/user/notifications');
        if (res.data?.success) {
          setNotifications(res.data.notifications || []);
        }
      } catch {}
    } finally {
      setLoading(false);
    }
  };

  const handleMarkRead = async (id: string) => {
    try {
      await axiosClient.patch(`/patient/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, readAt: new Date().toISOString(), read_at: new Date().toISOString() } : n))
      );
    } catch {
      try {
        await axiosClient.patch(`/user/notifications/${id}/read`);
        setNotifications((prev) =>
          prev.map((n) => (n.id === id ? { ...n, read_at: new Date().toISOString() } : n))
        );
      } catch {}
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await axiosClient.patch('/patient/notifications/read-all');
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, readAt: new Date().toISOString(), read_at: new Date().toISOString() }))
      );
    } catch {
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, read_at: new Date().toISOString() }))
      );
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await axiosClient.delete(`/patient/notifications/${id}`);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    } catch {
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'health_tip':
        return <Sparkles className="w-4 h-4 text-sky-500" />;
      case 'meeting_reminder':
        return <Calendar className="w-4 h-4 text-river-600" />;
      case 'camp_alert':
        return <HeartHandshake className="w-4 h-4 text-sky-600" />;
      case 'order_status':
        return <Package className="w-4 h-4 text-river-700" />;
      default:
        return <Bell className="w-4 h-4 text-sky-500" />;
    }
  };

  const filteredNotifications = notifications.filter((n) => {
    if (filterType === 'ALL') return true;
    return n.type === filterType;
  });

  const unreadCount = notifications.filter((n) => !n.readAt && !n.read_at).length;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header Banner */}
      <div className="bg-white/80 backdrop-blur-md p-6 sm:p-8 rounded-3xl border border-sky-100 shadow-soft flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-100 text-river-700 text-xs font-medium">
            <Bell className="w-3.5 h-3.5 text-sky-500" />
            <span>Health Guidance & Alerts</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-heading font-bold text-ink-900">
            Health Alerts & Feed
          </h1>
          <p className="text-xs text-ink-600 max-w-xl">
            Daily health guidance, upcoming consultation reminders, camp notifications, and medicine orders.
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllRead}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-mist-100 hover:bg-mist-200 text-ink-700 rounded-btn text-xs font-medium transition-calm"
          >
            <CheckCheck className="w-3.5 h-3.5 text-sky-500" />
            <span>Mark all read ({unreadCount})</span>
          </button>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        {[
          { key: 'ALL', label: 'All Alerts' },
          { key: 'health_tip', label: 'Daily Tips' },
          { key: 'meeting_reminder', label: 'Appointments' },
          { key: 'camp_alert', label: 'Donation Camps' },
          { key: 'order_status', label: 'Medicine Orders' },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilterType(tab.key)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-calm ${
              filterType === tab.key
                ? 'bg-sky-500 text-white shadow-soft font-semibold'
                : 'bg-white text-ink-600 border border-sky-100 hover:bg-sky-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="calm-card p-4 animate-pulse space-y-2">
              <div className="h-3.5 bg-sky-100 rounded w-1/4"></div>
              <div className="h-3 bg-sky-50 rounded w-3/4"></div>
            </div>
          ))}
        </div>
      ) : filteredNotifications.length === 0 ? (
        <div className="calm-card p-12 text-center text-xs text-ink-500 space-y-2">
          <Bell className="w-10 h-10 text-sky-200 mx-auto" />
          <h3 className="font-semibold text-ink-800 text-sm">No Notifications</h3>
          <p>You're all caught up with your health alerts.</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredNotifications.map((notif) => {
            const isRead = Boolean(notif.readAt || notif.read_at);
            const timeString = notif.createdAt || notif.created_at;

            return (
              <div
                key={notif.id}
                className={`calm-card p-4 transition-calm flex items-start justify-between gap-3 text-xs ${
                  !isRead ? 'bg-sky-50/40 border-sky-200/80' : ''
                }`}
              >
                <div className="flex items-start gap-3 flex-1">
                  <div className="w-9 h-9 rounded-xl bg-sky-50 text-river-600 flex items-center justify-center flex-shrink-0 mt-0.5">
                    {getNotificationIcon(notif.type)}
                  </div>
                  <div className="space-y-0.5 flex-1">
                    <div className="flex items-center gap-2">
                      <h4 className="font-heading font-semibold text-ink-900 text-xs sm:text-sm">
                        {notif.title}
                      </h4>
                      {!isRead && (
                        <span className="w-2 h-2 rounded-full bg-sky-500"></span>
                      )}
                    </div>
                    <p className="text-[11px] text-ink-600 leading-relaxed">{notif.message}</p>
                    <span className="text-[10px] text-ink-400 block pt-0.5">
                      {timeString ? new Date(timeString).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Just now'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 flex-shrink-0">
                  {!isRead && (
                    <button
                      onClick={() => handleMarkRead(notif.id)}
                      className="px-2.5 py-1 rounded-btn bg-white hover:bg-sky-50 border border-sky-100 text-[11px] font-medium text-sky-600"
                    >
                      Read
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(notif.id)}
                    className="p-1 text-ink-400 hover:text-danger rounded-btn"
                    title="Dismiss"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default PatientNotifications;
