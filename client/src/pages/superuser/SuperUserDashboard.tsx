import React, { useEffect, useState } from 'react';
import { useLocation, Link } from 'react-router-dom';
import {
  ShieldAlert,
  Building2,
  Users,
  Database,
  RefreshCw,
  Clock,
  CheckCircle2,
  XCircle,
  Search,
  Cpu,
  Plus,
  Droplet,
} from 'lucide-react';
import toast from 'react-hot-toast';
import axiosClient from '../../api/axiosClient.js';
import { formatBloodGroup } from '../../types/index.js';

interface HospitalRow {
  id: string;
  username: string;
  hospital_name: string;
  gst_number: string;
  hospital_specialization: string;
  email: string;
  phone: string;
  city: string;
  address: string;
  is_active: boolean;
  last_login: string | null;
  date_joined: string | null;
  doctors_count: number;
  requests_count: number;
  pending_requests_count: number;
}

interface UserRow {
  id: string;
  username: string;
  name: string;
  email: string;
  role: string;
  is_superuser: boolean;
  is_active: boolean;
  blood_group: string;
  phone: string;
  city: string;
  bmi: number | null;
  reports_count: number;
  donations_count: number;
  last_login: string | null;
  date_joined: string | null;
}

interface BackendInfo {
  database_engine: string;
  debug_mode: boolean;
  timezone: string;
  django_timestamp: string;
  ml_blood_model_loaded: boolean;
  ml_symptom_model_loaded: boolean;
  ml_symptom_classes: number;
  table_counts: Record<string, number>;
}

interface SuperUserResponse {
  success: boolean;
  backend_info: BackendInfo;
  logged_in_hospitals: HospitalRow[];
  logged_in_users: UserRow[];
  hospitals_list: HospitalRow[];
  users_list: UserRow[];
  recent_requests: Array<{
    id: string;
    patient_name: string;
    hospital_name: string;
    blood_group: string;
    units_requested: number;
    urgency: string;
    status: string;
    created_at: string;
  }>;
  recent_donations: Array<{
    id: string;
    donor_name: string;
    blood_group: string;
    units_donated: number;
    donation_date: string;
    status: string;
  }>;
}

const formatTimestamp = (iso: string | null) => {
  if (!iso) return 'Never';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString();
};

export const SuperUserDashboard: React.FC = () => {
  const location = useLocation();
  const pathView = location.pathname.endsWith('/hospitals')
    ? 'hospitals'
    : location.pathname.endsWith('/users')
    ? 'users'
    : location.pathname.endsWith('/backend')
    ? 'backend'
    : 'overview';

  const [data, setData] = useState<SuperUserResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [hospSearch, setHospSearch] = useState('');
  const [togglingId, setTogglingId] = useState<string | null>(null);

  // Add Hospital form inside Hospitals directory
  const [showAddHospital, setShowAddHospital] = useState(false);
  const [creatingHosp, setCreatingHosp] = useState(false);
  const [hospName, setHospName] = useState('');
  const [hospGst, setHospGst] = useState('');
  const [hospEmail, setHospEmail] = useState('');
  const [hospPhone, setHospPhone] = useState('');
  const [hospSpec, setHospSpec] = useState('');
  const [hospCity, setHospCity] = useState('Pune');
  const [hospAddress, setHospAddress] = useState('');
  const [hospPassword, setHospPassword] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await axiosClient.get<SuperUserResponse>('/superuser/dashboard');
      if (res.data?.success) {
        setData(res.data);
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to load Super User console data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleToggleActive = async (id: string) => {
    try {
      setTogglingId(id);
      const res = await axiosClient.post<{ success: boolean; message: string }>(
        `/superuser/users/${id}/toggle-active`
      );
      if (res.data?.success) {
        toast.success(res.data.message);
        await loadData();
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Could not update account status.');
    } finally {
      setTogglingId(null);
    }
  };

  const handleCreateHospital = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setCreatingHosp(true);
      const res = await axiosClient.post<{ success: boolean; message: string }>('/hospital/accounts', {
        hospital_name: hospName.trim(),
        gst_number: hospGst.trim(),
        email: hospEmail.trim(),
        phone: hospPhone.trim(),
        hospital_specialization: hospSpec.trim(),
        city: hospCity.trim(),
        address: hospAddress.trim(),
        password: hospPassword.trim() || undefined,
      });
      if (res.data?.success) {
        toast.success(res.data.message);
        setHospName('');
        setHospGst('');
        setHospEmail('');
        setHospPhone('');
        setHospSpec('');
        setHospAddress('');
        setHospPassword('');
        setShowAddHospital(false);
        await loadData();
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Could not register hospital.');
    } finally {
      setCreatingHosp(false);
    }
  };

  const filteredHospitals = (data?.hospitals_list || []).filter((h) => {
    if (!hospSearch.trim()) return true;
    const q = hospSearch.toLowerCase();
    return (
      h.hospital_name.toLowerCase().includes(q) ||
      h.email.toLowerCase().includes(q) ||
      h.city.toLowerCase().includes(q) ||
      h.gst_number.toLowerCase().includes(q) ||
      h.hospital_specialization.toLowerCase().includes(q)
    );
  });

  const filteredUsers = (data?.users_list || []).filter((u) => {
    if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
    if (!userSearch.trim()) return true;
    const q = userSearch.toLowerCase();
    return (
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.city.toLowerCase().includes(q) ||
      u.role.toLowerCase().includes(q)
    );
  });

  const counts = data?.backend_info?.table_counts || {};

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-3xl border border-sky-100 p-6 shadow-soft flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-50 text-river-700 border border-sky-200 text-xs font-semibold">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Super User System Console</span>
          </div>
          <h1 className="text-2xl font-heading font-bold text-ink-900">
            {pathView === 'hospitals'
              ? 'Listed Hospitals Directory'
              : pathView === 'users'
              ? 'Registered Users Registry'
              : pathView === 'backend'
              ? 'Backend Infrastructure & Activity'
              : 'Full System Overview & Active Logins'}
          </h1>
          <p className="text-xs text-ink-600">
            Monitor logged-in users, logged-in hospitals, separate hospital & user lists, and live Django/ML backend metrics.
          </p>
        </div>

        <button
          type="button"
          onClick={loadData}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-btn bg-white border border-sky-200 text-xs font-medium text-ink-700 hover:bg-sky-50 cursor-pointer shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Telemetry</span>
        </button>
      </div>

      {/* OVERVIEW VIEW */}
      {pathView === 'overview' && (
        <>
          {/* KPI Summary */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Link to="/superuser/users" className="calm-card p-4 space-y-1 hover:border-sky-300 transition-calm">
              <div className="text-[11px] font-medium text-ink-500 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-sky-500" />
                <span>Registered Users</span>
              </div>
              <div className="text-2xl font-heading font-bold text-ink-900">{counts.users_total ?? 0}</div>
              <div className="text-[11px] text-river-700 font-medium">
                {data?.logged_in_users.length ?? 0} logged in history
              </div>
            </Link>

            <Link to="/superuser/hospitals" className="calm-card p-4 space-y-1 hover:border-sky-300 transition-calm">
              <div className="text-[11px] font-medium text-ink-500 flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-mint-600" />
                <span>Listed Hospitals</span>
              </div>
              <div className="text-2xl font-heading font-bold text-ink-900">{counts.hospitals_total ?? 0}</div>
              <div className="text-[11px] text-river-700 font-medium">
                {data?.logged_in_hospitals.length ?? 0} logged in history
              </div>
            </Link>

            <div className="calm-card p-4 space-y-1">
              <div className="text-[11px] font-medium text-ink-500 flex items-center gap-1.5">
                <Droplet className="w-3.5 h-3.5 text-rose-500" />
                <span>Blood Units / Requests</span>
              </div>
              <div className="text-2xl font-heading font-bold text-ink-900">
                {counts.blood_units_available ?? 0} u
              </div>
              <div className="text-[11px] text-ink-500">{counts.blood_requests_total ?? 0} requisitions</div>
            </div>

            <Link to="/superuser/backend" className="calm-card p-4 space-y-1 hover:border-sky-300 transition-calm">
              <div className="text-[11px] font-medium text-ink-500 flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-sky-500" />
                <span>Backend & ML Engine</span>
              </div>
              <div className="text-lg font-heading font-bold text-ink-900 uppercase">
                {data?.backend_info?.database_engine || 'sqlite'}
              </div>
              <div className="text-[11px] text-emerald-700 font-medium">
                {data?.backend_info?.ml_blood_model_loaded && data?.backend_info?.ml_symptom_model_loaded
                  ? `2 ML Models Online (${data.backend_info.ml_symptom_classes} classes)`
                  : 'Checking ML...'}
              </div>
            </Link>
          </div>

          {/* Logged-In Hospitals & Logged-In Users Split Panel */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Logged-in Hospitals */}
            <section className="calm-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-heading font-semibold text-ink-900 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-sky-500" />
                  <span>Logged-In Hospitals ({data?.logged_in_hospitals.length ?? 0})</span>
                </h2>
                <Link to="/superuser/hospitals" className="text-xs font-semibold text-sky-600 hover:underline">
                  All Hospitals
                </Link>
              </div>
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {(data?.logged_in_hospitals || []).map((h) => (
                  <div key={h.id} className="p-3 rounded-xl bg-mist-50 border border-sky-100 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <div className="font-semibold text-ink-900 truncate">{h.hospital_name}</div>
                      <div className="text-[11px] text-ink-500 truncate">
                        {h.email} • {h.city}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold">
                        <Clock className="w-3 h-3" />
                        <span>{formatTimestamp(h.last_login)}</span>
                      </span>
                    </div>
                  </div>
                ))}
                {(data?.logged_in_hospitals || []).length === 0 && (
                  <p className="text-xs text-ink-500 py-4 text-center">No hospital login timestamps recorded yet.</p>
                )}
              </div>
            </section>

            {/* Logged-in Users */}
            <section className="calm-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-heading font-semibold text-ink-900 flex items-center gap-2">
                  <Users className="w-4 h-4 text-mint-600" />
                  <span>Logged-In Users ({data?.logged_in_users.length ?? 0})</span>
                </h2>
                <Link to="/superuser/users" className="text-xs font-semibold text-sky-600 hover:underline">
                  All Users
                </Link>
              </div>
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {(data?.logged_in_users || []).map((u) => (
                  <div key={u.id} className="p-3 rounded-xl bg-mist-50 border border-sky-100 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <div className="font-semibold text-ink-900 truncate">
                        {u.name}{' '}
                        <span className="ml-1 px-1.5 py-0.5 rounded bg-sky-50 text-river-700 text-[10px]">
                          {u.is_superuser ? 'SUPERUSER' : u.role}
                        </span>
                      </div>
                      <div className="text-[11px] text-ink-500 truncate">{u.email}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold">
                        <Clock className="w-3 h-3" />
                        <span>{formatTimestamp(u.last_login)}</span>
                      </span>
                    </div>
                  </div>
                ))}
                {(data?.logged_in_users || []).length === 0 && (
                  <p className="text-xs text-ink-500 py-4 text-center">No user login timestamps recorded yet.</p>
                )}
              </div>
            </section>
          </div>
        </>
      )}

      {/* SEPARATE LISTED HOSPITALS VIEW */}
      {(pathView === 'hospitals' || pathView === 'overview') && (
        <section className="calm-card p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-heading font-semibold text-ink-900 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-sky-500" />
                <span>Listed Hospitals Directory ({filteredHospitals.length})</span>
              </h2>
              <p className="text-[11px] text-ink-500">
                Separate list of all registered partner hospitals with GST number, specialization, doctors, and login activity.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-ink-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search hospital, GST, city..."
                  value={hospSearch}
                  onChange={(e) => setHospSearch(e.target.value)}
                  className="pl-8 pr-3 py-1.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
              </div>
              <button
                type="button"
                onClick={() => setShowAddHospital((prev) => !prev)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-btn bg-sky-500 hover:bg-sky-600 text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{showAddHospital ? 'Close Form' : 'Add Hospital'}</span>
              </button>
            </div>
          </div>

          {showAddHospital && (
            <form onSubmit={handleCreateHospital} className="p-4 rounded-2xl bg-sky-50/60 border border-sky-200 space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Hospital Name *"
                  value={hospName}
                  onChange={(e) => setHospName(e.target.value)}
                  className="p-2 bg-white border border-sky-100 rounded-btn text-xs"
                />
                <input
                  type="text"
                  required
                  placeholder="GST Number *"
                  value={hospGst}
                  onChange={(e) => setHospGst(e.target.value.toUpperCase())}
                  className="p-2 bg-white border border-sky-100 rounded-btn text-xs font-mono"
                />
                <input
                  type="email"
                  required
                  placeholder="Email *"
                  value={hospEmail}
                  onChange={(e) => setHospEmail(e.target.value)}
                  className="p-2 bg-white border border-sky-100 rounded-btn text-xs"
                />
                <input
                  type="tel"
                  required
                  placeholder="Contact Number *"
                  value={hospPhone}
                  onChange={(e) => setHospPhone(e.target.value)}
                  className="p-2 bg-white border border-sky-100 rounded-btn text-xs"
                />
                <input
                  type="text"
                  required
                  placeholder="Hospital Specialization *"
                  value={hospSpec}
                  onChange={(e) => setHospSpec(e.target.value)}
                  className="p-2 bg-white border border-sky-100 rounded-btn text-xs"
                />
                <input
                  type="text"
                  placeholder="City"
                  value={hospCity}
                  onChange={(e) => setHospCity(e.target.value)}
                  className="p-2 bg-white border border-sky-100 rounded-btn text-xs"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Hospital Address *"
                  value={hospAddress}
                  onChange={(e) => setHospAddress(e.target.value)}
                  className="sm:col-span-2 p-2 bg-white border border-sky-100 rounded-btn text-xs"
                />
                <input
                  type="password"
                  placeholder="Password (default HospitalPassword123!)"
                  value={hospPassword}
                  onChange={(e) => setHospPassword(e.target.value)}
                  className="p-2 bg-white border border-sky-100 rounded-btn text-xs"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={creatingHosp}
                  className="px-4 py-2 rounded-btn bg-sky-500 hover:bg-sky-600 text-white font-semibold text-xs cursor-pointer"
                >
                  {creatingHosp ? 'Creating...' : 'Create Hospital Account'}
                </button>
              </div>
            </form>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-mist-50 border-b border-sky-100 text-ink-600">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Hospital Name & GST</th>
                  <th className="py-2.5 px-3 font-semibold">Specialization</th>
                  <th className="py-2.5 px-3 font-semibold">Contact & Address</th>
                  <th className="py-2.5 px-3 font-semibold">Doctors / Reqs</th>
                  <th className="py-2.5 px-3 font-semibold">Last Login</th>
                  <th className="py-2.5 px-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredHospitals.map((h) => (
                  <tr key={h.id} className="hover:bg-sky-50/40">
                    <td className="py-3 px-3">
                      <div className="font-semibold text-ink-900">{h.hospital_name}</div>
                      <div className="text-[11px] font-mono text-ink-500">
                        {h.gst_number ? `GST: ${h.gst_number}` : 'GST Not Set'}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-ink-700">{h.hospital_specialization || 'General & Blood Care'}</td>
                    <td className="py-3 px-3">
                      <div className="text-ink-800">{h.email}</div>
                      <div className="text-[11px] text-ink-500">
                        {h.phone || '—'} • {h.city}
                      </div>
                      {h.address && <div className="text-[10px] text-ink-400 truncate max-w-[200px]">{h.address}</div>}
                    </td>
                    <td className="py-3 px-3">
                      <div>{h.doctors_count} doctors</div>
                      <div className="text-[11px] text-ink-500">
                        {h.requests_count} reqs ({h.pending_requests_count} pending)
                      </div>
                    </td>
                    <td className="py-3 px-3 text-[11px] text-ink-600">{formatTimestamp(h.last_login)}</td>
                    <td className="py-3 px-3">
                      <button
                        type="button"
                        disabled={togglingId === h.id}
                        onClick={() => handleToggleActive(h.id)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold border cursor-pointer ${
                          h.is_active
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}
                      >
                        {h.is_active ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                        <span>{h.is_active ? 'Active' : 'Suspended'}</span>
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredHospitals.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-ink-500">
                      No hospitals match your filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* SEPARATE REGISTERED USERS VIEW */}
      {(pathView === 'users' || pathView === 'overview') && (
        <section className="calm-card p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-heading font-semibold text-ink-900 flex items-center gap-2">
                <Users className="w-4 h-4 text-mint-600" />
                <span>Registered Users List ({filteredUsers.length})</span>
              </h2>
              <p className="text-[11px] text-ink-500">
                Separate registry of all Patients, Donors, Doctors, and Admin/Superuser accounts with login timestamps.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex gap-1">
                {['ALL', 'PATIENT', 'DONOR', 'DOCTOR', 'ADMIN'].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRoleFilter(r)}
                    className={`px-2.5 py-1 rounded-full text-[10px] font-semibold border cursor-pointer ${
                      roleFilter === r
                        ? 'bg-sky-500 text-white border-sky-500'
                        : 'bg-white text-ink-600 border-sky-100'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-ink-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search user, email, city..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="pl-8 pr-3 py-1.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-mist-50 border-b border-sky-100 text-ink-600">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">User</th>
                  <th className="py-2.5 px-3 font-semibold">Role</th>
                  <th className="py-2.5 px-3 font-semibold">Blood & City</th>
                  <th className="py-2.5 px-3 font-semibold">Records</th>
                  <th className="py-2.5 px-3 font-semibold">Last Login</th>
                  <th className="py-2.5 px-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-sky-50/40">
                    <td className="py-3 px-3">
                      <div className="font-semibold text-ink-900">{u.name}</div>
                      <div className="text-[11px] text-ink-500">{u.email}</div>
                    </td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded-full bg-sky-50 text-river-700 border border-sky-200 text-[10px] font-semibold">
                        {u.is_superuser ? 'SUPERUSER' : u.role}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-semibold">{u.blood_group ? formatBloodGroup(u.blood_group) : '—'}</div>
                      <div className="text-[11px] text-ink-500">
                        {u.city || '—'} {u.phone ? `• ${u.phone}` : ''}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-[11px] text-ink-600">
                      {u.reports_count} reports • {u.donations_count} donations
                    </td>
                    <td className="py-3 px-3 text-[11px] text-ink-600">{formatTimestamp(u.last_login)}</td>
                    <td className="py-3 px-3">
                      {u.is_superuser ? (
                        <span className="text-[10px] font-semibold text-river-700">Protected</span>
                      ) : (
                        <button
                          type="button"
                          disabled={togglingId === u.id}
                          onClick={() => handleToggleActive(u.id)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold border cursor-pointer ${
                            u.is_active
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                          }`}
                        >
                          {u.is_active ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                          <span>{u.is_active ? 'Active' : 'Suspended'}</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {filteredUsers.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-ink-500">
                      No users match your filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* BACKEND SYSTEM & LOGS VIEW */}
      {(pathView === 'backend' || pathView === 'overview') && (
        <section className="calm-card p-5 space-y-4">
          <h2 className="text-sm font-heading font-semibold text-ink-900 flex items-center gap-2">
            <Database className="w-4 h-4 text-sky-500" />
            <span>Whole System Backend Tables & Runtime Telemetry</span>
          </h2>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
            {Object.entries(counts).map(([key, val]) => (
              <div key={key} className="p-3 rounded-xl bg-mist-50 border border-sky-100">
                <div className="text-[10px] uppercase tracking-wide text-ink-500 font-semibold">
                  {key.replace(/_/g, ' ')}
                </div>
                <div className="text-lg font-heading font-bold text-ink-900 mt-0.5">{val}</div>
              </div>
            ))}
          </div>

          {data?.backend_info && (
            <div className="p-3.5 rounded-xl bg-sky-50/60 border border-sky-100 text-[11px] text-ink-700 flex flex-wrap gap-4">
              <span><strong>Database:</strong> {data.backend_info.database_engine}</span>
              <span><strong>Debug:</strong> {String(data.backend_info.debug_mode)}</span>
              <span><strong>Timezone:</strong> {data.backend_info.timezone}</span>
              <span><strong>Blood ML Model:</strong> {data.backend_info.ml_blood_model_loaded ? 'Loaded' : 'Offline'}</span>
              <span><strong>Symptom ML Model:</strong> {data.backend_info.ml_symptom_model_loaded ? `Loaded (${data.backend_info.ml_symptom_classes} classes)` : 'Offline'}</span>
            </div>
          )}
        </section>
      )}
    </div>
  );
};

export default SuperUserDashboard;
