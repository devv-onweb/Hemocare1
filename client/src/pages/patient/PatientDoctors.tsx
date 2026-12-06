import React, { useState, useEffect, useMemo } from 'react';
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
  Search,
  RefreshCw,
  MapPin,
  Globe2,
  Sparkles,
  ChevronDown,
} from 'lucide-react';
import toast from 'react-hot-toast';
import axiosClient from '../../api/axiosClient.js';
import { Doctor, DoctorMessage } from '../../types/index.js';
import { useAuth } from '../../context/AuthContext.js';
import { MAJOR_CITIES } from '../../data/cities.js';

export const PatientDoctors: React.FC = () => {
  const navigate = useNavigate();
  const { user, refreshProfile } = useAuth();

  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [selectedCity, setSelectedCity] = useState<string>(user?.profile?.city || 'Pune');
  const [currentCity, setCurrentCity] = useState<string>(user?.profile?.city || 'Pune');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Modals & Chat
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [isMeetingModalOpen, setIsMeetingModalOpen] = useState<boolean>(false);
  const [isChatOpen, setIsChatOpen] = useState<boolean>(false);
  const [activeChatDoctor, setActiveChatDoctor] = useState<Doctor | null>(null);
  const [messages, setMessages] = useState<DoctorMessage[]>([]);
  const [messageInput, setMessageInput] = useState<string>('');
  const [statusNotice, setStatusNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Meeting Booking Form
  const [meetingDate, setMeetingDate] = useState<string>('');
  const [meetingTime, setMeetingTime] = useState<string>('');
  const [meetingMode, setMeetingMode] = useState<string>('VIDEO');
  const [meetingNotes, setMeetingNotes] = useState<string>('');
  const [submittingMeeting, setSubmittingMeeting] = useState<boolean>(false);

  useEffect(() => {
    fetchDoctors(selectedCity, false);
  }, [selectedCity]);

  const fetchDoctors = async (city: string, forceLiveRefresh: boolean = false) => {
    try {
      if (forceLiveRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const params: Record<string, string> = {};
      if (city) params.city = city;
      if (forceLiveRefresh) params.refresh = 'true';

      const res = await axiosClient.get<{
        success: boolean;
        city?: string;
        doctors: Doctor[];
        count: number;
      }>('/patient/doctors', { params });

      if (res.data?.success) {
        setDoctors(res.data.doctors || []);
        if (res.data.city) {
          setCurrentCity(res.data.city);
        }
        if (forceLiveRefresh) {
          toast.success(`Refreshed doctors in ${res.data.city || city}`);
        }
      }
    } catch {
      try {
        const res = await axiosClient.get<{ success: boolean; doctors: Doctor[]; city?: string }>(
          '/user/doctors',
          { params: { city } }
        );
        if (res.data?.success) {
          setDoctors(res.data.doctors || []);
          if (res.data.city) setCurrentCity(res.data.city);
        }
      } catch {
        toast.error('Unable to fetch doctors list.');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    fetchDoctors(selectedCity, true);
  };

  const handleSetPreferred = async (doctor: Doctor) => {
    try {
      const res = await axiosClient.post<{ success: boolean; message: string }>(
        `/patient/doctors/${doctor.id}/prefer`,
        {
          name: doctor.name,
          specialty: doctor.specialty,
          hospital_name: doctor.hospital_name || doctor.address,
          phone: doctor.phone,
          city: currentCity,
        }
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
        toast.success(`Assigned ${doctor.name} as primary physician`);
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to update preferred doctor.';
      setStatusNotice({
        type: 'error',
        text: msg,
      });
      toast.error(msg);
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
          doctorName: selectedDoctor.name,
          specialty: selectedDoctor.specialty,
          hospitalName: selectedDoctor.hospital_name || selectedDoctor.address,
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
        toast.success('Consultation meeting scheduled');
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
        `/patient/doctors/${doctor.id}/messages`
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
      const res = await axiosClient.post<{ success: boolean; message: DoctorMessage; reply?: DoctorMessage }>(
        `/patient/doctors/${activeChatDoctor.id}/messages`,
        {
          message: text,
          doctorName: activeChatDoctor.name,
          specialty: activeChatDoctor.specialty,
          hospitalName: activeChatDoctor.hospital_name || activeChatDoctor.address,
        }
      );
      if (res.data?.success) {
        if (res.data.message) {
          setMessages((prev) => [...prev, res.data.message]);
        }
        if (res.data.reply) {
          setMessages((prev) => [...prev, res.data.reply!]);
        }
      }
    } catch {
      toast.error('Failed to send message.');
    }
  };

  // Filtered doctors by search term
  const filteredDoctors = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return doctors;
    return doctors.filter((doc) => {
      const nameMatch = doc.name?.toLowerCase().includes(q);
      const specMatch = doc.specialty?.toLowerCase().includes(q);
      const hospMatch = (doc.hospital_name || doc.address)?.toLowerCase().includes(q);
      return nameMatch || specMatch || hospMatch;
    });
  }, [doctors, searchQuery]);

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
            Doctors in {currentCity}
          </h1>
          <p className="text-xs text-ink-600 max-w-xl">
            Verified specialists, hematologists, and local healthcare clinics near {currentCity}. Book consultations or designate your primary doctor.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => navigate('/patient/meetings')}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-sky-500 hover:bg-sky-600 text-white rounded-btn text-xs font-semibold shadow-soft hover-lift transition-calm"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>My Scheduled Meetings</span>
          </button>
        </div>
      </div>

      {/* Filter and City Switcher Bar */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-sky-100 shadow-soft flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        {/* City Switcher Dropdown */}
        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          <span className="text-xs font-medium text-ink-700 whitespace-nowrap flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-sky-500" />
            Showing doctors in:
          </span>
          <div className="relative inline-block">
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="appearance-none bg-sky-50/70 hover:bg-sky-100/70 text-river-800 text-xs font-semibold pl-3 pr-8 py-2 rounded-btn border border-sky-200 focus:outline-none focus:ring-2 focus:ring-sky-400 cursor-pointer transition-calm"
            >
              {MAJOR_CITIES.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-river-600 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        {/* Search & Refresh Buttons */}
        <div className="flex items-center gap-2 flex-1 md:max-w-md">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-ink-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search by name, specialty, or clinic..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400 transition-calm"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-600 text-xs font-semibold"
              >
                ✕
              </button>
            )}
          </div>

          <button
            onClick={handleRefresh}
            disabled={refreshing || loading}
            title="Refresh doctors live from OpenStreetMap"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-btn bg-mist-100 hover:bg-sky-50 text-river-700 border border-sky-200/70 text-xs font-medium transition-calm disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-sky-600 ${refreshing ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">{refreshing ? 'Updating...' : 'Refresh'}</span>
          </button>
        </div>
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
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="calm-card p-6 animate-pulse space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-sky-100 rounded-2xl"></div>
                <div className="space-y-2 flex-1">
                  <div className="h-4 bg-sky-100 rounded w-2/3"></div>
                  <div className="h-3 bg-sky-50 rounded w-1/2"></div>
                </div>
              </div>
              <div className="space-y-2 pt-2 border-t border-sky-50">
                <div className="h-3 bg-sky-50 rounded w-3/4"></div>
                <div className="h-3 bg-sky-50 rounded w-1/2"></div>
              </div>
              <div className="pt-2 flex gap-2">
                <div className="h-8 bg-sky-100 rounded-btn flex-1"></div>
                <div className="h-8 bg-mist-100 rounded-btn flex-1"></div>
              </div>
            </div>
          ))}
        </div>
      ) : filteredDoctors.length === 0 ? (
        <div className="calm-card p-12 text-center text-xs text-ink-500 space-y-3">
          <Stethoscope className="w-12 h-12 text-sky-200 mx-auto" />
          <h3 className="font-semibold text-ink-800 text-sm">No doctors found nearby</h3>
          <p className="max-w-md mx-auto">
            {searchQuery
              ? `No doctors match "${searchQuery}" in ${currentCity}. Try adjusting your search query.`
              : `No doctors found nearby in ${currentCity}. Try another city from the dropdown.`}
          </p>
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="mt-2 inline-flex items-center gap-1 px-3 py-1.5 rounded-btn bg-sky-50 text-river-700 text-xs font-semibold hover:bg-sky-100 transition-calm"
            >
              Clear Search Filter
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredDoctors.map((doctor) => {
            const isPreferred = doctor.isPreferred;
            const isOSM = doctor.source === 'osm';

            return (
              <div
                key={doctor.id}
                className={`flex flex-col justify-between overflow-hidden rounded-2xl transition-all duration-200 hover:-translate-y-0.5 hover:shadow-soft-lg ${
                  isPreferred
                    ? 'ring-2 ring-sky-400 border border-sky-300 bg-sky-50/20 shadow-soft'
                    : isOSM
                    ? 'bg-white border border-sky-100 shadow-soft'
                    : 'bg-white border border-sky-200/90 shadow-soft'
                }`}
              >
                <div className="p-5 sm:p-6 space-y-4">
                  {/* Doctor Profile Header */}
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-11 h-11 rounded-2xl flex items-center justify-center font-heading font-bold text-xs shrink-0 shadow-soft ${
                          isOSM
                            ? 'bg-gradient-to-tr from-emerald-500 to-teal-600 text-white'
                            : 'bg-gradient-to-tr from-sky-500 to-river-600 text-white'
                        }`}
                      >
                        {doctor.name
                          .replace(/^dr\.?\s*/i, '')
                          .slice(0, 2)
                          .toUpperCase()}
                      </div>
                      <div>
                        <h3 className="font-heading font-semibold text-sm text-ink-900 leading-snug">
                          {doctor.name.startsWith('Dr.') || doctor.name.startsWith('Dr ')
                            ? doctor.name
                            : `Dr. ${doctor.name}`}
                        </h3>
                        <p className="text-xs text-river-600 font-medium mt-0.5">
                          {doctor.specialty}
                        </p>
                        {doctor.qualification && (
                          <span className="text-[10px] text-ink-500 block line-clamp-1 mt-0.5">
                            {doctor.qualification}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Badges: Availability, Preferred or Source */}
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                          doctor.is_available === false
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        }`}
                      >
                        {doctor.is_available === false ? 'Unavailable' : 'Available'}
                      </span>
                      {isPreferred && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-sky-100 text-river-800 border border-sky-200">
                          <Star className="w-3 h-3 fill-sky-500 text-sky-500" />
                          Primary
                        </span>
                      )}
                      {isOSM ? (
                        <span
                          title="Fetched live from OpenStreetMap health registry"
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200"
                        >
                          <Globe2 className="w-2.5 h-2.5" />
                          from OpenStreetMap
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-sky-50 text-sky-700 border border-sky-100">
                          <Sparkles className="w-2.5 h-2.5" />
                          Verified Specialist
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Hospital, Address, Phone Details */}
                  <div className="space-y-1.5 text-xs text-ink-600 pt-3 border-t border-sky-50">
                    <div className="flex items-start gap-2">
                      <Hospital className="w-3.5 h-3.5 text-sky-500 shrink-0 mt-0.5" />
                      <span className="line-clamp-2 leading-relaxed">
                        {doctor.hospital_name || doctor.address || `${currentCity} Medical Clinic`}
                      </span>
                    </div>

                    {doctor.experience_yrs && (
                      <div className="flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                        <span>{doctor.experience_yrs} Years Clinical Practice</span>
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                      <span>{doctor.phone || 'Contact via Consultation Desk'}</span>
                    </div>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="p-3.5 bg-mist-50/70 border-t border-sky-100 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={doctor.is_available === false}
                      onClick={() => handleBookMeeting(doctor)}
                      className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-btn bg-sky-500 hover:bg-sky-600 text-white font-semibold text-xs shadow-soft hover-lift transition-calm disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{doctor.is_available === false ? 'Unavailable' : 'Book Meeting'}</span>
                    </button>
                    <button
                      onClick={() => openDoctorChat(doctor)}
                      className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-btn bg-white hover:bg-sky-50 text-ink-700 border border-sky-200/80 font-medium text-xs transition-calm"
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
                  <p className="text-[11px] text-ink-500">With {selectedDoctor.name}</p>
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
                <label className="block text-ink-700 font-medium mb-1">Consultation Mode *</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { key: 'VIDEO', label: 'Video Call' },
                    { key: 'IN_PERSON', label: 'In Clinic' },
                    { key: 'AUDIO', label: 'Audio Call' },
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
                  placeholder="Describe your symptoms or medical inquiry..."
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
                  <h4 className="font-heading font-semibold text-xs text-ink-900">{activeChatDoctor.name}</h4>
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
                  <p>Send a clinical inquiry directly to {activeChatDoctor.name}.</p>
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
                placeholder="Type your clinical inquiry..."
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                className="flex-1 p-2 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
              <button
                type="submit"
                className="px-3 py-2 bg-sky-500 text-white rounded-btn hover:bg-sky-600 transition-calm"
              >
                Send
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default PatientDoctors;
