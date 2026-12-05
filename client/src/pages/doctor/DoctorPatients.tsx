import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Search, MessageSquare, FileText, X, AlertCircle, Eye } from 'lucide-react';
import toast from 'react-hot-toast';
import axiosClient from '../../api/axiosClient.js';
import { formatBloodGroup } from '../../types/index.js';

interface DoctorPatientItem {
  id: string;
  name: string;
  email: string;
  phone?: string;
  blood_group?: string;
  city?: string;
  appointmentsCount: number;
  unreadMessages: number;
  latestAppointment?: { scheduledAt: string; status: string; mode: string } | null;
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

export const DoctorPatients: React.FC = () => {
  const navigate = useNavigate();
  const [patients, setPatients] = useState<DoctorPatientItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedPatient, setSelectedPatient] = useState<DoctorPatientItem | null>(null);

  useEffect(() => {
    const loadPatients = async () => {
      try {
        setLoading(true);
        const res = await axiosClient.get<{ success: boolean; patients: DoctorPatientItem[] }>('/doctor/patients');
        if (res.data?.success) setPatients(res.data.patients || []);
      } catch {
        toast.error('Unable to load patient list.');
      } finally {
        setLoading(false);
      }
    };
    loadPatients();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedPatient(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const filtered = patients.filter((p) => {
    const q = search.toLowerCase().trim();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.email.toLowerCase().includes(q) ||
      (p.city || '').toLowerCase().includes(q) ||
      formatBloodGroup(p.blood_group).toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="bg-white rounded-3xl border border-sky-100 p-6 shadow-soft flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-50 text-river-700 text-xs font-medium mb-1">
            <Users className="w-3.5 h-3.5 text-sky-500" />
            <span>Patient Directory</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-heading font-bold text-ink-900">
            My Patients ({patients.length})
          </h1>
          <p className="text-xs text-ink-600">
            View clinical profiles, allergies, BMI, uploaded CBC reports, and open patient chats.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-ink-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            aria-label="Search patients"
            placeholder="Search name, city, blood group..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
          />
        </div>
      </div>

      <section aria-labelledby="doctor-patients-heading" className="bg-white rounded-2xl border border-sky-100 p-5 shadow-soft">
        <h2 id="doctor-patients-heading" className="sr-only">
          Patients List
        </h2>
        {loading ? (
          <p className="text-xs text-ink-500 py-6 text-center">Loading patients...</p>
        ) : filtered.length === 0 ? (
          <p className="text-xs text-ink-500 py-8 text-center">
            No patients have booked an appointment or sent a message yet.
          </p>
        ) : (
          <div tabIndex={0} role="region" aria-labelledby="doctor-patients-heading" className="overflow-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-mist-50 border-b border-sky-100 text-ink-600">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Patient</th>
                  <th className="py-2.5 px-3 font-semibold">Blood Group</th>
                  <th className="py-2.5 px-3 font-semibold">BMI</th>
                  <th className="py-2.5 px-3 font-semibold">Reports</th>
                  <th className="py-2.5 px-3 font-semibold">Visits</th>
                  <th className="py-2.5 px-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-sky-50/40">
                    <th scope="row" className="py-3 px-3 font-medium text-ink-900">
                      <div>{p.name}</div>
                      <div className="text-[11px] font-normal text-ink-500">{p.email}</div>
                    </th>
                    <td className="py-3 px-3 font-semibold text-rose-600">{formatBloodGroup(p.blood_group)}</td>
                    <td className="py-3 px-3">{p.profile.bmi ? `${p.profile.bmi}` : '--'}</td>
                    <td className="py-3 px-3">{p.reports.length}</td>
                    <td className="py-3 px-3">{p.appointmentsCount}</td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedPatient(p)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-btn bg-sky-50 hover:bg-sky-100 text-river-700 border border-sky-200 text-[11px] font-semibold cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View Details</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate(`/doctor/chats?patient=${p.id}`)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-btn bg-sky-500 hover:bg-sky-600 text-white text-[11px] font-semibold cursor-pointer"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>Chat</span>
                          {p.unreadMessages > 0 && (
                            <span className="px-1.5 py-0.2 rounded-full bg-rose-500 text-white text-[10px]">
                              {p.unreadMessages}
                            </span>
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Patient Detail Modal */}
      {selectedPatient && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="doc-patient-detail-title"
            className="bg-white rounded-3xl border border-sky-100 shadow-2xl max-w-xl w-full p-6 space-y-4 max-h-[85vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h2 id="doc-patient-detail-title" className="text-lg font-heading font-bold text-ink-900">
                  {selectedPatient.name}
                </h2>
                <p className="text-xs text-ink-500">
                  {formatBloodGroup(selectedPatient.blood_group)} • {selectedPatient.city || 'Pune'} • {selectedPatient.phone || selectedPatient.email}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setSelectedPatient(null)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-ink-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-mist-50 border border-sky-100">
                <span className="text-[10px] text-ink-500 block">Gender / DOB</span>
                <span className="font-semibold text-ink-900">
                  {selectedPatient.profile.gender || '--'} / {selectedPatient.profile.dob || '--'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-mist-50 border border-sky-100">
                <span className="text-[10px] text-ink-500 block">BMI</span>
                <span className="font-semibold text-river-700">{selectedPatient.profile.bmi ?? '--'} kg/m²</span>
              </div>
              <div className="p-3 rounded-xl bg-mist-50 border border-sky-100">
                <span className="text-[10px] text-ink-500 block">Emergency Contact</span>
                <span className="font-semibold text-ink-900 truncate block">
                  {selectedPatient.profile.emergency_contact || 'Not set'}
                </span>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-100">
                <span className="font-semibold text-ink-800 block">Allergies:</span>
                <span className="text-ink-700">{selectedPatient.profile.allergies || 'None reported'}</span>
              </div>
              <div className="p-3 rounded-xl bg-sky-50/70 border border-sky-100">
                <span className="font-semibold text-ink-800 block">Existing Conditions:</span>
                <span className="text-ink-700">{selectedPatient.profile.conditions || 'None reported'}</span>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-ink-800 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-sky-500" />
                <span>Uploaded Lab Reports ({selectedPatient.reports.length})</span>
              </h3>
              {selectedPatient.reports.length === 0 ? (
                <p className="text-xs text-ink-500">No reports uploaded.</p>
              ) : (
                selectedPatient.reports.map((rep) => (
                  <div key={rep.id} className="p-3 rounded-xl bg-mist-50 border border-slate-100 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-ink-900">{rep.file_name}</span>
                      {rep.is_flagged && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full">
                          <AlertCircle className="w-3 h-3" />
                          Flagged
                        </span>
                      )}
                    </div>
                    {rep.summary && <p className="text-[11px] text-ink-600">{rep.summary}</p>}
                  </div>
                ))
              )}
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  const id = selectedPatient.id;
                  setSelectedPatient(null);
                  navigate(`/doctor/chats?patient=${id}`);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-btn bg-sky-500 hover:bg-sky-600 text-white text-xs font-semibold cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Chat with Patient</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DoctorPatients;
