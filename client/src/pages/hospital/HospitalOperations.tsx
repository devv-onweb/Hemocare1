import React, { useEffect, useState } from 'react';
import {
  HeartHandshake,
  CheckCircle2,
  XCircle,
  Calendar,
  MapPin,
  Plus,
  RefreshCw,
} from 'lucide-react';
import toast from 'react-hot-toast';
import axiosClient from '../../api/axiosClient.js';
import { formatBloodGroup } from '../../types/index.js';

interface DonationRecord {
  id: string;
  donor_name: string;
  donor_email: string;
  blood_group: string;
  units_donated: number;
  donation_date: string;
  camp_name: string;
  hemoglobin_level?: number | null;
  status: string;
  certificate_number?: string;
}

interface CampRecord {
  id: string;
  name: string;
  organizer: string;
  city: string;
  address: string;
  date: string;
  start_time: string;
  end_time: string;
  contact: string;
  target_units: number;
  registered_count: number;
}

export const HospitalOperations: React.FC = () => {
  const [donations, setDonations] = useState<DonationRecord[]>([]);
  const [camps, setCamps] = useState<CampRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [showCampForm, setShowCampForm] = useState(false);
  const [savingCamp, setSavingCamp] = useState(false);

  // Create Camp Form
  const [campName, setCampName] = useState('');
  const [campCity, setCampCity] = useState('Pune');
  const [campAddress, setCampAddress] = useState('');
  const [campDate, setCampDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().split('T')[0];
  });
  const [targetUnits, setTargetUnits] = useState('100');

  const loadOperations = async () => {
    try {
      setLoading(true);
      const [donRes, campRes] = await Promise.all([
        axiosClient.get<{ success: boolean; donations: DonationRecord[] }>('/hospital/donations'),
        axiosClient.get<{ success: boolean; camps: CampRecord[] }>('/hospital/camps'),
      ]);
      if (donRes.data?.success) setDonations(donRes.data.donations || []);
      if (campRes.data?.success) setCamps(campRes.data.camps || []);
    } catch {
      toast.error('Unable to load donor & camp operations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOperations();
  }, []);

  const handleDonationDecision = async (donationId: string, action: 'approve' | 'reject') => {
    try {
      setBusyId(`${donationId}-${action}`);
      const res = await axiosClient.post<{ success: boolean; message: string }>(
        `/hospital/donations/${donationId}/${action}`
      );
      if (res.data?.success) {
        toast.success(res.data.message);
        await loadOperations();
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || `Could not ${action} donation.`);
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateCamp = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingCamp(true);
      const res = await axiosClient.post<{ success: boolean; message: string }>('/hospital/camps', {
        name: campName.trim(),
        city: campCity.trim(),
        address: campAddress.trim(),
        date: campDate,
        target_units: Number(targetUnits) || 100,
      });
      if (res.data?.success) {
        toast.success(res.data.message);
        setCampName('');
        setCampAddress('');
        setShowCampForm(false);
        await loadOperations();
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Could not publish blood camp.');
    } finally {
      setSavingCamp(false);
    }
  };

  const statusTone = (status: string) => {
    const s = (status || '').toUpperCase();
    if (s === 'REJECTED') return 'bg-rose-50 text-rose-700 border-rose-200';
    if (s === 'PENDING') return 'bg-amber-50 text-amber-700 border-amber-200';
    return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-heading font-bold text-ink-900 flex items-center gap-2">
            <HeartHandshake className="w-6 h-6 text-rose-500" />
            <span>Donor Verification & Blood Camps</span>
          </h1>
          <p className="text-xs text-ink-600 mt-1">
            Verify voluntary blood donations to credit FEFO stock, and organize upcoming blood donation drives.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadOperations}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-btn bg-white border border-sky-200 text-xs font-medium text-ink-700 hover:bg-sky-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => setShowCampForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-btn bg-sky-500 hover:bg-sky-600 text-white text-xs font-semibold shadow-soft cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{showCampForm ? 'Close Camp Form' : 'Publish Blood Camp'}</span>
          </button>
        </div>
      </div>

      {/* Create Camp Form */}
      {showCampForm && (
        <form onSubmit={handleCreateCamp} className="calm-card p-5 border border-sky-200 space-y-4 text-xs">
          <h2 className="text-sm font-heading font-semibold text-ink-900">
            Schedule New Blood Donation Camp
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-ink-700 font-medium mb-1">Camp Title *</label>
              <input
                type="text"
                required
                placeholder="e.g. AIIMS Mega Blood Drive"
                value={campName}
                onChange={(e) => setCampName(e.target.value)}
                className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </div>
            <div>
              <label className="block text-ink-700 font-medium mb-1">City *</label>
              <input
                type="text"
                required
                value={campCity}
                onChange={(e) => setCampCity(e.target.value)}
                className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </div>
            <div>
              <label className="block text-ink-700 font-medium mb-1">Date *</label>
              <input
                type="date"
                required
                value={campDate}
                onChange={(e) => setCampDate(e.target.value)}
                className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </div>
            <div>
              <label className="block text-ink-700 font-medium mb-1">Target Units</label>
              <input
                type="number"
                min="10"
                value={targetUnits}
                onChange={(e) => setTargetUnits(e.target.value)}
                className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-ink-700 font-medium mb-1">Venue Address *</label>
            <input
              type="text"
              required
              placeholder="Full venue address..."
              value={campAddress}
              onChange={(e) => setCampAddress(e.target.value)}
              className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingCamp}
              className="px-5 py-2.5 rounded-btn bg-sky-500 hover:bg-sky-600 text-white font-semibold text-xs shadow-soft cursor-pointer disabled:opacity-50"
            >
              {savingCamp ? 'Publishing...' : 'Publish Blood Camp'}
            </button>
          </div>
        </form>
      )}

      {/* Donor Verification Queue */}
      <section className="calm-card p-5 space-y-3">
        <h2 className="text-sm font-heading font-semibold text-ink-900">
          Donor Registrations & Medical Verification
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-mist-50 border-b border-sky-100 text-ink-600">
              <tr>
                <th className="py-2.5 px-3 font-semibold">Donor</th>
                <th className="py-2.5 px-3 font-semibold">Blood & Hb</th>
                <th className="py-2.5 px-3 font-semibold">Date & Camp</th>
                <th className="py-2.5 px-3 font-semibold">Status</th>
                <th className="py-2.5 px-3 font-semibold">Verification</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {donations.map((d) => (
                <tr key={d.id} className="hover:bg-sky-50/40">
                  <td className="py-3 px-3">
                    <div className="font-semibold text-ink-900">{d.donor_name}</div>
                    <div className="text-[11px] text-ink-500">{d.donor_email}</div>
                  </td>
                  <td className="py-3 px-3">
                    <div className="font-semibold text-ink-900">
                      {formatBloodGroup(d.blood_group)} ({d.units_donated}u)
                    </div>
                    <div className="text-[11px] text-ink-500">
                      {d.hemoglobin_level ? `Hb ${d.hemoglobin_level} g/dL` : 'Hb N/A'}
                    </div>
                  </td>
                  <td className="py-3 px-3">
                    <div className="text-ink-800">{d.donation_date}</div>
                    <div className="text-[11px] text-ink-500 truncate max-w-[180px]">{d.camp_name}</div>
                  </td>
                  <td className="py-3 px-3">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${statusTone(d.status)}`}>
                      {d.status}
                    </span>
                  </td>
                  <td className="py-3 px-3">
                    {d.status === 'PENDING' ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={busyId !== null}
                          onClick={() => handleDonationDecision(d.id, 'approve')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Verify & Add Stock</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyId !== null}
                          onClick={() => handleDonationDecision(d.id, 'reject')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                        >
                          <XCircle className="w-3 h-3" />
                          <span>Defer</span>
                        </button>
                      </div>
                    ) : (
                      <span className="text-[11px] text-ink-500">
                        {d.certificate_number ? `#${d.certificate_number}` : 'Processed'}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
              {donations.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-ink-500">
                    No donor registrations found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Active Blood Camps */}
      <section className="calm-card p-5 space-y-3">
        <h2 className="text-sm font-heading font-semibold text-ink-900">
          Scheduled Blood Donation Camps ({camps.length})
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {camps.map((c) => (
            <div key={c.id} className="p-3.5 rounded-xl bg-mist-50 border border-sky-100 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-ink-900">{c.name}</span>
                <span className="px-2 py-0.5 rounded-full bg-sky-50 text-river-700 border border-sky-200 text-[10px] font-semibold">
                  {c.registered_count} donors
                </span>
              </div>
              <div className="text-[11px] text-ink-600 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                <span>{c.address} ({c.city})</span>
              </div>
              <div className="text-[11px] text-ink-500 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                <span>{c.date} • {c.start_time} – {c.end_time} • Target {c.target_units}u</span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default HospitalOperations;
