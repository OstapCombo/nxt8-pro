import { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export function ChatBot() {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: 'assistant', content: 'Hi! I\'m Steve — your AI assistant on NXT8. Click and hold the button to talk.' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sessionId] = useState(() => crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2));
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (isOpen) inputRef.current?.focus();
  }, [isOpen]);

  const token = localStorage.getItem('nxt_token');

  const sendMessage = async (e) => {
    e?.preventDefault();
    if (!input.trim() || loading) return;
    const text = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: text }]);
    setLoading(true);

    try {
      const { data } = await axios.post(`${API}/chat`, {
        message: text, agent: 'zeus', session_id: sessionId
      }, { headers: { Authorization: `Bearer ${token}` }, withCredentials: true });
      setMessages(prev => [...prev, { role: 'assistant', content: data.response }]);
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Connection error. Please try again.' }]);
    }
    setLoading(false);
  };

  const playTTS = async (text) => {
    try {
      const resp = await axios.post(`${API}/tts`, { text }, {
        headers: { Authorization: `Bearer ${token}` },
        withCredentials: true,
        responseType: 'blob'
      });
      const url = URL.createObjectURL(resp.data);
      const audio = new Audio(url);
      audio.play();
    } catch {
      console.error('TTS failed');
    }
  };

  if (!isOpen) {
    return (
      <button
        data-testid="chat-toggle-button"
        onClick={() => setIsOpen(true)}
        className="fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-[9999] flex items-center gap-2 lg:gap-3 px-4 lg:px-5 py-2.5 lg:py-3 rounded-full shadow-2xl transition-all hover:scale-105 btn-glow"
        style={{ background: '#141414', border: '1px solid #222' }}
      >
        <div className="w-3 h-3 rounded-full bg-[#22c55e] live-dot"></div>
        <span className="text-xs lg:text-sm mono text-white">ZEUS_AI</span>
        <span className="text-[10px] lg:text-xs text-[#555] mono hidden sm:inline">ready</span>
      </button>
    );
  }

  return (
    <div
      data-testid="chat-panel"
      className="fixed inset-0 lg:inset-auto lg:bottom-6 lg:right-6 z-[9999] flex flex-col lg:rounded-lg shadow-2xl overflow-hidden"
      style={{ width: '100%', height: '100%', maxWidth: '100%', maxHeight: '100%', background: '#0d0d0d', border: 'none' }}
    >
      <style>{`
        @media (min-width: 1024px) {
          [data-testid="chat-panel"] {
            width: 380px !important;
            height: 500px !important;
            max-width: 380px !important;
            max-height: 500px !important;
            border: 1px solid #222 !important;
          }
        }
      `}</style>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#1a1a1a]">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-[#22c55e] live-dot"></div>
          <span className="text-sm mono text-white font-medium">ZEUS_AI</span>
          <span className="text-xs text-[#555] mono">ready</span>
        </div>
        <button
          data-testid="chat-close-button"
          onClick={() => setIsOpen(false)}
          className="text-[#555] hover:text-white text-lg mono transition-colors"
        >
          ✕
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.map((msg, i) => (
          <div
            key={i}
            data-testid={`chat-message-${i}`}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] px-3 py-2 rounded-lg text-sm ${
                msg.role === 'user'
                  ? 'bg-[#22c55e] text-black'
                  : 'bg-[#1a1a1a] text-[#ccc]'
              }`}
            >
              {msg.content}
              {msg.role === 'assistant' && i > 0 && (
                <button
                  onClick={() => playTTS(msg.content)}
                  className="block mt-1 text-[10px] text-[#555] hover:text-[#22c55e] mono transition-colors"
                >
                &#9654; play audio
                </button>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="px-3 py-2 rounded-lg bg-[#1a1a1a] text-[#555] text-sm mono">
              <span className="pulse-glow">...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form onSubmit={sendMessage} className="p-3 border-t border-[#1a1a1a]">
        <div className="flex gap-2">
          <input
            ref={inputRef}
            data-testid="chat-input"
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder="Message Zeus..."
            className="flex-1 px-3 py-2.5 rounded-md text-sm bg-[#1a1a1a] border border-[#222] text-white placeholder:text-[#333] focus:border-[#22c55e] focus:outline-none transition-colors"
          />
          <button
            data-testid="chat-send-button"
            type="submit"
            disabled={loading || !input.trim()}
            className="px-4 py-2.5 rounded-md text-sm mono font-medium text-black disabled:opacity-30 transition-all btn-glow"
            style={{ background: '#22c55e' }}
          >
            ›
          </button>
        </div>
      </form>
    </div>
  );
}
