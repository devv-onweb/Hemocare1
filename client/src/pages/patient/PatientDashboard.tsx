import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sun,
  CloudSun,
  Activity,
  Heart,
  Calendar,
  Bell,
  Sparkles,
  FileText,
  Pill,
  Stethoscope,
  HeartHandshake,
  Package,
  ArrowRight,
  TrendingUp,
  Clock,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.js';
import axiosClient from '../../api/axiosClient.js';
import { calculateBMI, formatBloodGroup, Report, MedicineOrder, Meeting } from '../../types/index.js';

export const PatientDashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [reports, setReports] = useState<Report[]>([]);
  const [orders, setOrders] = useState<MedicineOrder[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [reportsRes, ordersRes, meetingsRes, notifsRes] = await Promise.allSettled([
        axiosClient.get<{ success: boolean; reports: Report[] }>('/user/reports'),
        axiosClient.get<{ success: boolean; orders: MedicineOrder[] }>('/patient/orders'),
        axiosClient.get<{ success: boolean; meetings: Meeting[] }>('/patient/meetings'),
        axiosClient.get<{ success: boolean; unreadCount: number }>('/patient/notifications'),
      ]);

      if (reportsRes.status === 'fulfilled' && reportsRes.value.data?.success) {
        setReports(reportsRes.value.data.reports || []);
      }
      if (ordersRes.status === 'fulfilled' && ordersRes.value.data?.success) {
        setOrders(ordersRes.value.data.orders || []);
      }
      if (meetingsRes.status === 'fulfilled' && meetingsRes.value.data?.success) {
        setMeetings(meetingsRes.value.data.meetings || []);
      }
      if (notifsRes.status === 'fulfilled' && notifsRes.value.data?.success) {
        setUnreadCount(notifsRes.value.data.unreadCount || 0);
      }
    } catch {
      // offline fallback
    } finally {
      setLoading(false);
    }
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const profile = user?.profile;
  const bmiInfo = calculateBMI(profile?.weight_kg || null, profile?.height_cm || null);

  const upcomingMeeting = meetings
    .filter((m) => new Date(m.scheduledAt) >= new Date() && m.status !== 'CANCELLED')
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())[0];

  const quickActions = [
    {
      title: 'Upload Report',
      description: 'AI diagnostic interpretation',
      icon: FileText,
      path: '/patient/reports',
      iconBg: 'bg-sky-100 text-river-600',
    },
    {
      title: 'Order Medicine',
      description: 'Doorstep clinical delivery',
      icon: Pill,
      path: '/patient/medicines',
      iconBg: 'bg-mint-100 text-river-700',
    },
    {
      title: 'Chat with AI',
      description: '24/7 symptom assistant',
      icon: Sparkles,
      path: '/patient/chatbot',
      iconBg: 'bg-sky-100 text-sky-600',
    },
    {
      title: 'Book Doctor',
      description: 'Consult specialist physicians',
      icon: Stethoscope,
      path: '/patient/doctors',
      iconBg: 'bg-mist-100 text-river-700',
    },
    {
      title: 'View Camps',
      description: 'Blood donation drives in Pune',
      icon: HeartHandshake,
      path: '/patient/camps',
      iconBg: 'bg-sky-50 text-river-600',
    },
    {
      title: 'My Orders',
      description: 'Live dispatch telemetry',
      icon: Package,
      path: '/patient/orders',
      iconBg: 'bg-mist-100 text-sky-700',
    },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* 1. Welcome Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white/70 backdrop-blur-md p-6 rounded-3xl border border-sky-100 shadow-soft">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-sky-400 to-river-600 flex items-center justify-center text-white shadow-soft">
            <CloudSun className="w-6 h-6 text-sky-100" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-heading font-bold text-ink-900">
              {getGreeting()}, {user?.name || 'Patient'}
            </h1>
            <p className="text-xs text-ink-600 mt-0.5">
              Here's your health today.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-mint-100 text-river-800 font-medium">
            <ShieldCheck className="w-3.5 h-3.5 text-river-600" />
            Digital Health Record Active
          </span>
        </div>
      </div>

      {/* 2. Row of 4 Stat Cards (Glassy White, Soft Shadow) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* BMI Card */}
        <div className="calm-card p-5 hover-lift">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-600">Body Mass Index</span>
            <div className="w-8 h-8 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-heading font-bold text-ink-900">
              {bmiInfo.bmi ? `${bmiInfo.bmi}` : '—'}
              <span className="text-xs font-normal text-ink-500 ml-1">kg/m²</span>
            </div>
            <div className="mt-1 flex items-center gap-1.5">
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-sky-50 text-river-700">
                {bmiInfo.label}
              </span>
            </div>
          </div>
        </div>

        {/* Blood Group Card */}
        <div className="calm-card p-5 hover-lift">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-600">Blood Group</span>
            <div className="w-8 h-8 rounded-xl bg-sky-50 text-river-600 flex items-center justify-center">
              <Heart className="w-4 h-4 fill-sky-400 text-sky-500" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-heading font-bold text-river-700">
              {formatBloodGroup(user?.blood_group || user?.profile?.blood_group)}
            </div>
            <span className="text-[11px] text-ink-500 mt-1 block">
              Verified clinical type
            </span>
          </div>
        </div>

        {/* Next Meeting Card */}
        <div className="calm-card p-5 hover-lift">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-600">Next Meeting</span>
            <div className="w-8 h-8 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            {upcomingMeeting ? (
              <div>
                <div className="text-sm font-heading font-semibold text-ink-900 truncate">
                  Dr. {upcomingMeeting.doctor?.name || 'Physician'}
                </div>
                <div className="text-[11px] text-ink-600 mt-0.5">
                  {new Date(upcomingMeeting.scheduledAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}{' '}
                  • {new Date(upcomingMeeting.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            ) : (
              <div>
                <div className="text-sm font-semibold text-ink-500">None Scheduled</div>
                <span className="text-[11px] text-ink-400 mt-0.5 block">No upcoming consults</span>
              </div>
            )}
          </div>
        </div>

        {/* Unread Notifications Card */}
        <div className="calm-card p-5 hover-lift">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-600">Health Alerts</span>
            <div className="w-8 h-8 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
              <Bell className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-heading font-bold text-ink-900">
              {unreadCount}
              <span className="text-xs font-normal text-ink-500 ml-1">unread</span>
            </div>
            <span className="text-[11px] text-ink-500 mt-1 block">
              Daily wellness guidance
            </span>
          </div>
        </div>
      </div>

      {/* 3. Quick-Action Grid (6 tiles, rounded, sky-tinted hover) */}
      <div className="space-y-3">
        <h2 className="text-sm font-heading font-semibold text-ink-900">Quick Actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.title}
                onClick={() => navigate(action.path)}
                className="calm-card p-4 text-left flex flex-col justify-between hover-lift transition-calm cursor-pointer group hover:border-sky-300"
              >
                <div className={`w-9 h-9 rounded-xl ${action.iconBg} flex items-center justify-center mb-3 group-hover:scale-105 transition-transform`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-heading font-semibold text-xs text-ink-900 group-hover:text-river-700">
                    {action.title}
                  </h3>
                  <p className="text-[10px] text-ink-500 mt-0.5 line-clamp-1">
                    {action.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Recent Activity Feed (Last 3 Reports + Last 2 Orders) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Diagnostic Reports */}
        <div className="lg:col-span-7 calm-card p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-sky-50 pb-3">
            <h2 className="text-sm font-heading font-semibold text-ink-900 flex items-center gap-2">
              <FileText className="w-4 h-4 text-sky-500" />
              Recent Diagnostic Reports
            </h2>
            <button
              onClick={() => navigate('/patient/reports')}
              className="text-xs text-sky-600 hover:text-river-700 font-medium hover:underline flex items-center gap-1"
            >
              <span>View all</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          {reports.length === 0 ? (
            <div className="py-8 text-center text-xs text-ink-500 space-y-2">
              <FileText className="w-8 h-8 text-sky-200 mx-auto" />
              <p>No lab reports uploaded yet.</p>
              <button
                onClick={() => navigate('/patient/reports')}
                className="text-xs text-sky-600 font-medium hover:underline"
              >
                Upload your first report →
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {reports.slice(0, 3).map((rep) => (
                <div
                  key={rep.id}
                  onClick={() => navigate('/patient/reports')}
                  className="p-3.5 rounded-xl bg-mist-50/70 hover:bg-sky-50/60 border border-sky-100/50 cursor-pointer transition-calm flex items-start justify-between gap-3 text-xs"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-ink-900 truncate">{rep.file_name}</span>
                      {rep.is_flagged ? (
                        <span className="px-2 py-0.2 rounded-full text-[10px] font-medium bg-amber-50 text-warning border border-amber-200">
                          Biomarker Flag
                        </span>
                      ) : (
                        <span className="px-2 py-0.2 rounded-full text-[10px] font-medium bg-mint-100 text-river-700">
                          Normal
                        </span>
                      )}
                    </div>
                    {rep.summary && (
                      <p className="text-[11px] text-ink-600 line-clamp-1">{rep.summary}</p>
                    )}
                  </div>
                  <span className="text-[10px] text-ink-400 flex-shrink-0">
                    {new Date(rep.created_at).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Medicine Orders */}
        <div className="lg:col-span-5 calm-card p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-sky-50 pb-3">
            <h2 className="text-sm font-heading font-semibold text-ink-900 flex items-center gap-2">
              <Package className="w-4 h-4 text-sky-500" />
              Medicine Deliveries
            </h2>
            <button
              onClick={() => navigate('/patient/orders')}
              className="text-xs text-sky-600 hover:text-river-700 font-medium hover:underline flex items-center gap-1"
            >
              <span>View all</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          {orders.length === 0 ? (
            <div className="py-8 text-center text-xs text-ink-500 space-y-2">
              <Package className="w-8 h-8 text-sky-200 mx-auto" />
              <p>No active medicine orders.</p>
              <button
                onClick={() => navigate('/patient/medicines')}
                className="text-xs text-sky-600 font-medium hover:underline"
              >
                Browse pharmacy catalog →
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {orders.slice(0, 2).map((order) => (
                <div
                  key={order.id}
                  onClick={() => navigate('/patient/orders')}
                  className="p-3.5 rounded-xl bg-mist-50/70 hover:bg-sky-50/60 border border-sky-100/50 cursor-pointer transition-calm space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-ink-900">
                      Order #{order.id.slice(0, 6).toUpperCase()}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-sky-100 text-river-700">
                      {order.status}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-ink-600">
                    <span>Amount: ₹{order.totalAmount}</span>
                    <span>{new Date(order.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 5. Subtle Wave Graphic at Bottom */}
      <div className="pt-2 text-center text-xs text-ink-400">
        <span>Hemocare Management System • Calm & Verified Patient Care</span>
      </div>
    </div>
  );
};

export default PatientDashboard;
