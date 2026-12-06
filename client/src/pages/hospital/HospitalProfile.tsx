import React, { useEffect, useState } from 'react';
import { Building2, Save } from 'lucide-react';
import toast from 'react-hot-toast';
import axiosClient from '../../api/axiosClient.js';
import { useAuth } from '../../context/AuthContext.js';

export const HospitalProfile: React.FC = () => {
  const { refreshProfile } = useAuth();
  const [hospitalName, setHospitalName] = useState('');
  const [gstNumber, setGstNumber] = useState('');
  const [hospitalSpecialization, setHospitalSpecialization] = useState('');
  const [coordinatorName, setCoordinatorName] = useState('');
  const [city, setCity] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [email, setEmail] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const res = await axiosClient.get<{
          success: boolean;
          hospital: {
            hospital_name: string;
            gst_number?: string;
            hospital_specialization?: string;
            name: string;
            city: string;
            phone: string;
            address: string;
            email: string;
          };
        }>('/hospital/profile');
        if (res.data?.success && res.data.hospital) {
          const h = res.data.hospital;
          setHospitalName(h.hospital_name || '');
          setGstNumber(h.gst_number || '');
          setHospitalSpecialization(h.hospital_specialization || '');
          setCoordinatorName(h.name || '');
          setCity(h.city || '');
          setPhone(h.phone || '');
          setAddress(h.address || '');
          setEmail(h.email || '');
        }
      } catch {
        toast.error('Could not load hospital settings.');
      }
    };
    loadProfile();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      const res = await axiosClient.put<{ success: boolean; message: string }>('/hospital/profile', {
        hospital_name: hospitalName.trim(),
        gst_number: gstNumber.trim(),
        hospital_specialization: hospitalSpecialization.trim(),
        name: coordinatorName.trim(),
        city: city.trim(),
        phone: phone.trim(),
        address: address.trim(),
      });
      if (res.data?.success) {
        toast.success(res.data.message || 'Hospital settings updated.');
        await refreshProfile();
      }
    } catch {
      toast.error('Failed to save hospital settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-heading font-bold text-ink-900 flex items-center gap-2">
          <Building2 className="w-6 h-6 text-sky-500" />
          <span>Hospital Settings & Identity</span>
        </h1>
        <p className="text-xs text-ink-600 mt-1">
          Configure your hospital name so incoming blood requests and doctor rosters stay linked specifically to your facility.
        </p>
      </div>

      <form onSubmit={handleSave} className="calm-card p-6 space-y-4 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-ink-700 font-medium mb-1">Registered Hospital Name *</label>
            <input
              type="text"
              required
              value={hospitalName}
              onChange={(e) => setHospitalName(e.target.value)}
              placeholder="e.g. AIIMS New Delhi"
              className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
            />
          </div>

          <div>
            <label className="block text-ink-700 font-medium mb-1">GST Number</label>
            <input
              type="text"
              value={gstNumber}
              onChange={(e) => setGstNumber(e.target.value.toUpperCase())}
              placeholder="e.g. 27AABCS1234F1Z5"
              className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs font-mono text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
            />
          </div>

          <div>
            <label className="block text-ink-700 font-medium mb-1">Hospital Specialization</label>
            <input
              type="text"
              value={hospitalSpecialization}
              onChange={(e) => setHospitalSpecialization(e.target.value)}
              placeholder="e.g. Multi-Specialty, Hematology & Trauma"
              className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
            />
          </div>

          <div>
            <label className="block text-ink-700 font-medium mb-1">Coordinator / Admin Name</label>
            <input
              type="text"
              value={coordinatorName}
              onChange={(e) => setCoordinatorName(e.target.value)}
              className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
            />
          </div>

          <div>
            <label className="block text-ink-700 font-medium mb-1">City</label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
            />
          </div>

          <div>
            <label className="block text-ink-700 font-medium mb-1">Contact Number</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
            />
          </div>
        </div>

        <div>
          <label className="block text-ink-700 font-medium mb-1">Account Email</label>
          <input
            type="email"
            disabled
            value={email}
            className="w-full p-2.5 bg-mist-100 border border-sky-100 rounded-btn text-xs text-ink-500"
          />
        </div>

        <div>
          <label className="block text-ink-700 font-medium mb-1">Hospital Address</label>
          <textarea
            rows={2}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-btn bg-sky-500 hover:bg-sky-600 text-white font-semibold text-xs shadow-soft cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving...' : 'Save Hospital Settings'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export default HospitalProfile;
