import React, { useState } from 'react';
import { Link, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.js';
import {
  Droplet,
  Lock,
  Mail,
  AlertCircle,
  ArrowRight,
  Loader2,
  Building2,
  Sparkles,
  FileText,
  Stethoscope,
  Pill,
  ShieldCheck,
  Cloud,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Logo from '../components/Logo.js';

export const PatientLogin: React.FC = () => {
  const { login, user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('user@hemocare.org');
  const [password, setPassword] = useState('UserPassword123!');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // If already authenticated, redirect to role dashboard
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const loggedInUser = await login(email, password);
      toast.success('Welcome back!', { id: 'login-success' });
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
      const msg = err.message || 'Authentication failed. Please check your email and password.';
      setError(msg);
      toast.error(msg, { id: 'login-error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4 sm:p-6 lg:p-8 bg-gradient-to-b from-sky-50 via-mist-50 to-white">
      <div className="w-full max-w-5xl bg-white rounded-3xl shadow-soft-lg border border-sky-100/80 overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[580px]">
        {/* LEFT COLUMN: Soft Sky-to-River Gradient Presentation Banner */}
        <div className="lg:col-span-6 bg-gradient-to-br from-sky-400 via-sky-500 to-river-700 p-8 sm:p-12 text-white flex flex-col justify-between relative overflow-hidden">
          {/* Subtle floating wave and cloud accents */}
          <div className="absolute -top-12 -right-12 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none animate-subtle-float" />
          <div className="absolute -bottom-16 -left-16 w-72 h-72 bg-river-800/20 rounded-full blur-3xl pointer-events-none" />

          {/* Top Brand Tag with Enhanced Logo */}
          <div className="relative z-10 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/15 backdrop-blur-md text-xs font-medium text-white border border-white/20">
              <Sparkles className="w-3.5 h-3.5 text-amber-200" />
              <span>Patient Health Portal</span>
            </div>

            <div className="space-y-2 pt-2">
              <Logo
                size={72}
                titleClassName="!text-white text-2xl sm:text-3xl font-heading font-extrabold drop-shadow-sm"
                subtitleClassName="!text-sky-100 text-xs sm:text-sm font-semibold"
              />
              <p className="text-sky-100 text-sm font-medium max-w-sm pt-2">
                Your health, calmly managed.
              </p>
            </div>
          </div>

          {/* Center Graphic & Feature Chips */}
          <div className="relative z-10 my-8 space-y-4">
            <div className="flex flex-wrap gap-2">
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 backdrop-blur-sm text-xs font-medium text-white border border-white/10">
                <FileText className="w-3.5 h-3.5 text-sky-200" />
                <span>Reports</span>
              </div>
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 backdrop-blur-sm text-xs font-medium text-white border border-white/10">
                <Stethoscope className="w-3.5 h-3.5 text-sky-200" />
                <span>Doctors</span>
              </div>
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 backdrop-blur-sm text-xs font-medium text-white border border-white/10">
                <Pill className="w-3.5 h-3.5 text-sky-200" />
                <span>Medicines</span>
              </div>
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 backdrop-blur-sm text-xs font-medium text-white border border-white/10">
                <Sparkles className="w-3.5 h-3.5 text-mint-300" />
                <span>Health AI</span>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 text-xs text-sky-50 leading-relaxed">
              Access digital prescriptions, lab telemetry interpretation, doctor consultation slots, and health reminders in one serene interface.
            </div>
          </div>

          {/* Bottom Calm Wave Graphic SVG */}
          <div className="relative z-10 pt-4 flex items-center justify-between text-xs text-sky-200">
            <span>Secure • Certified • Private</span>
            <Cloud className="w-5 h-5 text-white/40" />
          </div>
        </div>

        {/* RIGHT COLUMN: White Clean Sign-in Card */}
        <div className="lg:col-span-6 p-8 sm:p-12 flex flex-col justify-center relative">
          <div className="max-w-sm mx-auto w-full space-y-6">
            <div>
              <h2 className="text-xl font-heading font-semibold text-ink-900">
                Sign In
              </h2>
              <p className="text-xs text-ink-600 mt-1">
                Enter your patient credentials to access your health portal.
              </p>
            </div>

            {/* Quick Demo Role Switcher */}
            <div className="p-3 rounded-xl bg-sky-50/80 border border-sky-100 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-medium text-river-700">Quick Demo Sign-In (Unified DB):</span>
                <span className="text-[11px] text-ink-500 font-mono truncate max-w-[140px]">{email}</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: 'Patient', u: 'user@hemocare.org', p: 'UserPassword123!' },
                  { label: 'Doctor', u: 'dr.sharma@hemocare.org', p: 'doctor123' },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setEmail(preset.u);
                      setPassword(preset.p);
                      setError(null);
                    }}
                    className="px-2.5 py-1 rounded-btn bg-white hover:bg-sky-100 text-sky-700 border border-sky-200 font-medium text-[11px] transition-calm cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <div role="alert" aria-live="polite" className="p-3.5 rounded-card bg-rose-50 border border-rose-100 text-danger text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="login-identifier" className="block text-xs font-medium text-ink-700 mb-1.5">
                  Email or Username
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-ink-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-identifier"
                    name="username"
                    type="text"
                    required
                    autoComplete="username"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="user@hemocare.org or priya_patient"
                    className="w-full pl-10 pr-3.5 py-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:bg-white transition-calm"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="login-password" className="block text-xs font-medium text-ink-700">
                    Password
                  </label>
                  <Link
                    to="/forgot-password"
                    className="text-[11px] font-medium text-sky-600 hover:text-river-700 hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-ink-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-password"
                    name="password"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-3.5 py-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:bg-white transition-calm"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 px-4 rounded-btn bg-sky-500 hover:bg-sky-600 text-white font-semibold text-xs shadow-soft hover-lift transition-calm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </form>

            <div className="pt-2 flex items-center justify-between text-xs text-ink-600">
              <Link
                to="/register"
                className="font-medium text-sky-600 hover:text-river-700 hover:underline"
              >
                Create an account
              </Link>

              <Link
                to="/staff-login"
                title="Staff Portal"
                className="inline-flex items-center gap-1 text-[11px] text-ink-500 hover:text-ink-700"
              >
                <Building2 className="w-3 h-3 text-ink-400" />
                <span>Staff Login</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PatientLogin;
