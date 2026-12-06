import React, { useEffect, useState } from 'react';
import {
  Droplet,
  CheckCircle2,
  PackageCheck,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Search,
  Lock,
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
  clinical_reason?: string;
  status: string;
  can_manage: boolean;
  created_at: string;
  requester?: { name: string; email?: string };
}

export const HospitalRequests: React.FC = () => {
  const [hospitalName, setHospitalName] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [scope, setScope] = useState<'hospital' | 'all'>('hospital');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [requests, setRequests] = useState<HospitalBloodRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadRequests = async (targetScope = scope) => {
    try {
      setLoading(true);
      const res = await axiosClient.get<{
        success: boolean;
        hospital_name: string;
        is_admin: boolean;
        requests: HospitalBloodRequest[];
      }>('/hospital/requests', {
        params: { scope: targetScope },
      });
      if (res.data?.success) {
        setHospitalName(res.data.hospital_name);
        setIsAdmin(res.data.is_admin);
        setRequests(res.data.requests || []);
      }
    } catch {
      toast.error('Failed to load hospital blood requests.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequests(scope);
  }, [scope]);

  const handleAction = async (reqId: string, action: 'accept' | 'fulfill' | 'reject') => {
    try {
      setBusyId(`${reqId}-${action}`);
      const res = await axiosClient.post<{ success: boolean; message: string }>(
        `/hospital/requests/${reqId}/${action}`
      );
      if (res.data?.success) {
        toast.success(res.data.message);
        await loadRequests(scope);
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || `Action ${action} failed.`);
    } finally {
      setBusyId(null);
    }
  };

  const filtered = requests.filter((r) => {
    if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      r.patient_name.toLowerCase().includes(q) ||
      r.hospital_name.toLowerCase().includes(q) ||
      r.blood_group.toLowerCase().includes(q)
    );
  });

  const badgeTone = (status: string) => {
    const s = (status || '').toUpperCase();
    if (s === 'CRITICAL' || s === 'REJECTED') return 'bg-rose-50 text-rose-700 border-rose-200';
    if (s === 'PENDING' || s === 'URGENT') return 'bg-amber-50 text-amber-700 border-amber-200';
    if (s === 'APPROVED') return 'bg-sky-50 text-river-700 border-sky-200';
    return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-heading font-bold text-ink-900 flex items-center gap-2">
            <Droplet className="w-6 h-6 text-rose-500" />
            <span>Hospital Blood Requests</span>
          </h1>
          <p className="text-xs text-ink-600 mt-1">
            {isAdmin
              ? 'Manage blood requisitions across all partner hospitals.'
              : `Viewing requisitions targeted to ${hospitalName || 'your hospital'}. Only requests assigned to your hospital can be accepted or fulfilled.`}
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadRequests(scope)}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-btn bg-white border border-sky-200 text-xs font-medium text-ink-700 hover:bg-sky-50 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Queue</span>
        </button>
      </div>

      {/* Filters */}
      <div className="calm-card p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {!isAdmin && (
            <div className="inline-flex rounded-full bg-mist-100 p-1 border border-sky-100">
              <button
                type="button"
                onClick={() => setScope('hospital')}
                className={`px-3 py-1 rounded-full text-xs font-medium cursor-pointer ${
                  scope === 'hospital' ? 'bg-white text-river-700 shadow-xs font-semibold' : 'text-ink-600'
                }`}
              >
                My Hospital Only
              </button>
              <button
                type="button"
                onClick={() => setScope('all')}
                className={`px-3 py-1 rounded-full text-xs font-medium cursor-pointer ${
                  scope === 'all' ? 'bg-white text-river-700 shadow-xs font-semibold' : 'text-ink-600'
                }`}
              >
                All Network (View)
              </button>
            </div>
          )}

          <div className="flex flex-wrap gap-1.5">
            {['ALL', 'PENDING', 'APPROVED', 'FULFILLED', 'REJECTED'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border cursor-pointer ${
                  statusFilter === st
                    ? 'bg-sky-500 text-white border-sky-500'
                    : 'bg-white text-ink-600 border-sky-100 hover:bg-sky-50'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <div className="relative w-full lg:w-64">
          <Search className="w-3.5 h-3.5 text-ink-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search patient, blood group..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
          />
        </div>
      </div>

      {/* Table */}
      <div className="calm-card p-5 overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead className="bg-mist-50 border-b border-sky-100 text-ink-600">
            <tr>
              <th className="py-2.5 px-3 font-semibold">Patient & Requester</th>
              <th className="py-2.5 px-3 font-semibold">Target Hospital</th>
              <th className="py-2.5 px-3 font-semibold">Blood & Units</th>
              <th className="py-2.5 px-3 font-semibold">Urgency</th>
              <th className="py-2.5 px-3 font-semibold">Status</th>
              <th className="py-2.5 px-3 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((req) => (
              <tr key={req.id} className="hover:bg-sky-50/40">
                <td className="py-3 px-3">
                  <div className="font-semibold text-ink-900">{req.patient_name}</div>
                  <div className="text-[11px] text-ink-500">{req.requester?.name || 'Patient'}</div>
                </td>
                <td className="py-3 px-3">
                  <div className="font-medium text-ink-800">{req.hospital_name}</div>
                  <div className="text-[11px] text-ink-500">{req.hospital_city}</div>
                </td>
                <td className="py-3 px-3 font-semibold text-ink-900">
                  {formatBloodGroup(req.blood_group)} • {req.units_requested} u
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
                  {!req.can_manage ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-mist-100 text-ink-500 text-[10px] font-medium">
                      <Lock className="w-3 h-3" />
                      <span>Assigned to another hospital</span>
                    </span>
                  ) : req.status === 'PENDING' || req.status === 'APPROVED' ? (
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
                        <span>Fulfill (FEFO)</span>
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
                    <span className="text-[11px] text-ink-400">—</span>
                  )}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="py-8 text-center text-ink-500">
                  No matching blood requisitions found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default HospitalRequests;
