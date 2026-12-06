import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext.js';
import axiosClient from '../api/axiosClient.js';
import { Sparkles, Send, X, Bot, HelpCircle } from 'lucide-react';

export interface ChatMessage {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  suggestions?: string[];
  emergency?: boolean;
  ml_used?: boolean;
  ml_confidence?: number | null;
  timestamp: string;
}

export const ChatbotWidget: React.FC = () => {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [inputMsg, setInputMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const role = user?.role || 'PATIENT';

  const getInitialSuggestions = (): string[] => {
    return [
      'Explain my lab report',
      'Food recommendations for anemia',
      'When is my next appointment?',
      'Is my BMI in healthy range?',
    ];
  };

  useEffect(() => {
    const welcomeMsg: ChatMessage = {
      id: 'welcome-1',
      sender: 'bot',
      text: `Hello ${user?.name || 'there'}! 👋 I am your Hemocare Health Assistant. How may I support your wellness today?`,
      suggestions: getInitialSuggestions(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setMessages([welcomeMsg]);
  }, [user]);

  useEffect(() => {
    if (isOpen) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const sendMessage = async (textToSend?: string) => {
    const query = (textToSend || inputMsg).trim();
    if (!query || loading) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMessage]);
    if (!textToSend) setInputMsg('');
    setLoading(true);

    try {
      const response = await axiosClient.post('/chatbot/message', {
        message: query,
        role,
      });

      const resData = response.data;
      const botMessage: ChatMessage = {
        id: `bot-${Date.now()}`,
        sender: 'bot',
        text: resData.reply || 'I have processed your query.',
        suggestions: resData.suggestions || [],
        emergency: resData.emergencyRedirect || false,
        ml_used: Boolean(resData.ml_used),
        ml_confidence: typeof resData.ml_confidence === 'number' ? resData.ml_confidence : null,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, botMessage]);
    } catch (err: any) {
      const errorMessage: ChatMessage = {
        id: `bot-err-${Date.now()}`,
        sender: 'bot',
        text: 'Sorry, I encountered a temporary connection issue. Please try again.',
        suggestions: getInitialSuggestions(),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {/* Floating Toggle Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="group relative flex items-center justify-center w-12 h-12 bg-sky-500 hover:bg-sky-600 text-white rounded-full shadow-soft-lg hover-lift transition-calm focus:outline-none"
          title="Open Health Assistant"
        >
          <Sparkles className="w-5 h-5 text-white" />
        </button>
      )}

      {/* Floating Chat Modal Box */}
      {isOpen && (
        <div className="flex flex-col w-88 max-w-[92vw] h-[480px] max-h-[80vh] bg-white rounded-3xl shadow-soft-lg border border-sky-100 overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-150">
          {/* Header Bar */}
          <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-sky-500 to-river-600 text-white shadow-xs">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <div>
                <h3 className="text-xs font-heading font-semibold leading-tight">Health Assistant</h3>
                <div className="flex items-center gap-1 text-[10px] text-sky-100">
                  <span className="w-1.5 h-1.5 rounded-full bg-mint-300"></span>
                  <span>AI Wellness Guide</span>
                </div>
              </div>
            </div>

            <button
              onClick={() => setIsOpen(false)}
              className="p-1 rounded-btn hover:bg-white/20 text-white transition-calm"
              title="Close chat"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages Area */}
          <div className="flex-1 p-3.5 overflow-y-auto space-y-3 bg-gradient-to-b from-sky-50/30 to-white text-xs">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                    msg.sender === 'user'
                      ? 'bg-sky-500 text-white rounded-br-xs shadow-soft'
                      : msg.emergency
                      ? 'bg-rose-50 text-danger border border-rose-200 rounded-bl-xs'
                      : 'bg-mist-100 text-ink-900 border border-sky-100/60 rounded-bl-xs'
                  }`}
                >
                  {msg.text}
                </div>

                {msg.sender === 'bot' && msg.ml_used && msg.ml_confidence !== null && msg.ml_confidence !== undefined && (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sky-50 border border-sky-100 text-[11px] font-medium text-river-700 mt-1">
                    <span>🤖 ML Prediction · {Math.round(msg.ml_confidence * 100)}% confidence</span>
                  </div>
                )}

                <span className="text-[9px] text-ink-400 mt-0.5 px-1">
                  {msg.timestamp}
                </span>

                {/* Suggestions */}
                {msg.sender === 'bot' && msg.suggestions && msg.suggestions.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-1.5 max-w-[95%]">
                    {msg.suggestions.map((sug, i) => (
                      <button
                        key={i}
                        onClick={() => sendMessage(sug)}
                        disabled={loading}
                        className="text-[11px] px-2.5 py-0.5 bg-white hover:bg-sky-50 text-river-700 border border-sky-100 rounded-full transition-calm shadow-xs disabled:opacity-50 text-left"
                      >
                        {sug}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-1.5 text-ink-400 text-[11px] p-2">
                <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-bounce"></span>
                <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-bounce [animation-delay:-0.15s]"></span>
                <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-bounce [animation-delay:-0.3s]"></span>
                <span>Evaluating wellness telemetry...</span>
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          {/* Footer Input Area */}
          <div className="p-2.5 bg-white border-t border-sky-100 flex items-center gap-1.5">
            <input
              type="text"
              value={inputMsg}
              onChange={(e) => setInputMsg(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask anything..."
              disabled={loading}
              className="flex-1 px-3 py-1.5 text-xs bg-mist-50 text-ink-900 rounded-full border border-sky-100 focus:outline-none focus:ring-2 focus:ring-sky-400 placeholder:text-ink-400"
            />
            <button
              onClick={() => sendMessage()}
              disabled={loading || !inputMsg.trim()}
              className="p-2 bg-sky-500 hover:bg-sky-600 disabled:bg-mist-200 text-white rounded-full transition-calm shadow-xs"
              title="Send"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ChatbotWidget;
