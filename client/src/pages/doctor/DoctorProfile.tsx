import React, { useEffect, useState } from 'react';
import { UserCog, Save, Lock, Eye, EyeOff, CheckCircle2, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import axiosClient from '../../api/axiosClient.js';

export const DoctorProfile: React.FC = () => {
  const [name, setName] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [qualification, setQualification] = useState('');
  const [experienceYrs, setExperienceYrs] = useState('10');
  const [hospitalName, setHospitalName] = useState('');
  const [city, setCity] = useState('Pune');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [isAvailable, setIsAvailable] = useState(true);
  const [saving, setSaving] = useState(false);

  // Change Password
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [changingPw, setChangingPw] = useState(false);
  const [pwNotice, setPwNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const res = await axiosClient.get<{ success: boolean; doctor: any }>('/doctor/profile');
        if (res.data?.success && res.data.doctor) {
          const d = res.data.doctor;
          setName(d.name || '');
          setSpecialty(d.specialty || '');
          setQualification(d.qualification || '');
          setExperienceYrs(String(d.experience_yrs ?? 10));
          setHospitalName(d.hospital_name || '');
          setCity(d.city || 'Pune');
          setAddress(d.address || '');
          setPhone(d.phone || '');
          setIsAvailable(Boolean(d.is_available));
        }
      } catch {
        toast.error('Failed to load doctor profile.');
      }
    };
    loadProfile();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      const res = await axiosClient.patch<{ success: boolean; message: string }>('/doctor/profile', {
        name,
        specialty,
        qualification,
        experience_yrs: Number(experienceYrs) || 0,
        hospital_name: hospitalName,
        city,
        address,
        phone,
        is_available: isAvailable,
      });
      if (res.data?.success) {
        toast.success(res.data.message || 'Doctor profile updated.');
      }
    } catch {
      toast.error('Could not save doctor profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="bg-white rounded-3xl border border-sky-100 p-6 shadow-soft">
        <h1 className="text-xl font-heading font-bold text-ink-900 flex items-center gap-2">
          <UserCog className="w-5 h-5 text-sky-500" />
          <span>Doctor Profile, Qualifications & Availability</span>
        </h1>
        <p className="text-xs text-ink-600 mt-1">
          Changes here update what patients see in the Physician Network and whether you accept new bookings.
        </p>
      </div>

      <form onSubmit={handleSave} className="bg-white rounded-2xl border border-sky-100 p-6 shadow-soft space-y-4 text-xs">
        <div className="flex items-center justify-between p-3.5 rounded-xl bg-mist-50 border border-sky-100">
          <div>
            <span className="font-semibold text-ink-900 block">Consultation Availability</span>
            <span className="text-[11px] text-ink-500">
              When turned off, patients cannot book new appointments with you.
            </span>
          </div>
          <label className="inline-flex items-center gap-2 cursor-pointer font-semibold">
            <input
              type="checkbox"
              checked={isAvailable}
              onChange={(e) => setIsAvailable(e.target.checked)}
              className="w-4 h-4 accent-emerald-600"
            />
            <span className={isAvailable ? 'text-emerald-700' : 'text-rose-700'}>
              {isAvailable ? 'Available' : 'Unavailable'}
            </span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="doc-name" className="block font-medium text-ink-700 mb-1">Full Name *</label>
            <input
              id="doc-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
            />
          </div>
          <div>
            <label htmlFor="doc-specialty" className="block font-medium text-ink-700 mb-1">Specialty *</label>
            <input
              id="doc-specialty"
              type="text"
              required
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
            />
          </div>
          <div>
            <label htmlFor="doc-qual" className="block font-medium text-ink-700 mb-1">Qualification *</label>
            <input
              id="doc-qual"
              type="text"
              required
              placeholder="e.g. MBBS, MD, DM (Clinical Hematology)"
              value={qualification}
              onChange={(e) => setQualification(e.target.value)}
              className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
            />
          </div>
          <div>
            <label htmlFor="doc-exp" className="block font-medium text-ink-700 mb-1">Experience (Years)</label>
            <input
              id="doc-exp"
              type="text"
              inputMode="numeric"
              pattern="[0-9]+"
              value={experienceYrs}
              onChange={(e) => setExperienceYrs(e.target.value)}
              className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
            />
          </div>
          <div>
            <label htmlFor="doc-hosp" className="block font-medium text-ink-700 mb-1">Hospital / Clinic *</label>
            <input
              id="doc-hosp"
              type="text"
              required
              value={hospitalName}
              onChange={(e) => setHospitalName(e.target.value)}
              className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
            />
          </div>
          <div>
            <label htmlFor="doc-city" className="block font-medium text-ink-700 mb-1">City *</label>
            <input
              id="doc-city"
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
            />
          </div>
          <div>
            <label htmlFor="doc-phone" className="block font-medium text-ink-700 mb-1">Phone</label>
            <input
              id="doc-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
            />
          </div>
          <div>
            <label htmlFor="doc-addr" className="block font-medium text-ink-700 mb-1">Clinic Address</label>
            <input
              id="doc-addr"
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-btn bg-sky-500 hover:bg-sky-600 text-white font-semibold text-xs cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving...' : 'Save Doctor Profile'}</span>
          </button>
        </div>
      </form>

      {/* Change Password */}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setPwNotice(null);
          if (newPassword.length < 6) {
            setPwNotice({ type: 'error', text: 'New password must be at least 6 characters.' });
            return;
          }
          if (newPassword !== confirmPassword) {
            setPwNotice({ type: 'error', text: 'New passwords do not match.' });
            return;
          }
          try {
            setChangingPw(true);
            const res = await axiosClient.post<{ success: boolean; message: string }>('/auth/change-password', {
              currentPassword,
              newPassword,
              confirmPassword,
            });
            if (res.data?.success) {
              setPwNotice({ type: 'success', text: res.data.message || 'Password updated.' });
              setCurrentPassword('');
              setNewPassword('');
              setConfirmPassword('');
              toast.success('Password changed');
            }
          } catch (err: any) {
            setPwNotice({ type: 'error', text: err?.response?.data?.message || 'Failed to update password.' });
          } finally {
            setChangingPw(false);
          }
        }}
        className="bg-white rounded-2xl border border-sky-100 p-6 shadow-soft space-y-4 text-xs"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-heading font-semibold text-ink-900 flex items-center gap-2">
            <Lock className="w-4 h-4 text-sky-500" />
            <span>Change Password</span>
          </h2>
          <button
            type="button"
            aria-pressed={showPasswords}
            onClick={() => setShowPasswords((v) => !v)}
            className="inline-flex items-center gap-1 text-[11px] text-sky-600 cursor-pointer"
          >
            {showPasswords ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>{showPasswords ? 'Hide' : 'Show'}</span>
          </button>
        </div>

        {pwNotice && (
          <div
            role={pwNotice.type === 'error' ? 'alert' : 'status'}
            aria-live="polite"
            className={`p-3 rounded-xl border flex items-center gap-2 ${
              pwNotice.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-700'
            }`}
          >
            {pwNotice.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            <span>{pwNotice.text}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="doc-cur-pw" className="block font-medium text-ink-700 mb-1">Current Password</label>
            <input
              id="doc-cur-pw"
              type={showPasswords ? 'text' : 'password'}
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs"
            />
          </div>
          <div>
            <label htmlFor="doc-new-pw" className="block font-medium text-ink-700 mb-1">New Password</label>
            <input
              id="doc-new-pw"
              type={showPasswords ? 'text' : 'password'}
              required
              minLength={6}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs"
            />
          </div>
          <div>
            <label htmlFor="doc-conf-pw" className="block font-medium text-ink-700 mb-1">Confirm Password</label>
            <input
              id="doc-conf-pw"
              type={showPasswords ? 'text' : 'password'}
              required
              minLength={6}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={changingPw}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-btn bg-river-600 hover:bg-river-700 text-white font-semibold text-xs cursor-pointer disabled:opacity-50"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>{changingPw ? 'Updating...' : 'Update Password'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export default DoctorProfile;
