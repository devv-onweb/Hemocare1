import React, { useEffect, useState } from 'react';
import {
  Stethoscope,
  Plus,
  Building2,
  Phone,
  Mail,
  MapPin,
  Trash2,
  CheckCircle2,
  XCircle,
  RefreshCw,
} from 'lucide-react';
import toast from 'react-hot-toast';
import axiosClient from '../../api/axiosClient.js';

interface HospitalDoctor {
  id: string;
  name: string;
  specialty: string;
  hospital_name: string;
  city: string;
  phone?: string;
  email?: string;
  qualification?: string;
  experience_yrs: number;
  is_available: boolean;
  has_account?: boolean;
}

export const HospitalDoctors: React.FC = () => {
  const [hospitalName, setHospitalName] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [doctors, setDoctors] = useState<HospitalDoctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [saving, setSaving] = useState(false);

  // Add Doctor Form State
  const [name, setName] = useState('');
  const [specialty, setSpecialty] = useState('Hematology & Transfusion Medicine');
  const [qualification, setQualification] = useState('MBBS, MD');
  const [experienceYrs, setExperienceYrs] = useState('8');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');
  const [formHospitalName, setFormHospitalName] = useState('');
  const [password, setPassword] = useState('');

  const loadDoctors = async () => {
    try {
      setLoading(true);
      const res = await axiosClient.get<{
        success: boolean;
        hospital_name: string;
        is_admin: boolean;
        doctors: HospitalDoctor[];
      }>('/hospital/doctors');
      if (res.data?.success) {
        setHospitalName(res.data.hospital_name);
        setIsAdmin(res.data.is_admin);
        setDoctors(res.data.doctors || []);
        if (!formHospitalName) setFormHospitalName(res.data.hospital_name);
      }
    } catch {
      toast.error('Unable to load hospital doctors.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDoctors();
  }, []);

  const handleAddDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !specialty.trim()) {
      toast.error('Doctor name and specialty are required.');
      return;
    }
    try {
      setSaving(true);
      const res = await axiosClient.post<{ success: boolean; message: string }>('/hospital/doctors', {
        name: name.trim(),
        specialty: specialty.trim(),
        qualification: qualification.trim(),
        experience_yrs: Number(experienceYrs) || 5,
        phone: phone.trim(),
        email: email.trim(),
        city: city.trim() || undefined,
        hospital_name: isAdmin ? formHospitalName.trim() : hospitalName,
        password: password.trim() || undefined,
        create_login: Boolean(email.trim() && password.trim()),
      });
      if (res.data?.success) {
        toast.success(res.data.message);
        setName('');
        setPhone('');
        setEmail('');
        setPassword('');
        setShowAddForm(false);
        await loadDoctors();
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to add doctor.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAvailability = async (doc: HospitalDoctor) => {
    try {
      const res = await axiosClient.patch<{ success: boolean }>(`/hospital/doctors/${doc.id}`, {
        is_available: !doc.is_available,
      });
      if (res.data?.success) {
        toast.success(`${doc.name} marked ${!doc.is_available ? 'Available' : 'On Leave'}`);
        await loadDoctors();
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Could not update doctor status.');
    }
  };

  const handleRemoveDoctor = async (doc: HospitalDoctor) => {
    try {
      const res = await axiosClient.delete<{ success: boolean; message: string }>(`/hospital/doctors/${doc.id}`);
      if (res.data?.success) {
        toast.success(res.data.message);
        await loadDoctors();
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Could not remove doctor.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-heading font-bold text-ink-900 flex items-center gap-2">
            <Stethoscope className="w-6 h-6 text-sky-500" />
            <span>Hospital Doctors Directory</span>
          </h1>
          <p className="text-xs text-ink-600 mt-1">
            {isAdmin
              ? 'All specialists registered across Hemocare partner hospitals.'
              : `Specialists registered under ${hospitalName}. Doctors added here also appear in the Patient Doctors directory.`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadDoctors}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-btn bg-white border border-sky-200 text-xs font-medium text-ink-700 hover:bg-sky-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-btn bg-sky-500 hover:bg-sky-600 text-white text-xs font-semibold shadow-soft cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{showAddForm ? 'Close Form' : 'List New Doctor'}</span>
          </button>
        </div>
      </div>

      {/* Add Doctor Form */}
      {showAddForm && (
        <form onSubmit={handleAddDoctor} className="calm-card p-5 border border-sky-200 space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-heading font-semibold text-ink-900">
              Add Specialist to {isAdmin ? 'Hospital Roster' : hospitalName}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-ink-700 font-medium mb-1">Doctor Full Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Dr. Sneha Kulkarni, MD"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </div>

            <div>
              <label className="block text-ink-700 font-medium mb-1">Specialty *</label>
              <input
                type="text"
                required
                placeholder="e.g. Clinical Hematology"
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </div>

            <div>
              <label className="block text-ink-700 font-medium mb-1">Qualification</label>
              <input
                type="text"
                placeholder="e.g. MBBS, MD, DM"
                value={qualification}
                onChange={(e) => setQualification(e.target.value)}
                className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </div>

            <div>
              <label className="block text-ink-700 font-medium mb-1">Experience (Years)</label>
              <input
                type="number"
                min="0"
                value={experienceYrs}
                onChange={(e) => setExperienceYrs(e.target.value)}
                className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </div>

            <div>
              <label className="block text-ink-700 font-medium mb-1">Phone</label>
              <input
                type="text"
                placeholder="+91-98111-22334"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </div>

            <div>
              <label className="block text-ink-700 font-medium mb-1">City</label>
              <input
                type="text"
                placeholder="e.g. Delhi / Pune"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </div>

            <div>
              <label className="block text-ink-700 font-medium mb-1">Email (optional)</label>
              <input
                type="email"
                placeholder="doctor@hospital.org"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </div>

            <div>
              <label className="block text-ink-700 font-medium mb-1">Doctor Portal Password (optional)</label>
              <input
                type="password"
                placeholder="Create login if email set"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </div>

            <div>
              <label className="block text-ink-700 font-medium mb-1">Hospital</label>
              <input
                type="text"
                readOnly={!isAdmin}
                value={isAdmin ? formHospitalName : hospitalName}
                onChange={(e) => setFormHospitalName(e.target.value)}
                className={`w-full p-2.5 border border-sky-100 rounded-btn text-xs text-ink-900 ${
                  isAdmin ? 'bg-mist-50 focus:outline-none focus:ring-2 focus:ring-sky-400' : 'bg-mist-100 text-ink-600'
                }`}
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-btn bg-sky-500 hover:bg-sky-600 text-white font-semibold text-xs shadow-soft cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Saving Doctor...' : 'Publish Doctor to Hospital'}
            </button>
          </div>
        </form>
      )}

      {/* Doctors Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {doctors.map((doc) => (
          <div key={doc.id} className="calm-card p-5 space-y-3 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-heading font-bold text-ink-900">{doc.name}</h3>
                  <p className="text-xs font-medium text-river-700">{doc.specialty}</p>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border shrink-0 ${
                    doc.is_available
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border-amber-200'
                  }`}
                >
                  {doc.is_available ? 'Available' : 'On Leave'}
                </span>
              </div>

              <div className="space-y-1 text-[11px] text-ink-600">
                <div className="flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                  <span>{doc.hospital_name}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                  <span>
                    {doc.city} • {doc.experience_yrs} yrs exp
                    {doc.qualification ? ` • ${doc.qualification}` : ''}
                  </span>
                </div>
                {doc.phone && (
                  <div className="flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                    <span>{doc.phone}</span>
                  </div>
                )}
                {doc.email && (
                  <div className="flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                    <span className="truncate">{doc.email}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-sky-50 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => handleToggleAvailability(doc)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-btn bg-sky-50 hover:bg-sky-100 text-river-700 border border-sky-200 text-[11px] font-semibold cursor-pointer"
              >
                {doc.is_available ? <XCircle className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                <span>{doc.is_available ? 'Set On Leave' : 'Set Available'}</span>
              </button>

              <button
                type="button"
                onClick={() => handleRemoveDoctor(doc)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-btn bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-semibold cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {!loading && doctors.length === 0 && (
        <div className="calm-card p-8 text-center text-xs text-ink-500">
          No doctors are listed for {hospitalName} yet. Click <strong>List New Doctor</strong> to add one.
        </div>
      )}
    </div>
  );
};

export default HospitalDoctors;
