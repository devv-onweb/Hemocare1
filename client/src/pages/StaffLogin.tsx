import React, { useState } from 'react';
import { Link, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.js';
import {
  Lock,
  Mail,
  AlertCircle,
  ArrowRight,
  Loader2,
  ShieldCheck,
  Building2,
  CheckCircle2,
  ArrowLeft,
  Heart,
  Droplet,
} from 'lucide-react';

type StaffLoginTab = 'DOCTOR' | 'HOSPITAL' | 'ADMIN' | 'SUPERUSER';

const TAB_DEMO_CREDENTIALS: Record<
  StaffLoginTab,
  {
    title: string;
    badge: string;
    description: string;
    email: string;
    pass: string;
    roleLabel: string;
    features: string[];
  }
> = {
  DOCTOR: {
    title: 'Specialist Doctor Portal',
    badge: 'Doctor Workspace',
    description: 'Manage patient consultations, review clinical records, and respond to patient chats.',
    email: 'dr.sharma@hemocare.org',
    pass: 'doctor123',
    roleLabel: 'Doctor',
    features: ['Patient Queue', 'Appointment Control', 'Live Patient Chat', 'Availability Status'],
  },
  HOSPITAL: {
    title: 'Hospital & Clinical Desk',
    badge: 'Hospital Staff',
    description: 'Manage clinical blood requisitions, trauma bays, and patient doctor liaisons.',
    email: 'hospital@aiims.edu',
    pass: 'HospitalPassword123!',
    roleLabel: 'Hospital Coordinator',
    features: ['Clinical Requisitions', 'Emergency Allocation', 'Stock Telemetry', 'Doctor Liaison'],
  },
  ADMIN: {
    title: 'System Administration',
    badge: 'System Admin',
    description: 'Oversight over clinical catalog, patient records, camps, and system notifications.',
    email: 'admin@bloodbank.org',
    pass: 'AdminPassword123!',
    roleLabel: 'Administrator',
    features: ['Inventory Catalog', 'Specialist Directory', 'Camps Management', 'Telemetry Feed'],
  },
  SUPERUSER: {
    title: 'Super User System Console',
    badge: 'Root Super User',
    description: 'Full backend oversight: view all logged-in users and hospitals, registered hospital directory, user registry, and system tables.',
    email: 'superuser@hemocare.org',
    pass: 'SuperUserPassword123!',
    roleLabel: 'Super User',
    features: ['Logged-In Monitor', 'Hospitals Directory', 'Registered Users', 'Backend & ML State'],
  },
};

import toast from 'react-hot-toast';
import Logo from '../components/Logo.js';

export const StaffLogin: React.FC = () => {
  const { login, user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [activeTab, setActiveTab] = useState<StaffLoginTab>('HOSPITAL');
  const [email, setEmail] = useState('hospital@aiims.edu');
  const [password, setPassword] = useState('HospitalPassword123!');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (isAuthenticated && user) {
    const dest = user.is_superuser
      ? '/superuser/dashboard'
      : user.role === 'DOCTOR'
      ? '/doctor/dashboard'
      : user.role === 'HOSPITAL' || user.role === 'ADMIN'
      ? '/hospital/dashboard'
      : '/patient/dashboard';
    return <Navigate to={dest} replace />;
  }

  const handleTabChange = (tab: StaffLoginTab) => {
    setActiveTab(tab);
    setEmail(TAB_DEMO_CREDENTIALS[tab].email);
    setPassword(TAB_DEMO_CREDENTIALS[tab].pass);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const loggedInUser = await login(email, password);
      toast.success('Welcome back!', { id: 'staff-login-success' });
      const from = (location.state as any)?.from?.pathname;
      const defaultPath = loggedInUser?.is_superuser
        ? '/superuser/dashboard'
        : loggedInUser?.role === 'DOCTOR'
        ? '/doctor/dashboard'
        : loggedInUser?.role === 'HOSPITAL' || loggedInUser?.role === 'ADMIN'
        ? '/hospital/dashboard'
        : '/patient/dashboard';
      navigate(from || defaultPath, { replace: true });
    } catch (err: any) {
      const msg = err.message || 'Authentication failed. Please verify your credentials.';
      setError(msg);
      toast.error(msg, { id: 'staff-login-error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const currentTabInfo = TAB_DEMO_CREDENTIALS[activeTab];

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4 sm:p-6 lg:p-8 bg-gradient-to-b from-sky-50 via-mist-50 to-white">
      <div className="w-full max-w-5xl bg-white rounded-3xl shadow-soft-lg border border-sky-100/80 overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[580px]">
        {/* LEFT COLUMN: Calm Presentation Banner */}
        <div className="lg:col-span-6 bg-gradient-to-br from-sky-500 via-river-600 to-river-800 p-8 sm:p-12 text-white flex flex-col justify-between relative overflow-hidden">
          <div className="relative z-10 space-y-4">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 backdrop-blur-md text-xs font-medium text-white hover:bg-white/25 transition-calm"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Patient Portal</span>
            </Link>

            <div className="space-y-2 pt-2">
              <Logo
                size={48}
                titleClassName="!text-white text-xl sm:text-2xl font-heading font-extrabold"
                subtitleClassName="!text-sky-100 text-xs font-semibold"
              />
              <p className="text-sky-100 text-xs font-normal pt-1">
                Dedicated administration and hospital coordinator bay.
              </p>
            </div>
          </div>

          <div className="relative z-10 my-6 p-5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold text-sky-100">
              <span>{currentTabInfo.badge}</span>
              <span className="px-2 py-0.5 rounded-full bg-white/20 text-white text-[10px]">Verified Access</span>
            </div>
            <p className="text-xs text-sky-50 leading-relaxed">{currentTabInfo.description}</p>
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/10">
              {currentTabInfo.features.map((feat, idx) => (
                <div key={idx} className="flex items-center gap-1.5 text-[11px] text-sky-100">
                  <CheckCircle2 className="w-3 h-3 text-mint-300 shrink-0" />
                  <span>{feat}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="relative z-10 text-xs text-sky-200">
            <span>Hemocare Management System</span>
          </div>
        </div>

        {/* RIGHT COLUMN: Form */}
        <div className="lg:col-span-6 p-8 sm:p-12 flex flex-col justify-center">
          <div className="max-w-sm mx-auto w-full space-y-5">
            <div>
              <h2 className="text-xl font-heading font-semibold text-ink-900">
                Staff Sign In
              </h2>
              <p className="text-xs text-ink-600 mt-1">
                Select your role category to log in.
              </p>
            </div>

            {/* Tab Selector */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 rounded-2xl bg-mist-100 border border-sky-100">
              {(
                [
                  { id: 'DOCTOR', label: 'Doctor' },
                  { id: 'HOSPITAL', label: 'Hospital' },
                  { id: 'ADMIN', label: 'Admin' },
                  { id: 'SUPERUSER', label: 'Super User' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleTabChange(tab.id)}
                  className={`py-1.5 rounded-full text-xs font-medium transition-calm cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-white text-river-700 shadow-xs font-semibold'
                      : 'text-ink-600 hover:text-ink-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Auto Fill */}
            <div className="p-3 rounded-xl bg-sky-50/70 border border-sky-100 flex items-center justify-between text-xs">
              <div className="truncate max-w-[190px]">
                <span className="text-[10px] text-ink-500 font-medium block">Active Demo:</span>
                <span className="font-mono text-river-700 text-[11px] truncate">{currentTabInfo.email}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEmail(currentTabInfo.email);
                  setPassword(currentTabInfo.pass);
                }}
                className="px-2.5 py-1 rounded-btn bg-white hover:bg-sky-100 text-sky-600 border border-sky-200 text-xs font-medium transition-calm cursor-pointer"
              >
                Auto Fill
              </button>
            </div>

            {error && (
              <div className="p-3 rounded-card bg-rose-50 border border-rose-100 text-danger text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label htmlFor="staff-identifier" className="block text-xs font-medium text-ink-700 mb-1">Email or Username</label>
                <input
                  id="staff-identifier"
                  name="username"
                  type="text"
                  required
                  autoComplete="username"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="staff-password" className="block text-xs font-medium text-ink-700">Password</label>
                  <Link
                    to="/forgot-password"
                    className="text-[11px] font-medium text-sky-600 hover:text-river-700 hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <input
                  id="staff-password"
                  name="password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 rounded-btn bg-sky-500 hover:bg-sky-600 text-white font-semibold text-xs shadow-soft hover-lift transition-calm flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <span>Sign In as {currentTabInfo.roleLabel}</span>}
              </button>
            </form>

            <div className="pt-2 text-center text-xs text-ink-600">
              New partner hospital?{' '}
              <Link
                to="/register?role=HOSPITAL"
                className="font-semibold text-sky-600 hover:text-river-700 hover:underline"
              >
                Create Hospital Account
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StaffLogin;
