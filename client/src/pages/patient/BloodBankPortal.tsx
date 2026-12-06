import React, { useEffect, useState } from 'react';
import {
  Droplet,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Send,
  RefreshCw,
  ShieldCheck,
  Clock,
  Heart,
  Calendar,
  Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import axiosClient from '../../api/axiosClient.js';
import { useAuth } from '../../context/AuthContext.js';
import { Camp, formatBloodGroup } from '../../types/index.js';
import MLPredictionCard from '../../components/MLPredictionCard.js';

interface InventoryItem {
  blood_group: string;
  units_available: number;
  status: string;
}

interface BloodRequestItem {
  id: string;
  patient_name: string;
  blood_group: string;
  units_requested: number;
  hospital_name: string;
  urgency: string;
  status: string;
  created_at: string;
  requester?: { name: string };
}

interface DonationItem {
  id: string;
  blood_group: string;
  units_donated: number;
  donation_date: string;
  camp_name: string;
  status: string;
  certificate_number?: string;
}

const BLOOD_GROUPS = ['A_POS', 'A_NEG', 'B_POS', 'B_NEG', 'AB_POS', 'AB_NEG', 'O_POS', 'O_NEG'];

const computeAgeFromDob = (dob?: string | null): string => {
  if (!dob) return '';
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return '';
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age -= 1;
  }
  return age > 0 ? String(age) : '';
};

export const BloodBankPortal: React.FC = () => {
  const { user } = useAuth();
  const isStaffOrAdmin = ['ADMIN', 'HOSPITAL', 'DOCTOR'].includes((user?.role || '').toUpperCase());

  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [requests, setRequests] = useState<BloodRequestItem[]>([]);
  const [camps, setCamps] = useState<Camp[]>([]);
  const [donations, setDonations] = useState<DonationItem[]>([]);
  const [eligible, setEligible] = useState<boolean>(true);
  const [daysRemaining, setDaysRemaining] = useState<number>(0);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [donating, setDonating] = useState(false);

  // Blood Requisition Form State
  const [patientName, setPatientName] = useState(user?.name || '');
  const [bloodGroup, setBloodGroup] = useState('O_POS');
  const [unitsRequested, setUnitsRequested] = useState('1');
  const [hospitalName, setHospitalName] = useState('AIIMS New Delhi');
  const [hospitalCatalog, setHospitalCatalog] = useState<string[]>([]);
  const [urgency, setUrgency] = useState('URGENT');

  // Blood Donation Registration Form State
  const [donorBloodGroup, setDonorBloodGroup] = useState(user?.blood_group || user?.profile?.blood_group || 'O_POS');
  const [donationDate, setDonationDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedCampId, setSelectedCampId] = useState('');
  const [hemoglobinLevel, setHemoglobinLevel] = useState('');
  const [donorAge, setDonorAge] = useState(() => computeAgeFromDob(user?.profile?.dob));
  const [donorWeight, setDonorWeight] = useState(() =>
    user?.profile?.weight_kg !== undefined && user?.profile?.weight_kg !== null
      ? String(user.profile.weight_kg)
      : ''
  );
  const [totalDonations, setTotalDonations] = useState('0');
  const [totalDonationsTouched, setTotalDonationsTouched] = useState(false);

  // ML Donor Eligibility State
  const [mlLoading, setMlLoading] = useState(false);
  const [mlResult, setMlResult] = useState<{
    ml_prediction: 'eligible' | 'not_eligible';
    confidence: number | null;
    disclaimer: string;
  } | null>(null);
  const [mlError, setMlError] = useState<string | null>(null);
  const [showMlCard, setShowMlCard] = useState(false);

  const fetchBloodBankData = async () => {
    try {
      setLoading(true);
      const [invRes, campsRes, donRes, hospRes] = await Promise.allSettled([
        axiosClient.get<{ success: boolean; data: { inventory: InventoryItem[] } }>('/inventory'),
        axiosClient.get<{ success: boolean; camps: Camp[] }>('/patient/camps'),
        axiosClient.get<{
          success: boolean;
          eligible: boolean;
          daysRemaining: number;
          donations: DonationItem[];
        }>('/patient/donations'),
        axiosClient.get<{ success: boolean; hospitals: string[] }>('/hospitals'),
      ]);

      if (invRes.status === 'fulfilled' && invRes.value.data?.success) {
        setInventory(invRes.value.data.data?.inventory || []);
      }
      if (campsRes.status === 'fulfilled' && campsRes.value.data?.success) {
        setCamps(campsRes.value.data.camps || []);
      }
      if (hospRes.status === 'fulfilled' && hospRes.value.data?.success) {
        setHospitalCatalog(hospRes.value.data.hospitals || []);
      }
      if (donRes.status === 'fulfilled' && donRes.value.data?.success) {
        const fetchedDonations = donRes.value.data.donations || [];
        setEligible(donRes.value.data.eligible ?? true);
        setDaysRemaining(donRes.value.data.daysRemaining ?? 0);
        setDonations(fetchedDonations);
        if (!totalDonationsTouched) {
          setTotalDonations(String(fetchedDonations.length));
        }
      }

      if (isStaffOrAdmin) {
        const reqRes = await axiosClient.get<{ success: boolean; data: { requests: BloodRequestItem[] } }>('/requests');
        if (reqRes.data?.success) setRequests(reqRes.data.data?.requests || []);
      }
    } catch {
      toast.error('Unable to load live blood bank data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBloodBankData();
  }, []);

  const handleRegisterDonation = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setDonating(true);
      const res = await axiosClient.post<{ success: boolean; message: string }>('/patient/donations', {
        blood_group: donorBloodGroup,
        donation_date: donationDate,
        camp_id: selectedCampId || null,
        hemoglobin_level: hemoglobinLevel ? Number(hemoglobinLevel) : null,
      });
      if (res.data?.success) {
        toast.success(res.data.message || 'Registered for blood donation!');
        setHemoglobinLevel('');
        await fetchBloodBankData();
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Could not register blood donation.');
    } finally {
      setDonating(false);
    }
  };

  const handleCheckMlEligibility = async () => {
    if (!donorAge.trim() || !donorWeight.trim() || !hemoglobinLevel.trim()) {
      toast.error('Fill age, weight, and hemoglobin first');
      return;
    }

    setShowMlCard(true);
    setMlLoading(true);
    setMlError(null);

    try {
      const res = await axiosClient.post<{
        success: boolean;
        ml_prediction: 'eligible' | 'not_eligible';
        confidence: number | null;
        disclaimer: string;
      }>('/donor/eligibility', {
        age: Number(donorAge),
        weight: Number(donorWeight),
        hemoglobin: Number(hemoglobinLevel),
        total_donations: totalDonations.trim() === '' ? 0 : Number(totalDonations),
      });
      setMlResult({
        ml_prediction: res.data.ml_prediction,
        confidence: res.data.confidence ?? null,
        disclaimer:
          res.data.disclaimer ||
          'ML assessment is informational only. Final eligibility is determined by a clinician.',
      });
    } catch (err: any) {
      const status = err?.response?.status;
      if (status === 400) {
        setMlError(err?.response?.data?.error || 'Invalid input values.');
      } else if (status === 401) {
        setMlError('Please sign in to use ML assessment.');
      } else {
        setMlError('ML model is unavailable right now.');
      }
    } finally {
      setMlLoading(false);
    }
  };

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientName.trim() || !hospitalName.trim()) {
      toast.error('Please enter patient name and hospital.');
      return;
    }
    try {
      setSubmitting(true);
      const res = await axiosClient.post('/requests', {
        patient_name: patientName.trim(),
        blood_group: bloodGroup,
        units_requested: Number(unitsRequested) || 1,
        hospital_name: hospitalName.trim(),
        urgency,
      });
      if (res.data?.success) {
        toast.success('Blood requisition submitted.');
        await fetchBloodBankData();
      }
    } catch {
      toast.error('Failed to submit blood requisition.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDecision = async (reqId: string, action: 'fulfill' | 'reject') => {
    try {
      const res = await axiosClient.post(`/requests/${reqId}/${action}`);
      if (res.data?.success) {
        toast.success(res.data.message || `Request ${action}ed.`);
        await fetchBloodBankData();
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || `Could not ${action} request.`);
    }
  };

  const statusBadge = (status: string) => {
    const s = (status || '').toUpperCase();
    if (s === 'CRITICAL' || s === 'OUT_OF_STOCK' || s === 'REJECTED') {
      return 'bg-rose-50 text-rose-700 border-rose-200';
    }
    if (s === 'LOW' || s === 'PENDING' || s === 'URGENT') {
      return 'bg-amber-50 text-amber-700 border-amber-200';
    }
    return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-heading font-bold text-ink-900 flex items-center gap-2">
            <Droplet className="w-6 h-6 text-rose-500" />
            <span>Blood Bank & Donation Portal</span>
          </h1>
          <p className="text-xs text-ink-600 mt-1">
            Check live blood inventory, register to donate blood, or submit an urgent blood requisition—all from one account.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchBloodBankData}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-btn bg-white border border-sky-200 text-xs font-medium text-ink-700 hover:bg-sky-50 transition-calm cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Stock</span>
        </button>
      </div>

      {/* Live 8-Group Inventory Grid */}
      <section aria-labelledby="inventory-heading" className="bg-white rounded-card border border-sky-100 p-5 shadow-soft">
        <div className="flex items-center justify-between mb-4">
          <h2 id="inventory-heading" className="text-sm font-heading font-semibold text-ink-900">
            Live Blood Inventory (8 Blood Groups)
          </h2>
          {isStaffOrAdmin && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-sky-50 text-river-700 border border-sky-200">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>FEFO Dispatch Enabled ({user?.role})</span>
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {inventory.map((item) => (
            <div
              key={item.blood_group}
              className="p-3.5 rounded-xl border border-slate-100 bg-mist-50/70 flex flex-col justify-between gap-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-base font-bold text-ink-900">{formatBloodGroup(item.blood_group)}</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${statusBadge(item.status)}`}>
                  {item.status}
                </span>
              </div>
              <div className="text-xs text-ink-600">
                <span className="text-lg font-bold text-ink-900">{item.units_available}</span> units available
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Register to Donate Blood + Submit Blood Requisition */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section aria-labelledby="donate-form-heading" className="lg:col-span-6 bg-white rounded-card border border-rose-100 p-5 shadow-soft space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 id="donate-form-heading" className="text-sm font-heading font-semibold text-ink-900 flex items-center gap-2">
              <Heart className="w-4 h-4 text-rose-500" />
              <span>Register to Donate Blood</span>
            </h2>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${
                eligible
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-700 border-amber-200'
              }`}
            >
              {eligible ? 'Eligible Now' : `Cooldown: ${daysRemaining}d left`}
            </span>
          </div>

          <form onSubmit={handleRegisterDonation} aria-labelledby="donate-form-heading" className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="donate-blood-group" className="block text-xs font-medium text-ink-700 mb-1">
                  Your Blood Group
                </label>
                <select
                  id="donate-blood-group"
                  name="blood_group"
                  value={donorBloodGroup}
                  onChange={(e) => setDonorBloodGroup(e.target.value)}
                  className="w-full px-3 py-2 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
                >
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>
                      {formatBloodGroup(bg)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="donate-date" className="block text-xs font-medium text-ink-700 mb-1">
                  Preferred Donation Date
                </label>
                <input
                  id="donate-date"
                  name="donation_date"
                  type="date"
                  required
                  value={donationDate}
                  onChange={(e) => setDonationDate(e.target.value)}
                  className="w-full px-3 py-2 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="donate-camp" className="block text-xs font-medium text-ink-700 mb-1">
                  Donation Camp / Center
                </label>
                <select
                  id="donate-camp"
                  name="camp_id"
                  value={selectedCampId}
                  onChange={(e) => setSelectedCampId(e.target.value)}
                  className="w-full px-3 py-2 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
                >
                  <option value="">Central Blood Bank (Walk-In)</option>
                  {camps.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.city})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="donate-hb" className="block text-xs font-medium text-ink-700 mb-1">
                  Hemoglobin g/dL (Optional, min 12.5)
                </label>
                <input
                  id="donate-hb"
                  name="hemoglobin_level"
                  type="text"
                  inputMode="decimal"
                  placeholder="e.g. 13.8"
                  value={hemoglobinLevel}
                  onChange={(e) => setHemoglobinLevel(e.target.value)}
                  className="w-full px-3 py-2 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="donate-age" className="block text-xs font-medium text-ink-700 mb-1">
                  Age (years)
                </label>
                <input
                  id="donate-age"
                  name="age"
                  type="number"
                  min="1"
                  placeholder="e.g. 28"
                  value={donorAge}
                  onChange={(e) => setDonorAge(e.target.value)}
                  className="w-full px-3 py-2 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
              </div>

              <div>
                <label htmlFor="donate-weight" className="block text-xs font-medium text-ink-700 mb-1">
                  Weight (kg)
                </label>
                <input
                  id="donate-weight"
                  name="weight"
                  type="number"
                  step="0.1"
                  min="1"
                  placeholder="e.g. 65"
                  value={donorWeight}
                  onChange={(e) => setDonorWeight(e.target.value)}
                  className="w-full px-3 py-2 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
              </div>

              <div>
                <label htmlFor="donate-total-donations" className="block text-xs font-medium text-ink-700 mb-1">
                  Total Donations
                </label>
                <input
                  id="donate-total-donations"
                  name="total_donations"
                  type="number"
                  min="0"
                  placeholder="0"
                  value={totalDonations}
                  onChange={(e) => {
                    setTotalDonationsTouched(true);
                    setTotalDonations(e.target.value);
                  }}
                  className="w-full px-3 py-2 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="submit"
                disabled={donating || !eligible}
                className="flex-1 py-2.5 px-4 rounded-btn bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs transition-calm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Heart className="w-3.5 h-3.5" />
                <span>{donating ? 'Registering...' : 'Register for Blood Donation'}</span>
              </button>

              <button
                type="button"
                disabled={mlLoading}
                onClick={handleCheckMlEligibility}
                className="py-2.5 px-4 rounded-btn bg-sky-50 hover:bg-sky-100 text-river-700 border border-sky-200 font-semibold text-xs transition-calm flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5 text-sky-500" />
                <span>{mlLoading ? 'Analyzing…' : 'Check ML Eligibility'}</span>
              </button>
            </div>
          </form>

          {showMlCard && (
            <section aria-label="ML Donor Eligibility Assessment" className="pt-2">
              <MLPredictionCard
                prediction={mlResult?.ml_prediction ?? 'not_eligible'}
                confidence={mlResult?.confidence ?? null}
                disclaimer={
                  mlResult?.disclaimer ??
                  'ML assessment is informational only. Final eligibility is determined by a clinician.'
                }
                loading={mlLoading}
                error={mlError}
              />
            </section>
          )}

          {/* My Donation Registrations */}
          <div className="pt-3 border-t border-slate-100 space-y-2">
            <h3 className="text-xs font-semibold text-ink-800 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-rose-500" />
              <span>My Blood Donation Registrations ({donations.length})</span>
            </h3>
            {donations.length === 0 ? (
              <p className="text-[11px] text-ink-500">You have not registered for a blood donation yet.</p>
            ) : (
              <div className="space-y-2 max-h-40 overflow-auto">
                {donations.map((d) => (
                  <div
                    key={d.id}
                    className="p-2.5 rounded-xl bg-mist-50 border border-slate-100 flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-semibold text-ink-900">
                        {formatBloodGroup(d.blood_group)} • {d.camp_name}
                      </div>
                      <div className="text-[11px] text-ink-500">
                        {d.donation_date} {d.certificate_number ? `• #${d.certificate_number}` : ''}
                      </div>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${statusBadge(d.status)}`}>
                      {d.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <section aria-labelledby="req-form-heading" className="lg:col-span-6 bg-white rounded-card border border-sky-100 p-5 shadow-soft">
          <h2 id="req-form-heading" className="text-sm font-heading font-semibold text-ink-900 mb-3">
            Submit Blood Requisition
          </h2>
          <form onSubmit={handleSubmitRequest} aria-labelledby="req-form-heading" className="space-y-3.5">
            <div>
              <label htmlFor="req-patient-name" className="block text-xs font-medium text-ink-700 mb-1">
                Patient Name
              </label>
              <input
                id="req-patient-name"
                name="patient_name"
                type="text"
                required
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                className="w-full px-3 py-2 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="req-blood-group" className="block text-xs font-medium text-ink-700 mb-1">
                  Blood Group
                </label>
                <select
                  id="req-blood-group"
                  name="blood_group"
                  value={bloodGroup}
                  onChange={(e) => setBloodGroup(e.target.value)}
                  className="w-full px-3 py-2 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
                >
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>
                      {formatBloodGroup(bg)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="req-units" className="block text-xs font-medium text-ink-700 mb-1">
                  Units Needed
                </label>
                <input
                  id="req-units"
                  name="units_requested"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]+"
                  required
                  value={unitsRequested}
                  onChange={(e) => setUnitsRequested(e.target.value)}
                  className="w-full px-3 py-2 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
              </div>
            </div>

            <div>
              <label htmlFor="req-hospital" className="block text-xs font-medium text-ink-700 mb-1">
                Requested Hospital & City
              </label>
              <input
                id="req-hospital"
                name="hospital_name"
                type="text"
                list="registered-hospitals-list"
                required
                value={hospitalName}
                onChange={(e) => setHospitalName(e.target.value)}
                placeholder="Select or type hospital (e.g. AIIMS New Delhi)"
                className="w-full px-3 py-2 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
              <datalist id="registered-hospitals-list">
                {hospitalCatalog.map((h) => (
                  <option key={h} value={h} />
                ))}
              </datalist>
            </div>

            <fieldset className="space-y-1.5">
              <legend className="text-xs font-medium text-ink-700">Urgency Level</legend>
              <div className="flex flex-wrap gap-3 text-xs">
                {['NORMAL', 'URGENT', 'CRITICAL'].map((lvl) => (
                  <label key={lvl} className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="urgency"
                      value={lvl}
                      checked={urgency === lvl}
                      onChange={() => setUrgency(lvl)}
                      className="accent-sky-600"
                    />
                    <span>{lvl}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-btn bg-sky-500 hover:bg-sky-600 text-white font-semibold text-xs transition-calm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{submitting ? 'Submitting...' : 'Submit Blood Request'}</span>
            </button>
          </form>
        </section>
      </div>

      {/* Staff/Admin Only: Active Requisitions Command Queue */}
      {isStaffOrAdmin && (
        <section aria-labelledby="req-table-heading" className="bg-white rounded-card border border-sky-100 p-5 shadow-soft">
          <div className="flex items-center justify-between mb-3">
            <h2 id="req-table-heading" className="text-sm font-heading font-semibold text-ink-900">
              Active Requisitions ({requests.length})
            </h2>
            <span className="text-[11px] text-ink-500 flex items-center gap-1">
              <Clock className="w-3 h-3" />
              <span>Real-time status</span>
            </span>
          </div>

          <div tabIndex={0} role="region" aria-labelledby="req-table-heading" className="overflow-auto max-h-[380px]">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 bg-mist-50 border-b border-sky-100 text-ink-600">
                <tr>
                  <th className="py-2 px-2.5 font-semibold">Patient</th>
                  <th className="py-2 px-2.5 font-semibold">Group</th>
                  <th className="py-2 px-2.5 font-semibold">Units</th>
                  <th className="py-2 px-2.5 font-semibold">Urgency</th>
                  <th className="py-2 px-2.5 font-semibold">Status</th>
                  <th className="py-2 px-2.5 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {requests.map((req) => (
                  <tr key={req.id} className="hover:bg-sky-50/40">
                    <th scope="row" className="py-2.5 px-2.5 font-medium text-ink-900">
                      <div>{req.patient_name}</div>
                      <div className="text-[11px] font-normal text-ink-500 truncate max-w-[160px]">{req.hospital_name}</div>
                    </th>
                    <td className="py-2.5 px-2.5 font-semibold">{formatBloodGroup(req.blood_group)}</td>
                    <td className="py-2.5 px-2.5">{req.units_requested}</td>
                    <td className="py-2.5 px-2.5">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${statusBadge(req.urgency)}`}>
                        {req.urgency === 'CRITICAL' && <AlertTriangle className="w-3 h-3" />}
                        {req.urgency}
                      </span>
                    </td>
                    <td className="py-2.5 px-2.5">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${statusBadge(req.status)}`}>
                        {req.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-2.5">
                      {req.status === 'PENDING' || req.status === 'APPROVED' ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDecision(req.id, 'fulfill')}
                            title="Fulfill via FEFO"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-semibold cursor-pointer"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Fulfill</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDecision(req.id, 'reject')}
                            title="Reject Request"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-semibold cursor-pointer"
                          >
                            <XCircle className="w-3 h-3" />
                            <span>Reject</span>
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-ink-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
                {requests.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-ink-500">
                      No blood requisitions found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};

export default BloodBankPortal;
