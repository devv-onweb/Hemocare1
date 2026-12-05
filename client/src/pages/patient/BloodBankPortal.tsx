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
} from 'lucide-react';
import toast from 'react-hot-toast';
import axiosClient from '../../api/axiosClient.js';
import { useAuth } from '../../context/AuthContext.js';
import { formatBloodGroup } from '../../types/index.js';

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

const BLOOD_GROUPS = ['A_POS', 'A_NEG', 'B_POS', 'B_NEG', 'AB_POS', 'AB_NEG', 'O_POS', 'O_NEG'];

export const BloodBankPortal: React.FC = () => {
  const { user } = useAuth();
  const isStaffOrAdmin = ['ADMIN', 'HOSPITAL', 'DOCTOR'].includes((user?.role || '').toUpperCase());

  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [requests, setRequests] = useState<BloodRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [patientName, setPatientName] = useState(user?.name || '');
  const [bloodGroup, setBloodGroup] = useState('O_POS');
  const [unitsRequested, setUnitsRequested] = useState('1');
  const [hospitalName, setHospitalName] = useState('Sahyadri Hospital, Deccan, Pune');
  const [urgency, setUrgency] = useState('URGENT');

  const fetchBloodBankData = async () => {
    try {
      setLoading(true);
      const invRes = await axiosClient.get<{ success: boolean; data: { inventory: InventoryItem[] } }>('/inventory');
      if (invRes.data?.success) setInventory(invRes.data.data?.inventory || []);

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
            <span>Blood Bank & Emergency Command</span>
          </h1>
          <p className="text-xs text-ink-600 mt-1">
            Live FEFO unit stock, emergency blood requisitions, and role-aware dispatch in one unified portal.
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

      {/* Request Blood Form (+ Requisitions Queue for Staff/Admin only) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section aria-labelledby="req-form-heading" className={`${isStaffOrAdmin ? 'lg:col-span-5' : 'lg:col-span-12'} bg-white rounded-card border border-sky-100 p-5 shadow-soft`}>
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
                Hospital & City
              </label>
              <input
                id="req-hospital"
                name="hospital_name"
                type="text"
                required
                value={hospitalName}
                onChange={(e) => setHospitalName(e.target.value)}
                className="w-full px-3 py-2 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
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

        {isStaffOrAdmin && (
          <section aria-labelledby="req-table-heading" className="lg:col-span-7 bg-white rounded-card border border-sky-100 p-5 shadow-soft">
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
    </div>
  );
};

export default BloodBankPortal;
