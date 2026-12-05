import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CalendarCheck,
  CheckCircle2,
  XCircle,
  Clock,
  MessageSquare,
  User,
  Video,
  RefreshCw,
  Stethoscope,
  X,
  FileText,
  AlertCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import axiosClient from '../../api/axiosClient.js';
import { formatBloodGroup } from '../../types/index.js';

interface DoctorAppointment {
  id: string;
  scheduledAt: string;
  mode: string;
  status: string;
  notes: string;
  joinLink: string;
  patient: {
    id: string;
    name: string;
    email: string;
    phone?: string;
    blood_group?: string;
    city?: string;
  };
}

interface DoctorPatientSummary {
  id: string;
  name: string;
  email: string;
  phone?: string;
  blood_group?: string;
  city?: string;
  profile: {
    dob?: string | null;
    gender?: string | null;
    weight_kg?: number | null;
    height_cm?: number | null;
    bmi?: number | null;
    address?: string | null;
    emergency_contact?: string | null;
    conditions?: string;
    allergies?: string;
  };
  reports: Array<{
    id: string;
    file_name: string;
    summary?: string;
    is_flagged?: boolean;
    created_at: string;
  }>;
}

export const DoctorDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState<DoctorAppointment[]>([]);
  const [patientsMap, setPatientsMap] = useState<Record<string, DoctorPatientSummary>>({});
  const [doctorInfo, setDoctorInfo] = useState<{
    name: string;
    qualification?: string;
    specialty: string;
    is_available: boolean;
  } | null>(null);
  const [filter, setFilter] = useState<'PENDING' | 'ACCEPTED' | 'COMPLETED' | 'ALL'>('ALL');
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [modalPatient, setModalPatient] = useState<DoctorPatientSummary | null>(null);

  const fetchDoctorWorkspace = async () => {
    try {
      setLoading(true);
      const [apptRes, patRes] = await Promise.allSettled([
        axiosClient.get<{ success: boolean; doctor: any; appointments: DoctorAppointment[] }>('/doctor/appointments'),
        axiosClient.get<{ success: boolean; patients: DoctorPatientSummary[] }>('/doctor/patients'),
      ]);

      if (apptRes.status === 'fulfilled' && apptRes.value.data?.success) {
        setAppointments(apptRes.value.data.appointments || []);
        setDoctorInfo(apptRes.value.data.doctor || null);
      }
      if (patRes.status === 'fulfilled' && patRes.value.data?.success) {
        const map: Record<string, DoctorPatientSummary> = {};
        for (const p of patRes.value.data.patients || []) {
          map[p.id] = p;
        }
        setPatientsMap(map);
      }
    } catch {
      toast.error('Unable to load doctor schedule.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDoctorWorkspace();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalPatient(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleStatusUpdate = async (meetingId: string, status: 'ACCEPTED' | 'COMPLETED' | 'CANCELLED') => {
    try {
      setUpdatingId(meetingId);
      const res = await axiosClient.post<{ success: boolean; message: string }>(`/doctor/appointments/${meetingId}/status`, {
        status,
      });
      if (res.data?.success) {
        toast.success(res.data.message || `Appointment ${status.toLowerCase()}.`);
        await fetchDoctorWorkspace();
      }
    } catch {
      toast.error('Failed to update appointment.');
    } finally {
      setUpdatingId(null);
    }
  };

  const toggleAvailability = async () => {
    if (!doctorInfo) return;
    try {
      const res = await axiosClient.patch<{ success: boolean; doctor: any }>('/doctor/profile', {
        is_available: !doctorInfo.is_available,
      });
      if (res.data?.success) {
        setDoctorInfo(res.data.doctor);
        toast.success(`You are now ${res.data.doctor.is_available ? 'Available' : 'Unavailable'}.`);
      }
    } catch {
      toast.error('Failed to toggle availability.');
    }
  };

  const pendingCount = appointments.filter((a) => a.status === 'SCHEDULED' || a.status === 'PENDING').length;
  const acceptedCount = appointments.filter((a) => a.status === 'ACCEPTED').length;
  const completedCount = appointments.filter((a) => a.status === 'COMPLETED').length;

  const filtered = appointments.filter((a) => {
    if (filter === 'PENDING') return a.status === 'SCHEDULED' || a.status === 'PENDING';
    if (filter === 'ACCEPTED') return a.status === 'ACCEPTED';
    if (filter === 'COMPLETED') return a.status === 'COMPLETED';
    return true;
  });

  const badgeStyle = (st: string) => {
    if (st === 'ACCEPTED') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (st === 'COMPLETED') return 'bg-sky-50 text-river-700 border-sky-200';
    if (st === 'CANCELLED') return 'bg-rose-50 text-rose-700 border-rose-200';
    return 'bg-amber-50 text-amber-700 border-amber-200';
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Doctor Header */}
      <div className="bg-white rounded-3xl border border-sky-100 p-6 shadow-soft flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-50 text-river-700 text-xs font-medium">
            <Stethoscope className="w-3.5 h-3.5 text-sky-500" />
            <span>Doctor Clinical Workspace</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-heading font-bold text-ink-900">
            {doctorInfo?.name || 'Doctor Dashboard'}
          </h1>
          <p className="text-xs text-ink-600">
            {doctorInfo?.qualification || 'MBBS, MD'} • {doctorInfo?.specialty || 'Clinical Hematology'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleAvailability}
            className={`px-3.5 py-2 rounded-btn text-xs font-semibold border cursor-pointer transition-calm ${
              doctorInfo?.is_available
                ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
                : 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200'
            }`}
          >
            {doctorInfo?.is_available ? 'Status: Available' : 'Status: Unavailable'}
          </button>

          <button
            type="button"
            onClick={fetchDoctorWorkspace}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-btn bg-white border border-sky-200 text-xs font-medium text-ink-700 hover:bg-sky-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-amber-100 p-4 shadow-soft">
          <span className="text-xs text-ink-500 font-medium">Awaiting Acceptance</span>
          <div className="text-2xl font-bold text-amber-600 mt-1">{pendingCount}</div>
        </div>
        <div className="bg-white rounded-2xl border border-emerald-100 p-4 shadow-soft">
          <span className="text-xs text-ink-500 font-medium">Accepted Consults</span>
          <div className="text-2xl font-bold text-emerald-600 mt-1">{acceptedCount}</div>
        </div>
        <div className="bg-white rounded-2xl border border-sky-100 p-4 shadow-soft">
          <span className="text-xs text-ink-500 font-medium">Completed Visits</span>
          <div className="text-2xl font-bold text-river-700 mt-1">{completedCount}</div>
        </div>
        <div className="bg-white rounded-2xl border border-sky-100 p-4 shadow-soft">
          <span className="text-xs text-ink-500 font-medium">Total Patients</span>
          <div className="text-2xl font-bold text-ink-900 mt-1">{Object.keys(patientsMap).length}</div>
        </div>
      </div>

      {/* Appointments Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-sky-50/80 rounded-full w-fit border border-sky-100">
        {(['ALL', 'PENDING', 'ACCEPTED', 'COMPLETED'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`px-4 py-1.5 rounded-full text-xs font-medium cursor-pointer transition-calm ${
              filter === tab ? 'bg-white text-river-700 shadow-xs font-semibold' : 'text-ink-600 hover:text-ink-900'
            }`}
          >
            {tab === 'PENDING' ? 'Pending Requests' : tab === 'ALL' ? 'All Appointments' : tab.charAt(0) + tab.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      {/* Appointments List */}
      {loading ? (
        <div className="bg-white rounded-card p-8 text-center text-xs text-ink-500">Loading appointments...</div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-card border border-sky-100 p-10 text-center text-xs text-ink-500 space-y-2">
          <CalendarCheck className="w-10 h-10 text-sky-200 mx-auto" />
          <p className="font-semibold text-ink-800 text-sm">No appointments in this view</p>
          <p>When patients book a consultation with you, it will appear here for acceptance and chat.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((appt) => {
            const dt = new Date(appt.scheduledAt);
            const patientDetail = patientsMap[appt.patient.id];
            return (
              <div key={appt.id} className="bg-white rounded-2xl border border-sky-100 p-5 shadow-soft flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-ink-900">{appt.patient.name}</h3>
                      <p className="text-[11px] text-ink-500">
                        {formatBloodGroup(appt.patient.blood_group)} • {appt.patient.city || 'Pune'} • {appt.patient.email}
                      </p>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${badgeStyle(appt.status)}`}>
                      {appt.status}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-mist-50 border border-sky-100/70 text-xs text-ink-700 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-sky-500" />
                        {dt.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })} at{' '}
                        {dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <span className="font-semibold text-sky-700 text-[11px]">{appt.mode}</span>
                    </div>
                    {appt.notes && <p className="text-[11px] text-ink-500 italic">"{appt.notes}"</p>}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                  {(appt.status === 'SCHEDULED' || appt.status === 'PENDING') && (
                    <>
                      <button
                        type="button"
                        disabled={updatingId === appt.id}
                        onClick={() => handleStatusUpdate(appt.id, 'ACCEPTED')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-btn bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Accept</span>
                      </button>
                      <button
                        type="button"
                        disabled={updatingId === appt.id}
                        onClick={() => handleStatusUpdate(appt.id, 'CANCELLED')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-btn bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold cursor-pointer disabled:opacity-60"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Decline</span>
                      </button>
                    </>
                  )}

                  {appt.status === 'ACCEPTED' && (
                    <>
                      <button
                        type="button"
                        disabled={updatingId === appt.id}
                        onClick={() => handleStatusUpdate(appt.id, 'COMPLETED')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-btn bg-sky-500 hover:bg-sky-600 text-white text-xs font-semibold cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Complete</span>
                      </button>
                      {appt.mode === 'VIDEO' && appt.joinLink && (
                        <a
                          href={appt.joinLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-btn bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-semibold"
                        >
                          <Video className="w-3.5 h-3.5" />
                          <span>Video Link</span>
                        </a>
                      )}
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() => navigate(`/doctor/chats?patient=${appt.patient.id}`)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-btn bg-sky-50 hover:bg-sky-100 text-river-700 border border-sky-200 text-xs font-semibold cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Chat</span>
                  </button>

                  {patientDetail && (
                    <button
                      type="button"
                      onClick={() => setModalPatient(patientDetail)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-btn bg-mist-100 hover:bg-sky-50 text-ink-700 text-xs font-semibold cursor-pointer ml-auto"
                    >
                      <User className="w-3.5 h-3.5" />
                      <span>Patient Record</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Patient Clinical Record Modal */}
      {modalPatient && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="patient-modal-title"
            className="bg-white rounded-3xl border border-sky-100 shadow-2xl max-w-xl w-full p-6 space-y-4 max-h-[85vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h2 id="patient-modal-title" className="text-lg font-heading font-bold text-ink-900">
                  {modalPatient.name}
                </h2>
                <p className="text-xs text-ink-500">
                  {formatBloodGroup(modalPatient.blood_group)} • {modalPatient.profile.gender || 'N/A'} •{' '}
                  {modalPatient.city || 'Pune'}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setModalPatient(null)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-ink-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-mist-50 border border-sky-100">
                <span className="text-[10px] text-ink-500 block">Weight / Height</span>
                <span className="font-semibold text-ink-900">
                  {modalPatient.profile.weight_kg ?? '--'} kg / {modalPatient.profile.height_cm ?? '--'} cm
                </span>
              </div>
              <div className="p-3 rounded-xl bg-mist-50 border border-sky-100">
                <span className="text-[10px] text-ink-500 block">BMI</span>
                <span className="font-semibold text-river-700">{modalPatient.profile.bmi ?? '--'} kg/m²</span>
              </div>
              <div className="p-3 rounded-xl bg-mist-50 border border-sky-100">
                <span className="text-[10px] text-ink-500 block">Emergency Contact</span>
                <span className="font-semibold text-ink-900 truncate block">
                  {modalPatient.profile.emergency_contact || modalPatient.phone || 'Not provided'}
                </span>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-100">
                <span className="font-semibold text-ink-800 block mb-0.5">Allergies:</span>
                <span className="text-ink-700">{modalPatient.profile.allergies || 'None reported'}</span>
              </div>
              <div className="p-3 rounded-xl bg-sky-50/70 border border-sky-100">
                <span className="font-semibold text-ink-800 block mb-0.5">Existing Conditions:</span>
                <span className="text-ink-700">{modalPatient.profile.conditions || 'None reported'}</span>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-ink-800 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-sky-500" />
                <span>Recent Lab Reports ({modalPatient.reports.length})</span>
              </h3>
              {modalPatient.reports.length === 0 ? (
                <p className="text-xs text-ink-500">No lab reports uploaded by patient.</p>
              ) : (
                <div className="space-y-2">
                  {modalPatient.reports.map((rep) => (
                    <div key={rep.id} className="p-3 rounded-xl bg-mist-50 border border-slate-100 text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-ink-900">{rep.file_name}</span>
                        {rep.is_flagged && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                            <AlertCircle className="w-3 h-3" />
                            Flagged
                          </span>
                        )}
                      </div>
                      {rep.summary && <p className="text-[11px] text-ink-600">{rep.summary}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  const id = modalPatient.id;
                  setModalPatient(null);
                  navigate(`/doctor/chats?patient=${id}`);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-btn bg-sky-500 hover:bg-sky-600 text-white text-xs font-semibold cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Open Patient Chat</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DoctorDashboard;
