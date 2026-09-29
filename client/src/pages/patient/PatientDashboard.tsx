import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  Droplet,
  Calendar,
  Bell,
  Sparkles,
  FileText,
  Pill,
  Stethoscope,
  HeartHandshake,
  Package,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Lightbulb,
  ChevronRight,
  Clock,
  User,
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
      // offline fallback gracefully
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

  const firstName = user?.name ? user.name.trim().split(' ')[0] : 'there';
  const profile = user?.profile;
  const bmiInfo = calculateBMI(profile?.weight_kg || null, profile?.height_cm || null);

  const upcomingMeeting = meetings
    .filter((m) => new Date(m.scheduledAt) >= new Date() && m.status !== 'CANCELLED')
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())[0];

  const quickActions = [
    {
      title: 'Upload Report',
      description: 'AI diagnostic insights',
      icon: FileText,
      path: '/patient/reports',
      iconBg: 'bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white',
      borderHover: 'hover:border-blue-400 hover:shadow-blue-500/15',
    },
    {
      title: 'Order Medicine',
      description: 'Prescription delivery',
      icon: Pill,
      path: '/patient/medicines',
      iconBg: 'bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white',
      borderHover: 'hover:border-emerald-400 hover:shadow-emerald-500/15',
    },
    {
      title: 'Chat with AI',
      description: 'Instant health assistant',
      icon: Sparkles,
      path: '/patient/chatbot',
      iconBg: 'bg-purple-50 text-purple-600 group-hover:bg-purple-600 group-hover:text-white',
      borderHover: 'hover:border-purple-400 hover:shadow-purple-500/15',
    },
    {
      title: 'Book Doctor',
      description: 'Consult specialists',
      icon: Stethoscope,
      path: '/patient/doctors',
      iconBg: 'bg-pink-50 text-pink-600 group-hover:bg-pink-600 group-hover:text-white',
      borderHover: 'hover:border-pink-400 hover:shadow-pink-500/15',
    },
    {
      title: 'View Camps',
      description: 'Blood donation drives',
      icon: HeartHandshake,
      path: '/patient/camps',
      iconBg: 'bg-rose-50 text-rose-600 group-hover:bg-rose-600 group-hover:text-white',
      borderHover: 'hover:border-rose-400 hover:shadow-rose-500/15',
    },
    {
      title: 'My Orders',
      description: 'Track dispatch & status',
      icon: Package,
      path: '/patient/orders',
      iconBg: 'bg-amber-50 text-amber-600 group-hover:bg-amber-600 group-hover:text-white',
      borderHover: 'hover:border-amber-400 hover:shadow-amber-500/15',
    },
  ];

  const healthTips = [
    "Stay hydrated! Drinking 2.5 to 3 liters of water daily supports blood volume and optimal cellular oxygenation.",
    "A 20-minute daily brisk walk improves cardiovascular endurance and regulates resting blood pressure.",
    "Incorporate iron-rich leafy greens and vitamin C into your meals to naturally boost hemoglobin synthesis.",
    "Prioritize 7-8 hours of restful sleep every night to accelerate physiological recovery and immune resilience.",
  ];
  const dailyTip = healthTips[new Date().getDate() % healthTips.length];

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10 transition-all duration-300">
      {/* 1. HERO SECTION (Vibrant Sky → Teal → Mint Gradient) */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0EA5E9] via-[#06B6D4] to-[#10B981] p-6 sm:p-8 text-white shadow-xl shadow-cyan-500/20">
        {/* Background ambient lighting */}
        <div className="absolute -right-10 -top-10 w-64 h-64 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <div className="absolute right-1/3 -bottom-10 w-48 h-48 rounded-full bg-mint-400/20 blur-xl pointer-events-none" />

        <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 pb-6">
          <div className="space-y-1.5 max-w-xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-xs font-semibold text-white/95 mb-1 shadow-sm border border-white/20">
              <Sparkles className="w-3.5 h-3.5 text-amber-200 animate-pulse" />
              <span>Hemocare Health Portal</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white drop-shadow-sm">
              {getGreeting()}, {firstName} 👋
            </h1>
            <p className="text-sm sm:text-base text-cyan-50 font-medium">
              Here's your health snapshot for today
            </p>
          </div>

          {/* Right side: Avatar circle + Notification bell with badge */}
          <div className="flex items-center gap-3.5 bg-white/15 backdrop-blur-md p-2.5 sm:p-3 rounded-2xl border border-white/25 shadow-inner">
            <button
              onClick={() => navigate('/patient/notifications')}
              className="relative p-2.5 rounded-xl bg-white/20 hover:bg-white/30 text-white transition-all duration-300 hover:scale-105 cursor-pointer"
              title="Notifications"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center ring-2 ring-white animate-pulse">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              onClick={() => navigate('/patient/profile')}
              className="flex items-center gap-2.5 pl-1 pr-2.5 py-1 rounded-xl hover:bg-white/10 transition-colors text-left cursor-pointer"
              title="View Profile"
            >
              <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-white/90 to-white/60 text-cyan-700 font-bold flex items-center justify-center text-sm shadow-md ring-2 ring-white/40">
                {user?.name ? user.name.charAt(0).toUpperCase() : <User className="w-5 h-5 text-cyan-700" />}
              </div>
              <div className="hidden sm:block">
                <div className="text-xs font-bold text-white truncate max-w-[100px]">{user?.name || 'Patient'}</div>
                <div className="text-[10px] text-cyan-100 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-300"></span> Active
                </div>
              </div>
            </button>
          </div>
        </div>

        {/* Subtle Wave SVG at bottom of hero */}
        <div className="absolute left-0 right-0 bottom-0 pointer-events-none opacity-25">
          <svg viewBox="0 0 1200 120" preserveAspectRatio="none" className="w-full h-8 text-white fill-current">
            <path d="M0,0 C150,90 350,-40 500,45 C650,130 900,10 1200,40 L1200,120 L0,120 Z"></path>
          </svg>
        </div>
      </div>

      {/* 2. STAT CARDS ROW (4 cards, vibrant gradients, glassmorphism icons) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* BMI Card: Purple → Pink */}
        <div className="relative overflow-hidden rounded-2xl p-6 bg-gradient-to-br from-purple-600 via-fuchsia-600 to-pink-500 text-white shadow-lg shadow-purple-500/20 hover:scale-105 transition-all duration-300 group cursor-default">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide uppercase text-purple-100">Body Mass Index</span>
            <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white ring-1 ring-white/30 group-hover:rotate-6 transition-transform">
              <Activity className="w-5 h-5 group-hover:scale-110 transition-transform" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-extrabold tracking-tight">
              {bmiInfo.bmi ? `${bmiInfo.bmi}` : '—'}
              <span className="text-xs font-medium text-purple-200 ml-1.5">kg/m²</span>
            </div>
            <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-sm text-xs font-semibold text-white">
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
              {bmiInfo.label}
            </div>
          </div>
        </div>

        {/* Blood Group Card: Red → Orange */}
        <div className="relative overflow-hidden rounded-2xl p-6 bg-gradient-to-br from-rose-600 via-red-500 to-orange-500 text-white shadow-lg shadow-rose-500/20 hover:scale-105 transition-all duration-300 group cursor-default">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide uppercase text-rose-100">Blood Group</span>
            <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white ring-1 ring-white/30 group-hover:rotate-6 transition-transform">
              <Droplet className="w-5 h-5 fill-white/80 text-white group-hover:scale-110 transition-transform" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-extrabold tracking-tight">
              {formatBloodGroup(user?.blood_group || user?.profile?.blood_group)}
            </div>
            <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-sm text-xs font-semibold text-white">
              Verified clinical type
            </div>
          </div>
        </div>

        {/* Next Meeting Card: Blue → Cyan */}
        <div 
          onClick={() => navigate('/patient/meetings')}
          className="relative overflow-hidden rounded-2xl p-6 bg-gradient-to-br from-blue-600 via-indigo-500 to-cyan-500 text-white shadow-lg shadow-blue-500/20 hover:scale-105 transition-all duration-300 group cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide uppercase text-blue-100">Next Meeting</span>
            <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white ring-1 ring-white/30 group-hover:rotate-6 transition-transform">
              <Calendar className="w-5 h-5 group-hover:scale-110 transition-transform" />
            </div>
          </div>
          <div className="mt-4">
            {upcomingMeeting ? (
              <div>
                <div className="text-xl font-bold truncate leading-snug">
                  Dr. {upcomingMeeting.doctor?.name || 'Physician'}
                </div>
                <div className="mt-1.5 text-xs text-blue-100 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  {new Date(upcomingMeeting.scheduledAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}{' '}
                  • {new Date(upcomingMeeting.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            ) : (
              <div>
                <div className="text-2xl font-bold">No upcoming</div>
                <div className="mt-2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-sm text-xs font-semibold text-white">
                  Schedule consultation →
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Notifications Card: Amber → Yellow */}
        <div 
          onClick={() => navigate('/patient/notifications')}
          className="relative overflow-hidden rounded-2xl p-6 bg-gradient-to-br from-amber-500 via-orange-400 to-yellow-400 text-white shadow-lg shadow-amber-500/20 hover:scale-105 transition-all duration-300 group cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide uppercase text-amber-100">Notifications</span>
            <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white ring-1 ring-white/30 group-hover:rotate-6 transition-transform">
              <Bell className="w-5 h-5 group-hover:scale-110 transition-transform" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-extrabold tracking-tight">
              {unreadCount}
              <span className="text-xs font-medium text-amber-100 ml-1.5">unread</span>
            </div>
            <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-sm text-xs font-semibold text-white">
              Daily wellness alerts
            </div>
          </div>
        </div>
      </div>

      {/* 3. QUICK ACTIONS GRID (6 tiles, colorful hover outlines & glows) */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold tracking-tight text-ink-900 flex items-center gap-2">
            <span>Quick Actions</span>
          </h2>
          <span className="text-xs text-ink-500 font-medium">Direct health portal shortcuts</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.title}
                onClick={() => navigate(action.path)}
                className={`group relative p-5 bg-white rounded-2xl border border-sky-100 shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl ${action.borderHover} flex flex-col justify-between text-left cursor-pointer`}
              >
                <div className={`w-11 h-11 rounded-2xl ${action.iconBg} flex items-center justify-center mb-4 transition-all duration-300 shadow-sm`}>
                  <Icon className="w-5 h-5 transition-transform group-hover:scale-110" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-ink-900 group-hover:text-river-700 transition-colors">
                    {action.title}
                  </h3>
                  <p className="text-xs text-ink-500 mt-1 line-clamp-1">
                    {action.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. RECENT ACTIVITY SECTION (2 columns: Recent Reports & Active Orders) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Recent Reports (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-2xl p-6 border border-sky-100/80 shadow-md shadow-sky-500/5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <FileText className="w-4 h-4" />
              </div>
              <h2 className="text-base font-bold text-ink-900 tracking-tight">Recent Reports</h2>
            </div>
            <button
              onClick={() => navigate('/patient/reports')}
              className="text-xs font-semibold text-sky-600 hover:text-river-700 flex items-center gap-1 hover:underline cursor-pointer"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {reports.length === 0 ? (
            <div className="py-10 text-center text-xs text-ink-500 space-y-2.5">
              <FileText className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="font-medium">No diagnostic reports uploaded yet.</p>
              <button
                onClick={() => navigate('/patient/reports')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-50 text-sky-700 hover:bg-sky-100 font-semibold transition-colors cursor-pointer text-xs"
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
                  className="p-4 rounded-xl bg-slate-50/70 hover:bg-sky-50/70 border border-slate-100 hover:border-sky-200 cursor-pointer transition-all duration-300 flex items-start justify-between gap-3 text-xs group"
                >
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-ink-900 truncate group-hover:text-sky-700 transition-colors">
                        {rep.file_name}
                      </span>
                      {rep.is_flagged ? (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                          Biomarker Flag
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                          Normal
                        </span>
                      )}
                    </div>
                    {rep.summary && (
                      <p className="text-[11px] text-ink-600 line-clamp-1 leading-relaxed">
                        {rep.summary}
                      </p>
                    )}
                  </div>
                  <span className="text-[11px] text-ink-400 font-medium flex-shrink-0">
                    {new Date(rep.created_at).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Active Orders (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-6 border border-sky-100/80 shadow-md shadow-sky-500/5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Package className="w-4 h-4" />
              </div>
              <h2 className="text-base font-bold text-ink-900 tracking-tight">Active Orders</h2>
            </div>
            <button
              onClick={() => navigate('/patient/orders')}
              className="text-xs font-semibold text-sky-600 hover:text-river-700 flex items-center gap-1 hover:underline cursor-pointer"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {orders.length === 0 ? (
            <div className="py-10 text-center text-xs text-ink-500 space-y-2.5">
              <Package className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="font-medium">No active medicine orders.</p>
              <button
                onClick={() => navigate('/patient/medicines')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-semibold transition-colors cursor-pointer text-xs"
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
                  className="p-4 rounded-xl bg-slate-50/70 hover:bg-emerald-50/60 border border-slate-100 hover:border-emerald-200 cursor-pointer transition-all duration-300 space-y-2.5 text-xs group"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-ink-900 group-hover:text-emerald-700 transition-colors">
                      Order #{order.id.slice(0, 8).toUpperCase()}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      order.status === 'DELIVERED' 
                        ? 'bg-emerald-100 text-emerald-800' 
                        : order.status === 'SHIPPED'
                        ? 'bg-blue-100 text-blue-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}>
                      {order.status}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-ink-600">
                    <span className="font-semibold text-ink-900">Total: ₹{order.totalAmount}</span>
                    <span className="text-ink-400">
                      {new Date(order.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 5. BOTTOM BANNER (Soft Gradient Strip with Health Tip) */}
      <div className="rounded-2xl bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-sky-500/10 border border-teal-200/50 p-4 sm:p-5 flex items-center gap-4 text-xs sm:text-sm text-ink-800 shadow-sm backdrop-blur-sm">
        <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-teal-500 to-emerald-400 text-white flex items-center justify-center flex-shrink-0 shadow-md">
          <Lightbulb className="w-5 h-5 text-amber-200 animate-pulse" />
        </div>
        <div className="flex-1">
          <span className="font-bold text-river-800 mr-2">Daily Health Tip:</span>
          <span className="text-ink-700">{dailyTip}</span>
        </div>
      </div>

      {/* Footer System Attribution */}
      <div className="pt-2 text-center text-xs text-ink-400">
        <span>Hemocare Management System • Verified Diagnostic & Healthcare Platform</span>
      </div>
    </div>
  );
};

export default PatientDashboard;
