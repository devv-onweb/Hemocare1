import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext.js';
import axiosClient from '../../api/axiosClient.js';
import {
  Sparkles,
  Send,
  Loader2,
  User,
  FileText,
  Heart,
  Stethoscope,
  Activity,
  RotateCcw,
  Bot,
} from 'lucide-react';

export interface ChatMessageItem {
  id: string;
  sender: 'user' | 'assistant';
  content: string;
  createdAt?: string;
  suggestions?: string[];
  emergency?: boolean;
  ml_used?: boolean;
  ml_confidence?: number | null;
}

const QUICK_PROMPTS = [
  { label: 'Explain my latest report', icon: FileText },
  { label: 'What should I eat for low hemoglobin?', icon: Heart },
  { label: 'When is my next doctor meeting?', icon: Stethoscope },
  { label: 'Is my BMI healthy?', icon: Activity },
];

export const PatientChatbot: React.FC = () => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [inputMsg, setInputMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingHistory, setIsFetchingHistory] = useState(true);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchHistory();
  }, [user]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const fetchHistory = async () => {
    setIsFetchingHistory(true);
    try {
      const res = await axiosClient.get<{ success: boolean; data: any[] }>('/chatbot/history');
      if (res.data && res.data.success && Array.isArray(res.data.data) && res.data.data.length > 0) {
        const formatted: ChatMessageItem[] = res.data.data.map((m) => ({
          id: m.id,
          sender: m.role === 'assistant' ? 'assistant' : 'user',
          content: m.content,
          createdAt: m.createdAt,
        }));
        setMessages(formatted);
      } else {
        setMessages([
          {
            id: 'welcome-init',
            sender: 'assistant',
            content: `Hello ${user?.profile?.full_name || user?.name || 'there'}! 👋 I am your personal **Health Assistant**.\n\nI can help you understand your lab reports, give hemoglobin nutrition tips, review your BMI, or check doctor appointments. What would you like to know today?`,
            createdAt: new Date().toISOString(),
            suggestions: QUICK_PROMPTS.map((q) => q.label),
          },
        ]);
      }
    } catch {
      setMessages([
        {
          id: 'welcome-offline',
          sender: 'assistant',
          content: `Hello ${user?.profile?.full_name || user?.name || 'there'}! 👋 I am your personal **Health Assistant**.\n\nAsk me anything about your wellness, medications, or reports!`,
          createdAt: new Date().toISOString(),
          suggestions: QUICK_PROMPTS.map((q) => q.label),
        },
      ]);
    } finally {
      setIsFetchingHistory(false);
    }
  };

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || inputMsg).trim();
    if (!text || isLoading) return;

    const userMessage: ChatMessageItem = {
      id: `user-${Date.now()}`,
      sender: 'user',
      content: text,
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    if (!textToSend) setInputMsg('');
    setIsLoading(true);

    try {
      const res = await axiosClient.post('/chatbot/message', {
        message: text,
      });

      const data = res.data;
      const botMessage: ChatMessageItem = {
        id: `assistant-${Date.now()}`,
        sender: 'assistant',
        content: data.reply || 'I have analyzed your request.',
        suggestions: data.suggestions || [],
        emergency: data.emergencyRedirect || false,
        ml_used: Boolean(data.ml_used),
        ml_confidence: typeof data.ml_confidence === 'number' ? data.ml_confidence : null,
        createdAt: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, botMessage]);
    } catch (err: any) {
      const botError: ChatMessageItem = {
        id: `err-${Date.now()}`,
        sender: 'assistant',
        content: 'I encountered a brief connection issue. Please check your network or ask again.',
        suggestions: QUICK_PROMPTS.map((q) => q.label),
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, botError]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header Banner */}
      <div className="bg-white/80 backdrop-blur-md p-6 sm:p-8 rounded-3xl border border-sky-100 shadow-soft flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-sky-400 to-river-600 flex items-center justify-center text-white shadow-soft">
            <Sparkles className="w-6 h-6 text-sky-100" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-heading font-bold text-ink-900">
                Health Assistant
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-mint-100 text-river-800">
                AI Active
              </span>
            </div>
            <p className="text-xs text-ink-600">
              Personalized health guidance, report summaries, and nutrition support.
            </p>
          </div>
        </div>

        <button
          onClick={fetchHistory}
          className="px-3.5 py-1.5 rounded-full bg-mist-100 hover:bg-mist-200 text-xs font-medium text-ink-600 flex items-center gap-1.5 transition-calm"
        >
          <RotateCcw className="w-3.5 h-3.5 text-sky-500" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Main Chat Container */}
      <div className="calm-card flex flex-col h-[600px] max-h-[72vh] overflow-hidden">
        {/* Chat Messages Viewport */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {isFetchingHistory ? (
            <div className="h-full flex flex-col items-center justify-center text-ink-400 gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-sky-500" />
              <span className="text-xs font-medium">Connecting to Health Assistant...</span>
            </div>
          ) : (
            <>
              {messages.map((m) => {
                const isUser = m.sender === 'user';
                return (
                  <div
                    key={m.id}
                    className={`flex items-start gap-2.5 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
                  >
                    {/* Avatar */}
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-xs ${
                        isUser
                          ? 'bg-sky-500 text-white shadow-xs'
                          : 'bg-gradient-to-tr from-sky-400 to-river-600 text-white shadow-xs'
                      }`}
                    >
                      {isUser ? <User className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
                    </div>

                    {/* Bubble */}
                    <div className={`max-w-[82%] sm:max-w-[75%] space-y-1.5`}>
                      <div
                        className={`p-4 rounded-2xl text-xs sm:text-sm font-normal leading-relaxed whitespace-pre-wrap ${
                          isUser
                            ? 'bg-sky-500 text-white rounded-tr-xs shadow-soft'
                            : m.emergency
                            ? 'bg-rose-50 text-danger border border-rose-200 rounded-tl-xs'
                            : 'bg-mist-100 text-ink-900 rounded-tl-xs border border-sky-100/60'
                        }`}
                      >
                        {m.content}
                      </div>

                      {!isUser && m.ml_used && m.ml_confidence !== null && m.ml_confidence !== undefined && (
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sky-50 border border-sky-100 text-[11px] font-medium text-river-700">
                          <span>🤖 ML Prediction · {Math.round(m.ml_confidence * 100)}% confidence</span>
                        </div>
                      )}

                      {/* Timestamp */}
                      <div
                        className={`text-[10px] text-ink-400 px-1 ${
                          isUser ? 'text-right' : 'text-left'
                        }`}
                      >
                        {m.createdAt
                          ? new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                          : 'Just now'}
                      </div>

                      {/* Suggestions */}
                      {m.suggestions && m.suggestions.length > 0 && !isUser && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {m.suggestions.map((sug, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => handleSend(sug)}
                              className="px-3 py-1 rounded-full bg-white hover:bg-sky-50 text-river-700 hover:text-river-800 border border-sky-100 text-xs font-medium transition-calm shadow-xs text-left cursor-pointer"
                            >
                              {sug}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {isLoading && (
                <div className="flex items-start gap-2.5">
                  <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-sky-400 to-river-600 text-white flex items-center justify-center shrink-0">
                    <Sparkles className="w-3.5 h-3.5" />
                  </div>
                  <div className="p-3 rounded-2xl rounded-tl-xs bg-mist-100 text-ink-500 border border-sky-100/60 flex items-center gap-2 text-xs">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-500" />
                    <span>Health Assistant is thinking...</span>
                  </div>
                </div>
              )}

              <div ref={chatEndRef} />
            </>
          )}
        </div>

        {/* Quick Prompts Bar */}
        <div className="px-4 py-2 bg-sky-50/50 border-t border-sky-100 flex items-center gap-2 overflow-x-auto scrollbar-none">
          <span className="text-[11px] font-semibold text-ink-500 shrink-0">
            Quick Topics:
          </span>
          {QUICK_PROMPTS.map((q, idx) => {
            const Icon = q.icon;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleSend(q.label)}
                disabled={isLoading}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-sky-100 text-xs font-medium text-river-700 hover:bg-sky-50 transition-calm shrink-0 cursor-pointer shadow-xs"
              >
                <Icon className="w-3 h-3 text-sky-500" />
                <span>{q.label}</span>
              </button>
            );
          })}
        </div>

        {/* Input Bar Fixed at Bottom */}
        <div className="p-3.5 bg-white border-t border-sky-100">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2"
          >
            <input
              ref={inputRef}
              type="text"
              value={inputMsg}
              onChange={(e) => setInputMsg(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask anything regarding your lab results, diet, or doctor visits..."
              disabled={isLoading}
              className="flex-1 px-4 py-2.5 bg-mist-50 border border-sky-100 rounded-full text-xs sm:text-sm text-ink-900 placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:bg-white transition-calm"
            />
            <button
              type="submit"
              disabled={isLoading || !inputMsg.trim()}
              className="p-2.5 bg-sky-500 hover:bg-sky-600 text-white rounded-full shadow-soft hover-lift transition-calm disabled:opacity-40 cursor-pointer shrink-0"
              title="Send"
            >
              {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default PatientChatbot;
