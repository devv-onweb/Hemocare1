import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  KeyRound,
  Mail,
  Lock,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Eye,
  EyeOff,
} from 'lucide-react';
import toast from 'react-hot-toast';
import axiosClient from '../api/axiosClient.js';
import Logo from '../components/Logo.js';

export const ForgotPassword: React.FC = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState<'request' | 'reset'>('request');
  const [identifier, setIdentifier] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [maskedAccount, setMaskedAccount] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleRequestToken = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    if (!identifier.trim()) {
      setError('Please enter your email address or username.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await axiosClient.post<{
        success: boolean;
        message: string;
        resetToken?: string;
        maskedAccount?: string;
      }>('/auth/forgot-password', { identifier: identifier.trim() });

      if (res.data?.success) {
        setMaskedAccount(res.data.maskedAccount || identifier.trim());
        if (res.data.resetToken) {
          setResetToken(res.data.resetToken);
        }
        setInfoMsg(res.data.message);
        setStep('reset');
        toast.success('Reset token ready');
      }
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Could not locate that account.';
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await axiosClient.post<{ success: boolean; message: string }>('/auth/reset-password', {
        token: resetToken.trim(),
        newPassword,
        confirmPassword,
      });

      if (res.data?.success) {
        toast.success('Password reset! Please sign in.');
        navigate('/login', { replace: true });
      }
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Failed to reset password.';
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4 sm:p-6 bg-gradient-to-b from-sky-50 via-mist-50 to-white">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-soft-lg border border-sky-100 p-8 space-y-6">
        <div className="space-y-2 text-center">
          <div className="flex justify-center">
            <Logo size={48} />
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-50 text-river-700 text-xs font-medium">
            <KeyRound className="w-3.5 h-3.5 text-sky-500" />
            <span>Account Recovery</span>
          </div>
          <h1 className="text-xl font-heading font-bold text-ink-900">
            {step === 'request' ? 'Forgot Your Password?' : 'Set a New Password'}
          </h1>
          <p className="text-xs text-ink-600">
            {step === 'request'
              ? 'Enter your email address or username to generate a 15-minute one-time reset token.'
              : `Enter your new password for ${maskedAccount || 'your account'}.`}
          </p>
        </div>

        {error && (
          <div role="alert" aria-live="polite" className="p-3.5 rounded-card bg-rose-50 border border-rose-100 text-danger text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {infoMsg && (
          <div role="status" aria-live="polite" className="p-3.5 rounded-card bg-mint-100/80 border border-mint-300 text-river-800 text-xs flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-river-600" />
            <span>{infoMsg}</span>
          </div>
        )}

        {step === 'request' ? (
          <form onSubmit={handleRequestToken} className="space-y-4">
            <div>
              <label htmlFor="forgot-identifier" className="block text-xs font-medium text-ink-700 mb-1.5">
                Email or Username
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-ink-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="forgot-identifier"
                  name="username"
                  type="text"
                  required
                  autoComplete="username"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="user@hemocare.org or priya_patient"
                  className="w-full pl-10 pr-3.5 py-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:bg-white transition-calm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-btn bg-sky-500 hover:bg-sky-600 text-white font-semibold text-xs shadow-soft transition-calm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Generating token...</span>
                </>
              ) : (
                <>
                  <span>Continue to Reset</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div>
              <label htmlFor="reset-token" className="block text-xs font-medium text-ink-700 mb-1.5">
                One-Time Reset Token
              </label>
              <input
                id="reset-token"
                name="token"
                type="text"
                required
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                value={resetToken}
                onChange={(e) => setResetToken(e.target.value)}
                className="w-full px-3 py-2 bg-mist-50 border border-sky-100 rounded-btn text-[11px] font-mono text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="reset-new-password" className="block text-xs font-medium text-ink-700">
                  New Password (min 6 characters)
                </label>
                <button
                  type="button"
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-[11px] text-sky-600 hover:text-river-700 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  <span>{showPassword ? 'Hide' : 'Show'}</span>
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-ink-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="reset-new-password"
                  name="newPassword"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-3.5 py-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reset-confirm-password" className="block text-xs font-medium text-ink-700 mb-1.5">
                Confirm New Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-ink-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="reset-confirm-password"
                  name="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-3.5 py-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setStep('request');
                  setError(null);
                  setInfoMsg(null);
                }}
                className="px-4 py-2.5 rounded-btn bg-mist-100 hover:bg-sky-50 text-ink-700 text-xs font-medium cursor-pointer"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 py-2.5 px-4 rounded-btn bg-sky-500 hover:bg-sky-600 text-white font-semibold text-xs shadow-soft transition-calm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <span>Reset Password</span>}
              </button>
            </div>
          </form>
        )}

        <div className="pt-2 border-t border-sky-100 text-center">
          <Link to="/login" className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-600 hover:text-river-700">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Sign In</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
