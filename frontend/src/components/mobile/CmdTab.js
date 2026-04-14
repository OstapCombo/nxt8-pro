import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { AGENTS, API } from './constants';

export function CmdTab({ user }) {
  const [selectedAgent, setSelectedAgent] = useState('zeus');
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sessionId] = useState(() => Math.random().toString(36).slice(2));
  const [isRecording, setIsRecording] = useState(false);
  const [playingIdx, setPlayingIdx] = useState(null);
  const messagesEndRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const token = localStorage.getItem('nxt_token');
  const agent = AGENTS.find(a => a.id === selectedAgent) || AGENTS[0];

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  useEffect(() => {
    setMessages([{ role: 'assistant', content: `Hi! I'm ${agent.name} — ${agent.title}. How can I help?` }]);
  }, [selectedAgent]); // eslint-disable-line react-hooks/exhaustive-deps

  const sendMessage = async (textOverride) => {
    const text = (textOverride || input).trim();
    if (!text || loading) return;
    if (!textOverride) setInput('');
    setMessages(prev => [...prev, { role: 'user', content: text }]);
    setLoading(true);
    try {
      if (!user || !token) {
        setMessages(prev => [...prev, { role: 'assistant', content: `Demo mode. Sign in to get AI responses from ${agent.name}.` }]);
      } else {
        const { data } = await axios.post(`${API}/chat`, {
          message: text, agent: selectedAgent, session_id: sessionId
        }, { headers: { Authorization: `Bearer ${token}` }, withCredentials: true });
        setMessages(prev => [...prev, { role: 'assistant', content: data.response }]);
      }
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Connection error. Please try again.' }]);
    }
    setLoading(false);
  };

  const playTTS = async (text, idx) => {
    if (playingIdx === idx) return;
    setPlayingIdx(idx);
    try {
      const resp = await axios.post(`${API}/tts`, { text }, {
        headers: { Authorization: `Bearer ${token}` }, withCredentials: true, responseType: 'blob'
      });
      const audio = new Audio(URL.createObjectURL(resp.data));
      audio.onended = () => setPlayingIdx(null);
      audio.onerror = () => setPlayingIdx(null);
      audio.play();
    } catch { setPlayingIdx(null); }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.ondataavailable = (e) => { if (e.data.size > 0) audioChunksRef.current.push(e.data); };
      mediaRecorder.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        if (audioBlob.size < 100) { setIsRecording(false); return; }
        const formData = new FormData();
        formData.append('file', audioBlob, 'recording.webm');
        try {
          const { data } = await axios.post(`${API}/stt`, formData, {
            headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' }, withCredentials: true
          });
          if (data.text && data.text.trim()) sendMessage(data.text.trim());
        } catch (err) { console.error('STT error:', err); }
        setIsRecording(false);
      };
      mediaRecorder.start();
      setIsRecording(true);
    } catch { alert('No microphone access'); }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') mediaRecorderRef.current.stop();
  };

  const toggleRecording = () => { if (isRecording) stopRecording(); else startRecording(); };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 140px)' }}>
      {/* Agent selector */}
      <div style={{ padding: '8px 12px', overflowX: 'auto', display: 'flex', gap: 6, borderBottom: '0.5px solid var(--card-border)' }}>
        {AGENTS.map(a => (
          <button key={a.id} data-testid={`agent-select-${a.id}`}
            onClick={() => setSelectedAgent(a.id)}
            style={{
              flexShrink: 0, display: 'flex', alignItems: 'center', gap: 6,
              padding: '5px 12px', borderRadius: 20, fontSize: 10, fontWeight: 600,
              fontFamily: "'JetBrains Mono',monospace",
              background: selectedAgent === a.id ? `${a.color}20` : 'transparent',
              border: `0.5px solid ${selectedAgent === a.id ? a.color : 'rgba(255,255,255,0.08)'}`,
              color: selectedAgent === a.id ? a.color : 'var(--t2)', cursor: 'pointer',
            }}>
            <span style={{ width: 16, height: 16, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 8, background: `${a.color}30`, color: a.color }}>{a.name[0]}</span>
            {a.name}
          </button>
        ))}
      </div>

      {/* Chat header */}
      <div style={{ padding: '8px 12px', display: 'flex', alignItems: 'center', gap: 8, borderBottom: '0.5px solid var(--card-border)' }}>
        <div style={{ width: 24, height: 24, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 9, fontWeight: 700, background: `${agent.color}20`, border: `1px solid ${agent.color}`, color: agent.color }}>{agent.name[0]}</div>
        <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--t1)' }}>{agent.name}</span>
        <span style={{ fontSize: 10, color: 'var(--t2)' }}>{agent.title}</span>
        <span style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 4 }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#22D3A5' }} />
          <span style={{ fontSize: 9, color: '#22D3A5' }}>online</span>
        </span>
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: 'auto', padding: 12 }}>
        {messages.map((msg, i) => (
          <div key={i} data-testid={`cmd-message-${i}`} style={{ display: 'flex', justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start', marginBottom: 10 }}>
            <div style={{
              maxWidth: '85%', padding: '8px 12px', borderRadius: 10, fontSize: 11,
              background: msg.role === 'user' ? 'rgba(43,127,255,0.15)' : 'var(--card-bg)',
              border: `0.5px solid ${msg.role === 'user' ? 'rgba(43,127,255,0.3)' : 'var(--card-border)'}`,
              color: 'var(--t1)', fontFamily: "'JetBrains Mono',monospace",
            }}>
              {msg.content}
              {msg.role === 'assistant' && i > 0 && (
                <button data-testid={`tts-btn-${i}`} onClick={() => playTTS(msg.content, i)} disabled={playingIdx === i}
                  style={{ display: 'block', marginTop: 6, fontSize: 9, background: 'none', border: 'none', cursor: 'pointer',
                    color: playingIdx === i ? 'var(--blue)' : 'var(--t3)', fontFamily: "'JetBrains Mono',monospace" }}>
                  {playingIdx === i ? '\u23F8 playing...' : '\u25B6 play audio'}
                </button>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
            <div className="pulse-glow" style={{ padding: '8px 12px', borderRadius: 10, fontSize: 11, background: 'var(--card-bg)', border: '0.5px solid var(--card-border)', color: 'var(--t2)' }}>...</div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div style={{ padding: '8px 12px', borderTop: '0.5px solid var(--card-border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 14, color: 'var(--blue)', fontWeight: 700 }}>&gt;_</span>
          <input
            data-testid="cmd-input"
            value={input} onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && sendMessage()}
            placeholder={`Ask ${agent.name}...`}
            style={{ flex: 1, background: 'transparent', border: 'none', outline: 'none', color: 'var(--t1)', fontSize: 12,
              fontFamily: "'JetBrains Mono',monospace", caretColor: 'var(--blue)' }}
          />
          <button data-testid="cmd-mic" onClick={toggleRecording}
            style={{
              padding: '6px 8px', borderRadius: 6, fontSize: 11, fontWeight: 700, cursor: 'pointer',
              background: isRecording ? 'rgba(255,75,107,0.2)' : 'rgba(43,127,255,0.12)',
              border: `0.5px solid ${isRecording ? 'var(--red)' : 'rgba(43,127,255,0.25)'}`,
              color: isRecording ? 'var(--red)' : 'var(--blue)',
              animation: isRecording ? 'pulse 1s ease-in-out infinite' : 'none',
            }}>
            {isRecording ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>
            )}
          </button>
          <button data-testid="cmd-send" onClick={() => sendMessage()} disabled={loading || !input.trim()}
            style={{ padding: '6px 12px', borderRadius: 6, fontSize: 11, fontWeight: 700, cursor: 'pointer',
              background: 'rgba(43,127,255,0.2)', border: '0.5px solid rgba(43,127,255,0.3)', color: 'var(--blue)',
              opacity: loading || !input.trim() ? 0.3 : 1, fontFamily: "'JetBrains Mono',monospace" }}>
            ▶
          </button>
        </div>
      </div>
    </div>
  );
}
