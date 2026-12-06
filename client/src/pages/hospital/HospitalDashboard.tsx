import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  Droplet,
  Stethoscope,
  CheckCircle2,
  Clock,
  XCircle,
  AlertTriangle,
  RefreshCw,
  ArrowRight,
  ShieldCheck,
  PackageCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import axiosClient from '../../api/axiosClient.js';
import { formatBloodGroup } from '../../types/index.js';

interface HospitalBloodRequest {
  id: string;
  patient_name: string;
  blood_group: string;
  units_requested: number;
  hospital_name: string;
  hospital_city: string;
  urgency: string;
  status: string;
  can_manage: boolean;
  created_at: string;
  requester?: { name: string; email?: string };
}

interface InventoryItem {
  blood_group: string;
  units_available: number;
  status: string;
}

export const HospitalDashboard: React.FC = () => {
  const [hospitalName, setHospitalName] = useState('Hospital Portal');
  const [isAdmin, setIsAdmin] = useState(false);
  const [summary, setSummary] = useState({ total: 0, pending: 0, approved: 0, fulfilled: 0, rejected: 0 });
  const [doctorsSummary, setDoctorsSummary] = useState({ total: 0, available: 0 });
  const [totalUnits, setTotalUnits] = useState(0);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [requests, setRequests] = useState<HospitalBloodRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadOverview = async () => {
    try {
      setLoading(true);
      const res = await axiosClient.get<{
        success: boolean;
        hospital_name: string;
        is_admin: boolean;
        requests_summary: typeof summary;
        doctors_summary: typeof doctorsSummary;
        total_blood_units: number;
        inventory: InventoryItem[];
        recent_requests: HospitalBloodRequest[];
      }>('/hospital/overview');
      if (res.data?.success) {
        setHospitalName(res.data.hospital_name);
        setIsAdmin(res.data.is_admin);
        setSummary(res.data.requests_summary);
        setDoctorsSummary(res.data.doctors_summary);
        setTotalUnits(res.data.total_blood_units);
        setInventory(res.data.inventory || []);
        setRequests(res.data.recent_requests || []);
      }
    } catch {
      toast.error('Failed to load hospital command dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const handleAction = async (reqId: string, action: 'accept' | 'fulfill' | 'reject') => {
    try {
      setBusyId(`${reqId}-${action}`);
      const res = await axiosClient.post<{ success: boolean; message: string }>(
        `/hospital/requests/${reqId}/${action}`
      );
      if (res.data?.success) {
        toast.success(res.data.message);
        await loadOverview();
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || `Could not ${action} blood request.`);
    } finally {
      setBusyId(null);
    }
  };

  const badgeTone = (status: string) => {
    const s = (status || '').toUpperCase();
    if (s === 'CRITICAL' || s === 'REJECTED') return 'bg-rose-50 text-rose-700 border-rose-200';
    if (s === 'PENDING' || s === 'URGENT' || s === 'LOW') return 'bg-amber-50 text-amber-700 border-amber-200';
    if (s === 'APPROVED') return 'bg-sky-50 text-river-700 border-sky-200';
    return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="bg-white rounded-3xl border border-sky-100 p-6 shadow-soft flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-50 text-river-700 border border-sky-200 text-xs font-semibold">
            {isAdmin ? <ShieldCheck className="w-3.5 h-3.5" /> : <Building2 className="w-3.5 h-3.5" />}
            <span>{isAdmin ? 'Central Administration & Hospital Network' : hospitalName}</span>
          </div>
          <h1 className="text-2xl font-heading font-bold text-ink-900">
            Hospital Command Center
          </h1>
          <p className="text-xs text-ink-600 max-w-2xl">
            {isAdmin
              ? 'Monitor blood requisitions, FEFO blood stock, and registered specialists across all partner hospitals.'
              : `Review and accept blood requisitions addressed specifically to ${hospitalName}, and manage your hospital doctors.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/hospital/doctors"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-btn bg-sky-500 hover:bg-sky-600 text-white text-xs font-semibold shadow-soft transition-calm"
          >
            <Stethoscope className="w-3.5 h-3.5" />
            <span>Manage Doctors</span>
          </Link>
          <button
            type="button"
            onClick={loadOverview}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-btn bg-white border border-sky-200 text-xs font-medium text-ink-700 hover:bg-sky-50 transition-calm cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="calm-card p-4 space-y-1">
          <div className="text-[11px] font-medium text-ink-500 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-amber-500" />
            <span>Pending Requests</span>
          </div>
          <div className="text-2xl font-heading font-bold text-ink-900">{summary.pending}</div>
          <div className="text-[11px] text-ink-500">
            {isAdmin ? 'Across all hospitals' : `Specific to ${hospitalName}`}
          </div>
        </div>

        <div className="calm-card p-4 space-y-1">
          <div className="text-[11px] font-medium text-ink-500 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-sky-500" />
            <span>Accepted / Fulfilled</span>
          </div>
          <div className="text-2xl font-heading font-bold text-ink-900">
            {summary.approved + summary.fulfilled}
          </div>
          <div className="text-[11px] text-ink-500">
            {summary.approved} accepted • {summary.fulfilled} dispatched
          </div>
        </div>

        <div className="calm-card p-4 space-y-1">
          <div className="text-[11px] font-medium text-ink-500 flex items-center gap-1.5">
            <Stethoscope className="w-3.5 h-3.5 text-mint-600" />
            <span>Hospital Doctors</span>
          </div>
          <div className="text-2xl font-heading font-bold text-ink-900">{doctorsSummary.total}</div>
          <div className="text-[11px] text-ink-500">{doctorsSummary.available} available today</div>
        </div>

        <div className="calm-card p-4 space-y-1">
          <div className="text-[11px] font-medium text-ink-500 flex items-center gap-1.5">
            <Droplet className="w-3.5 h-3.5 text-rose-500" />
            <span>Live Blood Reserve</span>
          </div>
          <div className="text-2xl font-heading font-bold text-ink-900">{totalUnits} units</div>
          <div className="text-[11px] text-ink-500">FEFO cold-chain tracked</div>
        </div>
      </div>

      {/* Incoming Hospital-Specific Blood Requests */}
      <section className="calm-card p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-heading font-semibold text-ink-900">
              {isAdmin ? 'Recent Blood Requisitions (All Hospitals)' : `Incoming Blood Requests for ${hospitalName}`}
            </h2>
            <p className="text-[11px] text-ink-500">
              Accept incoming requests to reserve blood units, or fulfill immediately via FEFO dispatch.
            </p>
          </div>
          <Link
            to="/hospital/requests"
            className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 hover:text-river-700"
          >
            <span>Open Full Queue</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-mist-50 border-b border-sky-100 text-ink-600">
              <tr>
                <th className="py-2.5 px-3 font-semibold">Patient</th>
                <th className="py-2.5 px-3 font-semibold">Requested Hospital</th>
                <th className="py-2.5 px-3 font-semibold">Blood & Units</th>
                <th className="py-2.5 px-3 font-semibold">Urgency</th>
                <th className="py-2.5 px-3 font-semibold">Status</th>
                <th className="py-2.5 px-3 font-semibold">Decision</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {requests.map((req) => (
                <tr key={req.id} className="hover:bg-sky-50/40">
                  <td className="py-3 px-3 font-medium text-ink-900">
                    <div>{req.patient_name}</div>
                    <div className="text-[11px] text-ink-500 font-normal">
                      By {req.requester?.name || 'Patient'}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-ink-700">{req.hospital_name}</td>
                  <td className="py-3 px-3 font-semibold text-ink-900">
                    {formatBloodGroup(req.blood_group)} • {req.units_requested}u
                  </td>
                  <td className="py-3 px-3">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${badgeTone(req.urgency)}`}>
                      {req.urgency === 'CRITICAL' && <AlertTriangle className="w-3 h-3" />}
                      {req.urgency}
                    </span>
                  </td>
                  <td className="py-3 px-3">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${badgeTone(req.status)}`}>
                      {req.status}
                    </span>
                  </td>
                  <td className="py-3 px-3">
                    {req.can_manage && (req.status === 'PENDING' || req.status === 'APPROVED') ? (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {req.status === 'PENDING' && (
                          <button
                            type="button"
                            disabled={busyId !== null}
                            onClick={() => handleAction(req.id, 'accept')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-sky-500 hover:bg-sky-600 text-white text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Accept</span>
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busyId !== null}
                          onClick={() => handleAction(req.id, 'fulfill')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                        >
                          <PackageCheck className="w-3 h-3" />
                          <span>Fulfill</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyId !== null}
                          onClick={() => handleAction(req.id, 'reject')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                        >
                          <XCircle className="w-3 h-3" />
                          <span>Reject</span>
                        </button>
                      </div>
                    ) : (
                      <span className="text-[11px] text-ink-400">
                        {req.can_manage ? 'Completed' : 'Other Hospital'}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
              {requests.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-ink-500">
                    No blood requests addressed to {isAdmin ? 'any hospital' : hospitalName} yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Blood Inventory Snapshot */}
      <section className="calm-card p-5 space-y-3">
        <h2 className="text-sm font-heading font-semibold text-ink-900">
          Blood Bank Stock Overview (FEFO Units)
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          {inventory.map((item) => (
            <div
              key={item.blood_group}
              className="p-3 rounded-xl bg-mist-50 border border-sky-100 text-center space-y-1"
            >
              <div className="text-sm font-bold text-ink-900">{formatBloodGroup(item.blood_group)}</div>
              <div className="text-xs font-semibold text-river-700">{item.units_available} u</div>
              <span className={`inline-block px-2 py-0.5 rounded-full text-[9px] font-semibold border ${badgeTone(item.status)}`}>
                {item.status}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default HospitalDashboard;
