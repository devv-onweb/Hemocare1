import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MessageSquare, Send, User } from 'lucide-react';
import toast from 'react-hot-toast';
import axiosClient from '../../api/axiosClient.js';
import { DoctorMessage, formatBloodGroup } from '../../types/index.js';

interface ChatThreadPatient {
  id: string;
  name: string;
  email: string;
  blood_group?: string;
  unreadMessages: number;
  lastMessage?: { message: string; created_at: string; sender: string } | null;
}

export const DoctorChats: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialPatientId = searchParams.get('patient') || '';

  const [patients, setPatients] = useState<ChatThreadPatient[]>([]);
  const [activePatientId, setActivePatientId] = useState<string>(initialPatientId);
  const [messages, setMessages] = useState<DoctorMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  const loadThreads = async () => {
    try {
      const res = await axiosClient.get<{ success: boolean; patients: ChatThreadPatient[] }>('/doctor/patients');
      if (res.data?.success) {
        const list = res.data.patients || [];
        setPatients(list);
        if (!activePatientId && list.length > 0) {
          setActivePatientId(list[0].id);
        }
      }
    } catch {
      // silent
    }
  };

  const loadMessages = async (pid: string) => {
    if (!pid) return;
    try {
      const res = await axiosClient.get<{ success: boolean; messages: DoctorMessage[] }>(`/doctor/chats/${pid}`);
      if (res.data?.success) {
        setMessages(res.data.messages || []);
      }
    } catch {
      setMessages([]);
    }
  };

  useEffect(() => {
    loadThreads();
  }, []);

  useEffect(() => {
    if (!activePatientId) return;
    loadMessages(activePatientId);
    const interval = setInterval(() => loadMessages(activePatientId), 5000);
    return () => clearInterval(interval);
  }, [activePatientId]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePatientId || !input.trim()) return;
    try {
      setSending(true);
      const text = input.trim();
      setInput('');
      const res = await axiosClient.post<{ success: boolean; message: DoctorMessage }>(
        `/doctor/chats/${activePatientId}`,
        { message: text }
      );
      if (res.data?.success && res.data.message) {
        setMessages((prev) => [...prev, res.data.message]);
        loadThreads();
      }
    } catch {
      toast.error('Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  const activePatient = patients.find((p) => p.id === activePatientId);

  return (
    <div className="max-w-6xl mx-auto space-y-4">
      <div className="bg-white rounded-3xl border border-sky-100 p-5 shadow-soft">
        <h1 className="text-xl font-heading font-bold text-ink-900 flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-sky-500" />
          <span>Patient Consultation Chats</span>
        </h1>
        <p className="text-xs text-ink-600 mt-0.5">
          Direct two-way clinical messaging with patients who booked appointments or sent inquiries.
        </p>
      </div>

      <div className="bg-white rounded-3xl border border-sky-100 shadow-soft grid grid-cols-1 md:grid-cols-12 min-h-[480px] overflow-hidden">
        {/* Left Thread List */}
        <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-sky-100 p-3 space-y-1.5 overflow-y-auto max-h-[520px]">
          {patients.length === 0 ? (
            <div className="p-6 text-center text-xs text-ink-500">
              No patient chats yet. When a patient books you or messages you, they appear here.
            </div>
          ) : (
            patients.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setActivePatientId(p.id);
                  setSearchParams({ patient: p.id });
                }}
                className={`w-full text-left p-3 rounded-2xl transition-calm flex items-start justify-between gap-2 cursor-pointer ${
                  activePatientId === p.id ? 'bg-sky-50 border border-sky-200' : 'hover:bg-mist-50'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-ink-900 truncate">{p.name}</div>
                  <div className="text-[11px] text-ink-500 truncate">
                    {p.lastMessage?.message || `${formatBloodGroup(p.blood_group)} • Ready to chat`}
                  </div>
                </div>
                {p.unreadMessages > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-bold">
                    {p.unreadMessages}
                  </span>
                )}
              </button>
            ))
          )}
        </div>

        {/* Right Chat Box */}
        <div className="md:col-span-8 flex flex-col justify-between">
          <div className="px-5 py-3.5 border-b border-sky-100 bg-mist-50/70 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-sky-100 text-river-700 flex items-center justify-center">
              <User className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-ink-900">
                {activePatient ? activePatient.name : 'Select a patient'}
              </div>
              {activePatient && (
                <div className="text-[11px] text-ink-500">
                  {formatBloodGroup(activePatient.blood_group)} • {activePatient.email}
                </div>
              )}
            </div>
          </div>

          <div className="flex-1 p-5 space-y-3 overflow-y-auto max-h-[360px] bg-slate-50/40">
            {!activePatientId ? (
              <p className="text-xs text-ink-500 text-center py-12">Choose a patient on the left to start chatting.</p>
            ) : messages.length === 0 ? (
              <p className="text-xs text-ink-500 text-center py-12">
                No messages yet with this patient. Send a greeting or clinical guidance below.
              </p>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.sender === 'DOCTOR' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[78%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed ${
                      m.sender === 'DOCTOR'
                        ? 'bg-sky-500 text-white rounded-br-sm'
                        : 'bg-white border border-sky-100 text-ink-800 rounded-bl-sm'
                    }`}
                  >
                    <p>{m.message}</p>
                    <span
                      className={`block text-[10px] mt-1 ${
                        m.sender === 'DOCTOR' ? 'text-sky-100' : 'text-ink-400'
                      }`}
                    >
                      {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleSend} className="p-3.5 border-t border-sky-100 bg-white flex items-center gap-2">
            <input
              type="text"
              aria-label="Reply to patient"
              disabled={!activePatientId || sending}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={activePatientId ? 'Write clinical guidance or reply...' : 'Select a patient first'}
              className="flex-1 px-3.5 py-2.5 bg-mist-50 border border-sky-100 rounded-btn text-xs text-ink-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
            />
            <button
              type="submit"
              disabled={!activePatientId || sending || !input.trim()}
              className="px-4 py-2.5 rounded-btn bg-sky-500 hover:bg-sky-600 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default DoctorChats;
