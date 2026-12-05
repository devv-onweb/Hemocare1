import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  Video,
  Hospital,
  Phone,
  Plus,
  ExternalLink,
  AlertCircle,
  MessageSquare,
  Send,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import axiosClient from '../../api/axiosClient.js';
import { Meeting, Doctor, DoctorMessage } from '../../types/index.js';

export const PatientMeetings: React.FC = () => {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [filterTab, setFilterTab] = useState<'UPCOMING' | 'PAST' | 'ALL'>('UPCOMING');
  const [error, setError] = useState<string | null>(null);

  // Quick Booking State
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [isBookModalOpen, setIsBookModalOpen] = useState<boolean>(false);
  const [selectedDoctorId, setSelectedDoctorId] = useState<string>('');
  const [meetingDate, setMeetingDate] = useState<string>('');
  const [meetingTime, setMeetingTime] = useState<string>('');
  const [meetingMode, setMeetingMode] = useState<string>('VIDEO');
  const [meetingNotes, setMeetingNotes] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  // Appointment Doctor Chat State
  const [chatDoctor, setChatDoctor] = useState<Doctor | null>(null);
  const [chatMessages, setChatMessages] = useState<DoctorMessage[]>([]);
  const [chatInput, setChatInput] = useState<string>('');
  const [sendingChat, setSendingChat] = useState<boolean>(false);

  useEffect(() => {
    fetchMeetings();
    fetchDoctors();
  }, []);

  const loadDoctorChat = async (doctorId: string) => {
    try {
      const res = await axiosClient.get<{ success: boolean; messages: DoctorMessage[] }>(
        `/patient/doctors/${doctorId}/messages`
      );
      if (res.data?.success) setChatMessages(res.data.messages || []);
    } catch {
      setChatMessages([]);
    }
  };

  useEffect(() => {
    if (!chatDoctor) return;
    loadDoctorChat(chatDoctor.id);
    const interval = setInterval(() => loadDoctorChat(chatDoctor.id), 5000);
    return () => clearInterval(interval);
  }, [chatDoctor]);

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatDoctor || !chatInput.trim()) return;
    try {
      setSendingChat(true);
      const text = chatInput.trim();
      setChatInput('');
      const res = await axiosClient.post<{ success: boolean; message: DoctorMessage; reply?: DoctorMessage }>(
        `/patient/doctors/${chatDoctor.id}/messages`,
        { message: text }
      );
      if (res.data?.success) {
        if (res.data.message) setChatMessages((prev) => [...prev, res.data.message]);
        if (res.data.reply) setChatMessages((prev) => [...prev, res.data.reply!]);
      }
    } catch {
      toast.error('Failed to send message.');
    } finally {
      setSendingChat(false);
    }
  };

  const fetchMeetings = async () => {
    try {
      setLoading(true);
      const res = await axiosClient.get<{ success: boolean; meetings: Meeting[] }>('/patient/meetings');
      if (res.data?.success) {
        setMeetings(res.data.meetings || []);
      }
    } catch {
      setError('Unable to fetch consultations schedule.');
    } finally {
      setLoading(false);
    }
  };

  const fetchDoctors = async () => {
    try {
      const res = await axiosClient.get<{ success: boolean; doctors: Doctor[] }>('/patient/doctors');
      if (res.data?.success) {
        setDoctors(res.data.doctors || []);
        if (res.data.doctors.length > 0) {
          setSelectedDoctorId(res.data.doctors[0].id);
        }
      }
    } catch {}
  };

  const now = new Date();
  const filteredMeetings = meetings.filter((m) => {
    const mDate = new Date(m.scheduledAt);
    if (filterTab === 'UPCOMING') return mDate >= now && m.status !== 'CANCELLED';
    if (filterTab === 'PAST') return mDate < now || m.status === 'COMPLETED';
    return true;
  });

  const handleCreateMeeting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDoctorId || !meetingDate || !meetingTime) return;

    try {
      setSubmitting(true);
      const scheduledAt = new Date(`${meetingDate}T${meetingTime}:00`).toISOString();
      const res = await axiosClient.post<{ success: boolean; meeting: Meeting }>(
        '/patient/meetings',
        {
          doctorId: selectedDoctorId,
          scheduledAt,
          mode: meetingMode,
          notes: meetingNotes,
        }
      );

      if (res.data?.success) {
        setIsBookModalOpen(false);
        toast.success('Meeting scheduled');
        fetchMeetings();
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to book consultation.';
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header Banner */}
      <div className="bg-white/80 backdrop-blur-md p-6 sm:p-8 rounded-3xl border border-sky-100 shadow-soft flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-100 text-river-700 text-xs font-medium">
            <Calendar className="w-3.5 h-3.5 text-sky-500" />
            <span>Consultation Schedule</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-heading font-bold text-ink-900">
            Doctor Appointments
          </h1>
          <p className="text-xs text-ink-600 max-w-xl">
            Join video consultations, review appointment notes, or schedule follow-up clinical visits.
          </p>
        </div>

        <button
          onClick={() => {
            const tomorrow = new Date();
            tomorrow.setDate(tomorrow.getDate() + 1);
            setMeetingDate(tomorrow.toISOString().split('T')[0]);
            setMeetingTime('11:00');
            setIsBookModalOpen(true);
          }}
          className="flex items-center gap-1.5 px-4 py-2.5 bg-sky-500 hover:bg-sky-600 text-white rounded-btn text-xs font-semibold shadow-soft hover-lift transition-calm"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Book Consultation</span>
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-100 text-danger text-xs flex items-center justify-between font-medium">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="hover:underline">Dismiss</button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-1.5 p-1 bg-sky-50/80 rounded-full w-fit border border-sky-100">
        {[
          { key: 'UPCOMING', label: 'Upcoming Consults' },
          { key: 'PAST', label: 'Past / Completed' },
          { key: 'ALL', label: 'All' },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilterTab(tab.key as any)}
            className={`px-4 py-1.5 rounded-full text-xs font-medium transition-calm ${
              filterTab === tab.key
                ? 'bg-white text-river-700 shadow-xs font-semibold'
                : 'text-ink-600 hover:text-ink-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Meetings List */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map((n) => (
            <div key={n} className="calm-card p-5 animate-pulse space-y-3">
              <div className="h-4 bg-sky-100 rounded w-1/3"></div>
              <div className="h-3 bg-sky-50 rounded w-1/2"></div>
            </div>
          ))}
        </div>
      ) : filteredMeetings.length === 0 ? (
        <div className="calm-card p-12 text-center text-xs text-ink-500 space-y-2">
          <Calendar className="w-10 h-10 text-sky-200 mx-auto" />
          <h3 className="font-semibold text-ink-800 text-sm">No Consultations Found</h3>
          <p>You have no {filterTab.toLowerCase()} appointments scheduled.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredMeetings.map((meeting) => {
            const mDate = new Date(meeting.scheduledAt);
            const isUpcoming = mDate >= now;

            return (
              <div key={meeting.id} className="calm-card p-5 flex flex-col justify-between space-y-4 hover-lift">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-sky-50 text-river-600 flex items-center justify-center font-heading font-semibold text-xs">
                        {meeting.doctor?.name ? meeting.doctor.name.slice(0, 2).toUpperCase() : 'DR'}
                      </div>
                      <div>
                        <h4 className="font-heading font-semibold text-xs sm:text-sm text-ink-900">
                          Dr. {meeting.doctor?.name || 'Physician'}
                        </h4>
                        <p className="text-[11px] text-river-600 font-medium">
                          {meeting.doctor?.specialty || 'General Care'}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-medium ${
                        meeting.status === 'COMPLETED'
                          ? 'bg-mint-100 text-river-700'
                          : isUpcoming
                          ? 'bg-sky-100 text-river-700'
                          : 'bg-mist-100 text-ink-600'
                      }`}
                    >
                      {meeting.status || 'SCHEDULED'}
                    </span>
                  </div>

                  {/* Details box */}
                  <div className="mt-3.5 p-3 rounded-xl bg-mist-50/70 border border-sky-100/60 space-y-1.5 text-xs text-ink-700">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-sky-500" />
                        {mDate.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })} at{' '}
                        {mDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <span className="font-medium text-sky-700 text-[11px]">{meeting.mode}</span>
                    </div>

                    {meeting.notes && (
                      <p className="text-[11px] text-ink-500 italic pt-1 border-t border-sky-100/50">
                        "{meeting.notes}"
                      </p>
                    )}
                  </div>
                </div>

                <div className="pt-2 space-y-2">
                  {meeting.mode === 'VIDEO' ? (
                    <a
                      href={meeting.joinLink || 'https://meet.google.com/new'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full flex items-center justify-center gap-1.5 py-2 rounded-btn bg-sky-500 hover:bg-sky-600 text-white font-medium text-xs shadow-soft hover-lift transition-calm"
                    >
                      <Video className="w-3.5 h-3.5" />
                      <span>Join Video Consultation</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <div className="text-center text-[11px] text-ink-500 py-1">
                      In-Clinic Visit at {meeting.doctor?.hospital_name || 'Designated Bay'}
                    </div>
                  )}

                  {meeting.doctor && (
                    <button
                      type="button"
                      onClick={() => setChatDoctor(meeting.doctor!)}
                      className="w-full flex items-center justify-center gap-1.5 py-2 rounded-btn bg-white hover:bg-sky-50 text-river-700 border border-sky-200 font-semibold text-xs transition-calm cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Chat with Doctor</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Book Consultation Modal */}
      {isBookModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink-900/40 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-soft-lg border border-sky-100 space-y-4 animate-in zoom-in-95 duration-150 text-xs">
            <div className="flex items-center justify-between border-b border-sky-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-sky-100 text-sky-600 flex items-center justify-center">
                  <Calendar className="w-4 h-4" />
                </div>
                <h3 className="font-heading font-semibold text-sm text-ink-900">Schedule Consultation</h3>
              </div>
              <button
                onClick={() => setIsBookModalOpen(false)}
                className="w-7 h-7 rounded-btn bg-mist-100 text-ink-600 flex items-center justify-center hover:bg-mist-200"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateMeeting} className="space-y-3">
              <div>
                <label className="block text-ink-700 font-medium mb-1">Select Physician *</label>
                <select
                  value={selectedDoctorId}
                  onChange={(e) => setSelectedDoctorId(e.target.value)}
                  required
                  className="w-full p-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
                >
                  {doctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      Dr. {d.name} ({d.specialty})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-ink-700 font-medium mb-1">Date *</label>
                  <input
                    type="date"
                    required
                    value={meetingDate}
                    onChange={(e) => setMeetingDate(e.target.value)}
                    className="w-full p-2 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
                  />
                </div>
                <div>
                  <label className="block text-ink-700 font-medium mb-1">Time *</label>
                  <input
                    type="time"
                    required
                    value={meetingTime}
                    onChange={(e) => setMeetingTime(e.target.value)}
                    className="w-full p-2 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-ink-700 font-medium mb-1">Consultation Mode *</label>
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
                <label className="block text-ink-700 font-medium mb-1">Reason / Notes</label>
                <textarea
                  rows={2}
                  placeholder="Inquire regarding test results or prescription renewal..."
                  value={meetingNotes}
                  onChange={(e) => setMeetingNotes(e.target.value)}
                  className="w-full p-2 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsBookModalOpen(false)}
                  className="w-1/2 py-2 rounded-btn bg-mist-100 text-ink-700 font-medium hover:bg-mist-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-1/2 py-2 rounded-btn bg-sky-500 hover:bg-sky-600 text-white font-semibold shadow-soft hover-lift transition-calm disabled:opacity-50"
                >
                  {submitting ? 'Confirming...' : 'Book'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Direct Doctor Chat Modal */}
      {chatDoctor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink-900/40 backdrop-blur-xs">
          <div role="dialog" aria-modal="true" aria-labelledby="appt-chat-title" className="bg-white rounded-3xl max-w-md w-full shadow-soft-lg border border-sky-100 overflow-hidden flex flex-col max-h-[80vh]">
            <div className="px-5 py-4 border-b border-sky-100 bg-mist-50 flex items-center justify-between">
              <div>
                <h3 id="appt-chat-title" className="font-heading font-semibold text-sm text-ink-900">
                  {chatDoctor.name}
                </h3>
                <p className="text-[11px] text-river-600">{chatDoctor.specialty}</p>
              </div>
              <button
                type="button"
                aria-label="Close chat"
                onClick={() => setChatDoctor(null)}
                className="p-1.5 rounded-btn bg-white text-ink-600 hover:bg-mist-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 p-4 space-y-2.5 overflow-y-auto bg-slate-50/40 min-h-[260px]">
              {chatMessages.length === 0 ? (
                <p className="text-xs text-ink-500 text-center py-10">
                  Start a conversation with {chatDoctor.name} regarding your appointment.
                </p>
              ) : (
                chatMessages.map((m) => (
                  <div key={m.id} className={`flex ${m.sender === 'USER' ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[80%] px-3.5 py-2 rounded-2xl text-xs ${
                        m.sender === 'USER'
                          ? 'bg-sky-500 text-white rounded-br-sm'
                          : 'bg-white border border-sky-100 text-ink-800 rounded-bl-sm'
                      }`}
                    >
                      <p>{m.message}</p>
                      <span className={`block text-[10px] mt-1 ${m.sender === 'USER' ? 'text-sky-100' : 'text-ink-400'}`}>
                        {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleSendChat} className="p-3 border-t border-sky-100 bg-white flex items-center gap-2">
              <input
                type="text"
                aria-label="Message doctor"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Type your message to the doctor..."
                className="flex-1 px-3 py-2 bg-mist-50 border border-sky-100 rounded-btn text-xs focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
              <button
                type="submit"
                disabled={sendingChat || !chatInput.trim()}
                className="px-3.5 py-2 rounded-btn bg-sky-500 hover:bg-sky-600 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default PatientMeetings;
