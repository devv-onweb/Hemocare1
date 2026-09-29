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
} from 'lucide-react';
import toast from 'react-hot-toast';
import axiosClient from '../../api/axiosClient.js';
import { useAuth } from '../../context/AuthContext.js';
import { calculateBMI, formatBloodGroup } from '../../types/index.js';

export const PatientProfile: React.FC = () => {
  const { user, refreshProfile } = useAuth();
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [statusNotice, setStatusNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Form State
  const [fullName, setFullName] = useState<string>('');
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

  const populateFromData = (userData: any) => {
    if (!userData) return;
    const p = userData.profile || {};
    setFullName(p.full_name || p.fullName || userData.name || '');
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

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      setStatusNotice(null);

      const payload = {
        fullName,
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
    </div>
  );
};

export default PatientProfile;
