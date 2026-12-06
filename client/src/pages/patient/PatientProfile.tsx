import React, { useState, useEffect } from 'react';
import {
  User,
  Heart,
  Activity,
  Shield,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Save,
  Scale,
  Ruler,
  Lock,
  Eye,
  EyeOff,
} from 'lucide-react';
import toast from 'react-hot-toast';
import axiosClient from '../../api/axiosClient.js';
import { useAuth } from '../../context/AuthContext.js';
import { calculateBMI, formatBloodGroup } from '../../types/index.js';
import ConfidenceBadge from '../../components/ConfidenceBadge.js';

export const PatientProfile: React.FC = () => {
  const { user, refreshProfile } = useAuth();
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [statusNotice, setStatusNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Form State
  const [fullName, setFullName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [testingEmail, setTestingEmail] = useState<boolean>(false);
  const [phone, setPhone] = useState<string>('');
  const [gender, setGender] = useState<string>('MALE');
  const [dob, setDob] = useState<string>('');
  const [bloodGroup, setBloodGroup] = useState<string>('O_POS');
  const [weightKg, setWeightKg] = useState<number | string>('');
  const [heightCm, setHeightCm] = useState<number | string>('');
  const [city, setCity] = useState<string>('');
  const [address, setAddress] = useState<string>('');
  const [emergencyContact, setEmergencyContact] = useState<string>('');
  const [conditions, setConditions] = useState<string>('');
  const [allergies, setAllergies] = useState<string>('');
  const [recentHemoglobin, setRecentHemoglobin] = useState<string>('');
  const [mlProfileResult, setMlProfileResult] = useState<{
    verdict: string;
    confidence: number | null;
  } | null>(null);

  // Change Password State
  const [currentPassword, setCurrentPassword] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [showPasswords, setShowPasswords] = useState<boolean>(false);
  const [changingPassword, setChangingPassword] = useState<boolean>(false);
  const [pwNotice, setPwNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const populateFromData = (userData: any) => {
    if (!userData) return;
    const p = userData.profile || {};
    setFullName(p.full_name || p.fullName || userData.name || '');
    setEmail(userData.email || '');
    setPhone(userData.phone || '');
    if (p.gender) setGender(p.gender);
    if (p.dob) {
      setDob(typeof p.dob === 'string' ? p.dob.split('T')[0] : '');
    }
    setBloodGroup(p.blood_group || p.bloodGroup || userData.blood_group || 'O_POS');
    setWeightKg(p.weight_kg !== undefined && p.weight_kg !== null ? p.weight_kg : p.weightKg || '');
    setHeightCm(p.height_cm !== undefined && p.height_cm !== null ? p.height_cm : p.heightCm || '');
    setCity(p.city || '');
    setAddress(p.address || '');
    setEmergencyContact(p.emergency_contact || p.emergencyContact || '');
    setConditions(p.conditions || '');
    setAllergies(p.allergies || '');
  };

  useEffect(() => {
    const fetchProfileData = async () => {
      try {
        setLoading(true);
        const res = await axiosClient.get<{ success: boolean; user?: any; profile?: any }>('/patient/profile');
        if (res.data?.success && (res.data.user || res.data.profile)) {
          const profileData = res.data.user || { ...user, profile: res.data.profile };
          populateFromData(profileData);
        } else if (user) {
          populateFromData(user);
        }
      } catch {
        if (user) {
          populateFromData(user);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchProfileData();
  }, [user]);

  const bmiData = calculateBMI(Number(weightKg) || null, Number(heightCm) || null);

  useEffect(() => {
    const hbStr = recentHemoglobin.trim();
    const weightNum = Number(weightKg);
    const hbNum = Number(hbStr);

    if (!dob || !weightKg || !hbStr || Number.isNaN(weightNum) || weightNum <= 0 || Number.isNaN(hbNum) || hbNum <= 0) {
      setMlProfileResult(null);
      return;
    }

    const birth = new Date(dob);
    if (Number.isNaN(birth.getTime())) {
      setMlProfileResult(null);
      return;
    }

    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
      age -= 1;
    }
    if (age < 0) {
      setMlProfileResult(null);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const res = await axiosClient.post<{
          success: boolean;
          ml_prediction: 'eligible' | 'not_eligible';
          confidence: number | null;
        }>('/donor/eligibility', {
          age,
          weight: weightNum,
          hemoglobin: hbNum,
          total_donations: 0,
        });
        if (!cancelled && res.data?.success) {
          setMlProfileResult({
            verdict: res.data.ml_prediction === 'eligible' ? 'Eligible to donate' : 'Not eligible right now',
            confidence: res.data.confidence ?? null,
          });
        }
      } catch {
        if (!cancelled) {
          setMlProfileResult(null);
        }
      }
    }, 800);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [dob, weightKg, recentHemoglobin]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      setStatusNotice(null);

      const payload = {
        fullName,
        email,
        phone,
        gender,
        dob: dob ? new Date(dob).toISOString() : null,
        bloodGroup,
        weightKg: weightKg ? Number(weightKg) : null,
        heightCm: heightCm ? Number(heightCm) : null,
        city,
        address,
        emergencyContact,
        conditions,
        allergies,
      };

      const res = await axiosClient.put<{ success: boolean; message: string }>('/patient/profile', payload);
      if (res.data?.success) {
        setStatusNotice({
          type: 'success',
          text: 'Patient profile and medical vitals updated successfully!',
        });
        toast.success('Profile updated');
        if (refreshProfile) refreshProfile();
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to update patient profile.';
      setStatusNotice({
        type: 'error',
        text: msg,
      });
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header Banner */}
      <div className="bg-white/80 backdrop-blur-md p-6 sm:p-8 rounded-3xl border border-sky-100 shadow-soft flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-100 text-river-700 text-xs font-medium">
            <Activity className="w-3.5 h-3.5 text-sky-500" />
            <span>Digital Health Passport</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-heading font-bold text-ink-900">
            Medical Profile & Health Vitals
          </h1>
          <p className="text-xs text-ink-600 max-w-xl">
            Keep your weight, height, emergency contact, and known allergies updated for clinical accuracy.
          </p>
        </div>

        {/* BMI Capsule */}
        {bmiData.bmi && (
          <div className="p-4 rounded-2xl bg-sky-50/80 border border-sky-100 text-center sm:text-right">
            <span className="text-[10px] uppercase font-semibold text-ink-500 block">Computed BMI</span>
            <div className="text-xl font-heading font-bold text-river-700">{bmiData.bmi} kg/m²</div>
            <span className="text-[11px] font-medium text-sky-700">{bmiData.label}</span>
          </div>
        )}
      </div>

      {statusNotice && (
        <div
          className={`p-4 rounded-2xl border flex items-center justify-between gap-3 text-xs font-medium ${
            statusNotice.type === 'success'
              ? 'bg-mint-100/80 border-mint-300 text-river-800'
              : 'bg-rose-50 border-rose-200 text-danger'
          }`}
        >
          <div className="flex items-center gap-2">
            {statusNotice.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-river-600" />
            ) : (
              <AlertCircle className="w-4 h-4" />
            )}
            <span>{statusNotice.text}</span>
          </div>
          <button onClick={() => setStatusNotice(null)} className="hover:underline">Dismiss</button>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSaveProfile} className="space-y-5 text-xs">
        {/* Personal Details */}
        <div className="calm-card p-6 space-y-4">
          <h2 className="font-heading font-semibold text-sm text-ink-900 flex items-center gap-2">
            <User className="w-4 h-4 text-sky-500" />
            Basic Information
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-ink-700 font-medium mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </div>

            <div>
              <label className="block text-ink-700 font-medium mb-1">Gender</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
              >
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
                <option value="OTHER">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-ink-700 font-medium mb-1">Date of Birth</label>
              <input
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-sky-50 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col sm:flex-row sm:items-end gap-2">
              <div className="flex-1">
                <label htmlFor="profile-email" className="block text-ink-700 font-medium mb-1">
                  Email Address (for Gmail Alerts & Password Reset)
                </label>
                <input
                  id="profile-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@gmail.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
              </div>
              <button
                type="button"
                disabled={testingEmail}
                onClick={async () => {
                  try {
                    setTestingEmail(true);
                    const res = await axiosClient.post<{ success: boolean; message: string }>('/auth/test-email', { email });
                    toast.success(res.data.message || 'Test email sent!');
                  } catch (err: any) {
                    toast.error(err?.response?.data?.message || 'Email failed — check Gmail SMTP settings on Render.');
                  } finally {
                    setTestingEmail(false);
                  }
                }}
                className="px-4 py-2.5 rounded-btn bg-sky-50 hover:bg-sky-100 text-river-700 border border-sky-200 font-semibold text-xs transition-calm cursor-pointer disabled:opacity-50 shrink-0"
              >
                {testingEmail ? 'Sending...' : 'Send Test Email'}
              </button>
            </div>

            <div>
              <label htmlFor="profile-phone" className="block text-ink-700 font-medium mb-1">
                Mobile Phone Number
              </label>
              <input
                id="profile-phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                placeholder="+91 98220 55443"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </div>
          </div>
        </div>

        {/* Vitals */}
        <div className="calm-card p-6 space-y-4">
          <h2 className="font-heading font-semibold text-sm text-ink-900 flex items-center gap-2">
            <Heart className="w-4 h-4 text-sky-500" />
            Clinical Vitals & Blood Type
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-ink-700 font-medium mb-1">Blood Group *</label>
              <select
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
                className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs font-semibold text-river-700 focus:outline-none focus:ring-2 focus:ring-sky-400"
              >
                {['A_POS', 'A_NEG', 'B_POS', 'B_NEG', 'AB_POS', 'AB_NEG', 'O_POS', 'O_NEG'].map((bg) => (
                  <option key={bg} value={bg}>
                    {formatBloodGroup(bg)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-ink-700 font-medium mb-1">Weight (kg)</label>
              <input
                type="number"
                step="0.1"
                placeholder="e.g. 68"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </div>

            <div>
              <label className="block text-ink-700 font-medium mb-1">Height (cm)</label>
              <input
                type="number"
                placeholder="e.g. 175"
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-sky-50 space-y-2.5">
            <div className="max-w-xs">
              <label htmlFor="profile-recent-hb" className="block text-ink-700 font-medium mb-1">
                Recent Hemoglobin (g/dL)
              </label>
              <input
                id="profile-recent-hb"
                type="number"
                step="0.1"
                placeholder="e.g. 13.8 (for live ML check)"
                value={recentHemoglobin}
                onChange={(e) => setRecentHemoglobin(e.target.value)}
                className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </div>

            {mlProfileResult && (
              <div className="inline-flex flex-wrap items-center gap-2 px-3 py-1.5 rounded-btn bg-mist-50 border border-sky-100 text-xs text-ink-900">
                <span className="font-medium text-river-700">
                  ML eligibility: {mlProfileResult.verdict}
                </span>
                <ConfidenceBadge confidence={mlProfileResult.confidence} size="sm" />
              </div>
            )}
          </div>
        </div>

        {/* History */}
        <div className="calm-card p-6 space-y-4">
          <h2 className="font-heading font-semibold text-sm text-ink-900 flex items-center gap-2">
            <Shield className="w-4 h-4 text-sky-500" />
            Medical History & Contacts
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-ink-700 font-medium mb-1">Known Allergies</label>
              <input
                type="text"
                placeholder="e.g. Penicillin, Peanuts"
                value={allergies}
                onChange={(e) => setAllergies(e.target.value)}
                className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </div>

            <div>
              <label className="block text-ink-700 font-medium mb-1">Medical Conditions</label>
              <input
                type="text"
                placeholder="e.g. Hypertension"
                value={conditions}
                onChange={(e) => setConditions(e.target.value)}
                className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </div>

            <div>
              <label className="block text-ink-700 font-medium mb-1">City</label>
              <input
                type="text"
                placeholder="e.g. Pune"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </div>

            <div>
              <label className="block text-ink-700 font-medium mb-1">Emergency Contact Phone</label>
              <input
                type="tel"
                placeholder="e.g. +91 98765 43210"
                value={emergencyContact}
                onChange={(e) => setEmergencyContact(e.target.value)}
                className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 px-6 py-2.5 bg-sky-500 hover:bg-sky-600 text-white font-semibold text-xs rounded-btn shadow-soft hover-lift transition-calm disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving...' : 'Save Profile Changes'}</span>
          </button>
        </div>
      </form>

      {/* Change Password Section (Independent Form) */}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setPwNotice(null);
          if (newPassword.length < 6) {
            setPwNotice({ type: 'error', text: 'New password must be at least 6 characters long.' });
            return;
          }
          if (newPassword !== confirmPassword) {
            setPwNotice({ type: 'error', text: 'New password and confirmation do not match.' });
            return;
          }
          try {
            setChangingPassword(true);
            const res = await axiosClient.post<{ success: boolean; message: string }>('/auth/change-password', {
              currentPassword,
              newPassword,
              confirmPassword,
            });
            if (res.data?.success) {
              setPwNotice({ type: 'success', text: res.data.message || 'Password updated successfully.' });
              toast.success('Password changed');
              setCurrentPassword('');
              setNewPassword('');
              setConfirmPassword('');
            }
          } catch (err: any) {
            const msg = err?.response?.data?.message || 'Failed to update password.';
            setPwNotice({ type: 'error', text: msg });
            toast.error(msg);
          } finally {
            setChangingPassword(false);
          }
        }}
        className="calm-card p-6 space-y-4 text-xs"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-heading font-semibold text-sm text-ink-900 flex items-center gap-2">
            <Lock className="w-4 h-4 text-sky-500" />
            <span>Account Security & Change Password</span>
          </h2>
          <button
            type="button"
            aria-pressed={showPasswords}
            onClick={() => setShowPasswords((prev) => !prev)}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-600 hover:text-river-700 cursor-pointer"
          >
            {showPasswords ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>{showPasswords ? 'Hide Passwords' : 'Show Passwords'}</span>
          </button>
        </div>

        {pwNotice && (
          <div
            role={pwNotice.type === 'error' ? 'alert' : 'status'}
            aria-live="polite"
            className={`p-3 rounded-xl border flex items-center gap-2 text-xs font-medium ${
              pwNotice.type === 'success'
                ? 'bg-mint-100/80 border-mint-300 text-river-800'
                : 'bg-rose-50 border-rose-200 text-danger'
            }`}
          >
            {pwNotice.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
            <span>{pwNotice.text}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="profile-current-password" className="block text-ink-700 font-medium mb-1">
              Current Password *
            </label>
            <input
              id="profile-current-password"
              name="currentPassword"
              type={showPasswords ? 'text' : 'password'}
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Enter current password"
              className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
            />
          </div>

          <div>
            <label htmlFor="profile-new-password" className="block text-ink-700 font-medium mb-1">
              New Password (min 6 chars) *
            </label>
            <input
              id="profile-new-password"
              name="newPassword"
              type={showPasswords ? 'text' : 'password'}
              required
              minLength={6}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Enter new password"
              className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
            />
          </div>

          <div>
            <label htmlFor="profile-confirm-password" className="block text-ink-700 font-medium mb-1">
              Confirm New Password *
            </label>
            <input
              id="profile-confirm-password"
              name="confirmPassword"
              type={showPasswords ? 'text' : 'password'}
              required
              minLength={6}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={changingPassword}
            className="flex items-center gap-2 px-6 py-2.5 bg-river-600 hover:bg-river-700 text-white font-semibold text-xs rounded-btn shadow-soft transition-calm disabled:opacity-50 cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>{changingPassword ? 'Updating...' : 'Update Password'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export default PatientProfile;
