import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Stethoscope,
  Star,
  Calendar,
  MessageSquare,
  Phone,
  Hospital,
  Clock,
  CheckCircle2,
  AlertCircle,
  Video,
  Send,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import axiosClient from '../../api/axiosClient.js';
import { Doctor, DoctorMessage } from '../../types/index.js';
import { useAuth } from '../../context/AuthContext.js';

export const PatientDoctors: React.FC = () => {
  const navigate = useNavigate();
  const { refreshProfile } = useAuth();
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [isMeetingModalOpen, setIsMeetingModalOpen] = useState<boolean>(false);
  const [isChatOpen, setIsChatOpen] = useState<boolean>(false);
  const [activeChatDoctor, setActiveChatDoctor] = useState<Doctor | null>(null);
  const [messages, setMessages] = useState<DoctorMessage[]>([]);
  const [messageInput, setMessageInput] = useState<string>('');
  const [statusNotice, setStatusNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Meeting Form
  const [meetingDate, setMeetingDate] = useState<string>('');
  const [meetingTime, setMeetingTime] = useState<string>('');
  const [meetingMode, setMeetingMode] = useState<string>('VIDEO');
  const [meetingNotes, setMeetingNotes] = useState<string>('');
  const [submittingMeeting, setSubmittingMeeting] = useState<boolean>(false);

  useEffect(() => {
    fetchDoctors();
  }, []);

  const fetchDoctors = async () => {
    try {
      setLoading(true);
      const res = await axiosClient.get<{ success: boolean; doctors: Doctor[] }>('/patient/doctors');
      if (res.data?.success) {
        setDoctors(res.data.doctors || []);
      }
    } catch {
      try {
        const res = await axiosClient.get<{ success: boolean; doctors: Doctor[] }>('/user/doctors');
        if (res.data?.success) {
          setDoctors(res.data.doctors || []);
        }
      } catch {}
    } finally {
      setLoading(false);
    }
  };

  const handleSetPreferred = async (doctor: Doctor) => {
    try {
      const res = await axiosClient.post<{ success: boolean; message: string }>(
        `/patient/doctors/${doctor.id}/prefer`
      );
      if (res.data?.success) {
        setStatusNotice({
          type: 'success',
          text: `Dr. ${doctor.name} set as your primary preferred physician.`,
        });
        setDoctors((prev) =>
          prev.map((d) => ({ ...d, isPreferred: d.id === doctor.id }))
        );
        if (refreshProfile) refreshProfile();
      }
    } catch (err: any) {
      setStatusNotice({
        type: 'error',
        text: err.response?.data?.message || 'Failed to update preferred doctor.',
      });
    }
  };

  const handleBookMeeting = (doctor: Doctor) => {
    setSelectedDoctor(doctor);
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    setMeetingDate(tomorrow.toISOString().split('T')[0]);
    setMeetingTime('10:00');
    setMeetingMode('VIDEO');
    setMeetingNotes('');
    setIsMeetingModalOpen(true);
  };

  const submitMeetingBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDoctor || !meetingDate || !meetingTime) return;

    try {
      setSubmittingMeeting(true);
      const scheduledAt = new Date(`${meetingDate}T${meetingTime}:00`).toISOString();
      const res = await axiosClient.post<{ success: boolean; message: string }>(
        '/patient/meetings',
        {
          doctorId: selectedDoctor.id,
          scheduledAt,
          mode: meetingMode,
          notes: meetingNotes,
        }
      );

      if (res.data?.success) {
        setIsMeetingModalOpen(false);
        setStatusNotice({
          type: 'success',
          text: `Consultation appointment with Dr. ${selectedDoctor.name} booked successfully!`,
        });
        toast.success('Meeting scheduled');
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to schedule meeting.';
      setStatusNotice({
        type: 'error',
        text: msg,
      });
      toast.error(msg);
    } finally {
      setSubmittingMeeting(false);
    }
  };

  const openDoctorChat = async (doctor: Doctor) => {
    setActiveChatDoctor(doctor);
    setIsChatOpen(true);
    try {
      const res = await axiosClient.get<{ success: boolean; messages: DoctorMessage[] }>(
        `/user/doctors/${doctor.id}/messages`
      );
      if (res.data?.success) {
        setMessages(res.data.messages || []);
      }
    } catch {
      setMessages([]);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChatDoctor || !messageInput.trim()) return;

    try {
      const text = messageInput.trim();
      setMessageInput('');
      const res = await axiosClient.post<{ success: boolean; message: DoctorMessage }>(
        `/user/doctors/${activeChatDoctor.id}/messages`,
        { message: text }
      );
      if (res.data?.success && res.data.message) {
        setMessages((prev) => [...prev, res.data.message]);
      }
    } catch {}
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header Banner */}
      <div className="bg-white/80 backdrop-blur-md p-6 sm:p-8 rounded-3xl border border-sky-100 shadow-soft flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-100 text-river-700 text-xs font-medium">
            <Stethoscope className="w-3.5 h-3.5 text-sky-500" />
            <span>Physician Network</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-heading font-bold text-ink-900">
            Specialist Doctors & Hematologists
          </h1>
          <p className="text-xs text-ink-600 max-w-xl">
            Book virtual or clinic consultations, send inquiries, or designate your primary consulting doctor.
          </p>
        </div>

        <button
          onClick={() => navigate('/patient/meetings')}
          className="flex items-center gap-1.5 px-4 py-2.5 bg-sky-500 hover:bg-sky-600 text-white rounded-btn text-xs font-semibold shadow-soft hover-lift transition-calm"
        >
          <Calendar className="w-3.5 h-3.5" />
          <span>My Scheduled Meetings</span>
        </button>
      </div>

      {statusNotice && (
        <div
          className={`p-4 rounded-2xl border flex items-center justify-between gap-3 text-xs font-medium ${
            statusNotice.type === 'success'
              ? 'bg-mint-100/80 border-mint-300 text-river-800'
              : 'bg-rose-50 border-rose-200 text-danger'
          }`}
        >
          <div className="flex items-center gap-2">
            {statusNotice.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-river-600" />
            ) : (
              <AlertCircle className="w-4 h-4" />
            )}
            <span>{statusNotice.text}</span>
          </div>
          <button onClick={() => setStatusNotice(null)} className="hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Doctors Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((n) => (
            <div key={n} className="calm-card p-6 animate-pulse space-y-3">
              <div className="w-12 h-12 bg-sky-100 rounded-xl"></div>
              <div className="h-4 bg-sky-100 rounded w-1/2"></div>
              <div className="h-3 bg-sky-50 rounded w-3/4"></div>
            </div>
          ))}
        </div>
      ) : doctors.length === 0 ? (
        <div className="calm-card p-12 text-center text-xs text-ink-500 space-y-2">
          <Stethoscope className="w-10 h-10 text-sky-200 mx-auto" />
          <h3 className="font-semibold text-ink-800 text-sm">No Physicians Listed</h3>
          <p>Verified specialists will appear here shortly.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {doctors.map((doctor) => {
            const isPreferred = doctor.isPreferred;
            return (
              <div
                key={doctor.id}
                className={`calm-card flex flex-col justify-between overflow-hidden hover-lift transition-calm ${
                  isPreferred ? 'ring-2 ring-sky-300 border-sky-300 bg-sky-50/20' : ''
                }`}
              >
                <div className="p-6 space-y-4">
                  {/* Doctor Profile Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-sky-400 to-river-600 text-white font-heading font-semibold text-sm flex items-center justify-center shadow-soft">
                        {doctor.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <h3 className="font-heading font-semibold text-sm text-ink-900 leading-tight">
                          Dr. {doctor.name}
                        </h3>
                        <p className="text-xs text-river-600 font-medium mt-0.5">
                          {doctor.specialty}
                        </p>
                        {doctor.qualification && (
                          <span className="text-[10px] text-ink-500 block">{doctor.qualification}</span>
                        )}
                      </div>
                    </div>

                    {isPreferred && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-sky-100 text-river-700">
                        <Star className="w-3 h-3 fill-sky-500 text-sky-500" />
                        Primary
                      </span>
                    )}
                  </div>

                  {/* Hospital & Experience */}
                  <div className="space-y-1.5 text-xs text-ink-600 pt-2 border-t border-sky-50">
                    <div className="flex items-center gap-2">
                      <Hospital className="w-3.5 h-3.5 text-sky-500" />
                      <span>{doctor.hospital_name}</span>
                    </div>
                    {doctor.experience_yrs && (
                      <div className="flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 text-sky-500" />
                        <span>{doctor.experience_yrs} Years Clinical Practice</span>
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-sky-500" />
                      <span>{doctor.phone}</span>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="p-4 bg-mist-50/70 border-t border-sky-100 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => handleBookMeeting(doctor)}
                      className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-btn bg-sky-500 hover:bg-sky-600 text-white font-medium text-xs shadow-soft hover-lift transition-calm"
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      <span>Book Meeting</span>
                    </button>
                    <button
                      onClick={() => openDoctorChat(doctor)}
                      className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-btn bg-white hover:bg-sky-50 text-ink-700 border border-sky-100 font-medium text-xs transition-calm"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Message</span>
                    </button>
                  </div>

                  {!isPreferred && (
                    <button
                      onClick={() => handleSetPreferred(doctor)}
                      className="w-full flex items-center justify-center gap-1 py-1 text-[11px] font-medium text-river-600 hover:text-river-700 hover:underline transition-calm"
                    >
                      <Star className="w-3 h-3 text-sky-500" />
                      <span>Set as Preferred Doctor</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Book Meeting Modal */}
      {isMeetingModalOpen && selectedDoctor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink-900/40 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-soft-lg border border-sky-100 space-y-5 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-sky-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center">
                  <Calendar className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-heading font-semibold text-sm text-ink-900">Book Doctor Consultation</h3>
                  <p className="text-[11px] text-ink-500">With Dr. {selectedDoctor.name}</p>
                </div>
              </div>
              <button
                onClick={() => setIsMeetingModalOpen(false)}
                className="w-7 h-7 rounded-btn bg-mist-100 text-ink-600 flex items-center justify-center hover:bg-mist-200"
              >
                ✕
              </button>
            </div>

            <form onSubmit={submitMeetingBooking} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-ink-700 font-medium mb-1">Date *</label>
                  <input
                    type="date"
                    required
                    value={meetingDate}
                    onChange={(e) => setMeetingDate(e.target.value)}
                    className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
                  />
                </div>
                <div>
                  <label className="block text-ink-700 font-medium mb-1">Time *</label>
                  <input
                    type="time"
                    required
                    value={meetingTime}
                    onChange={(e) => setMeetingTime(e.target.value)}
                    className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-ink-700 font-medium mb-1">Mode *</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { key: 'VIDEO', label: 'Video Call' },
                    { key: 'IN_PERSON', label: 'In Clinic' },
                    { key: 'AUDIO', label: 'Audio' },
                  ].map((m) => (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => setMeetingMode(m.key)}
                      className={`p-2 rounded-btn border text-xs font-medium transition-calm ${
                        meetingMode === m.key
                          ? 'bg-sky-500 text-white border-sky-500 shadow-soft'
                          : 'bg-mist-50 border-sky-100 text-ink-700'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-ink-700 font-medium mb-1">Symptoms / Reason</label>
                <textarea
                  rows={2}
                  placeholder="Describe your symptoms or medication inquiries..."
                  value={meetingNotes}
                  onChange={(e) => setMeetingNotes(e.target.value)}
                  className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsMeetingModalOpen(false)}
                  className="w-1/2 py-2 rounded-btn bg-mist-100 text-ink-700 font-medium text-xs hover:bg-mist-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingMeeting}
                  className="w-1/2 py-2 rounded-btn bg-sky-500 hover:bg-sky-600 text-white font-semibold text-xs shadow-soft hover-lift transition-calm disabled:opacity-50"
                >
                  {submittingMeeting ? 'Booking...' : 'Confirm Appointment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Doctor Message Drawer */}
      {isChatOpen && activeChatDoctor && (
        <div className="fixed inset-0 z-50 flex justify-end bg-ink-900/30 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white h-full shadow-soft-lg flex flex-col justify-between border-l border-sky-100 animate-in slide-in-from-right duration-200">
            <div className="p-4 border-b border-sky-100 flex items-center justify-between bg-sky-50/50">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-sky-500 text-white flex items-center justify-center font-semibold text-xs">
                  DR
                </div>
                <div>
                  <h4 className="font-heading font-semibold text-xs text-ink-900">Dr. {activeChatDoctor.name}</h4>
                  <p className="text-[11px] text-river-600">{activeChatDoctor.specialty}</p>
                </div>
              </div>
              <button
                onClick={() => setIsChatOpen(false)}
                className="w-7 h-7 rounded-btn bg-mist-100 text-ink-600 flex items-center justify-center hover:bg-mist-200"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              {messages.length === 0 ? (
                <div className="py-16 text-center space-y-1 text-ink-400 text-xs">
                  <MessageSquare className="w-8 h-8 mx-auto text-sky-200" />
                  <p>Send a clinical inquiry directly to Dr. {activeChatDoctor.name}.</p>
                </div>
              ) : (
                messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex flex-col ${m.sender === 'USER' ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[80%] p-3 rounded-2xl text-xs leading-relaxed ${
                        m.sender === 'USER'
                          ? 'bg-sky-500 text-white rounded-br-none shadow-soft'
                          : 'bg-mist-100 text-ink-900 rounded-bl-none'
                      }`}
                    >
                      {m.message}
                    </div>
                    <span className="text-[9px] text-ink-400 mt-1">
                      {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleSendMessage} className="p-3 border-t border-sky-100 flex gap-2">
              <input
                type="text"
                placeholder="Type your message..."
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                className="flex-1 p-2 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
              <button
                type="submit"
                className="p-2 bg-sky-500 text-white rounded-btn hover:bg-sky-600 transition-calm"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default PatientDoctors;
