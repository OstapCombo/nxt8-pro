import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { API } from './constants';

export function VoiceMentor({ user, onClose }) {
  const [messages, setMessages] = useState([]);
  const [status, setStatus] = useState('idle');
  const [sessionId] = useState(() => 'vm_' + Math.random().toString(36).slice(2));
  const [isSpeaking, setIsSpeaking] = useState(false);
  const messagesEndRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const audioRef = useRef(null);
  const token = localStorage.getItem('nxt_token');
  const userName = user?.full_name?.split(' ')[0] || 'User';

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    const greet = async () => {
      setStatus('thinking');
      try {
        const { data } = await axios.post(`${API}/voice-mentor/chat`, {
          message: 'Hello, greet me briefly', session_id: sessionId
        }, { headers: { Authorization: `Bearer ${token}` }, withCredentials: true });
        setMessages([{ role: 'assistant', content: data.response }]);
        setStatus('speaking');
        await playTTS(data.response);
      } catch {
        setMessages([{ role: 'assistant', content: `Hi ${userName}! I'm Socrates, your voice mentor. Tap the mic to talk.` }]);
        setStatus('idle');
      }
    };
    if (user && token) greet();
    else {
      setMessages([{ role: 'assistant', content: 'Please sign in to use the voice mentor.' }]);
      setStatus('idle');
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const playTTS = async (text) => {
    try {
      const resp = await axios.post(`${API}/tts`, { text }, {
        headers: { Authorization: `Bearer ${token}` }, withCredentials: true, responseType: 'blob'
      });
      const audio = new Audio(URL.createObjectURL(resp.data));
      audioRef.current = audio;
      setIsSpeaking(true);
      audio.onended = () => { setIsSpeaking(false); setStatus('idle'); };
      audio.onerror = () => { setIsSpeaking(false); setStatus('idle'); };
      audio.play();
    } catch {
      setIsSpeaking(false);
      setStatus('idle');
    }
  };

  const startRecording = async () => {
    if (audioRef.current) { audioRef.current.pause(); audioRef.current = null; }
    setIsSpeaking(false);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      const mr = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      mediaRecorderRef.current = mr;
      mr.ondataavailable = (e) => { if (e.data.size > 0) audioChunksRef.current.push(e.data); };
      mr.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        if (blob.size < 100) { setStatus('idle'); return; }
        setStatus('transcribing');
        const fd = new FormData();
        fd.append('file', blob, 'voice.webm');
        try {
          const { data: sttData } = await axios.post(`${API}/stt`, fd, {
            headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' }, withCredentials: true
          });
          const userText = sttData.text?.trim();
          if (!userText) { setStatus('idle'); return; }
          setMessages(prev => [...prev, { role: 'user', content: userText }]);
          setStatus('thinking');
          const { data: chatData } = await axios.post(`${API}/voice-mentor/chat`, {
            message: userText, session_id: sessionId
          }, { headers: { Authorization: `Bearer ${token}` }, withCredentials: true });
          setMessages(prev => [...prev, { role: 'assistant', content: chatData.response }]);
          setStatus('speaking');
          await playTTS(chatData.response);
        } catch {
          setMessages(prev => [...prev, { role: 'assistant', content: 'Connection error. Try again.' }]);
          setStatus('idle');
        }
      };
      mr.start();
      setStatus('recording');
    } catch {
      setStatus('idle');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current?.state === 'recording') mediaRecorderRef.current.stop();
  };

  const toggleRecord = () => {
    if (status === 'recording') stopRecording();
    else if (status === 'idle') startRecording();
  };

  const statusText = {
    idle: 'tap mic to speak',
    recording: 'listening...',
    transcribing: 'processing voice...',
    thinking: 'socrates is thinking...',
    speaking: 'speaking...',
  };

  return (
    <div className="vm-overlay" data-testid="voice-mentor-dialog">
      <div className="vm-header">
        <div className="vm-mentor-info">
          <div className="vm-mentor-avatar">S</div>
          <div>
            <div className="vm-mentor-name">Socrates</div>
            <div className="vm-mentor-role">voice mentor</div>
          </div>
        </div>
        <button className="vm-close" onClick={onClose} data-testid="voice-mentor-close">&times;</button>
      </div>

      <div className="vm-messages">
        {messages.map((m, i) => (
          <div key={i} className={`vm-msg ${m.role}`} data-testid={`vm-msg-${i}`}>{m.content}</div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <div className="vm-controls">
        <div className="vm-status" data-testid="voice-mentor-status">{statusText[status]}</div>
        {isSpeaking && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 3, height: 20, marginBottom: 4 }}>
            {[0, 0.15, 0.3, 0.15, 0].map((d, i) => (
              <div key={i} className="vm-speaking-bar" style={{ height: 16, animationDelay: `${d}s` }} />
            ))}
          </div>
        )}
        <button
          className={`vm-record-btn ${status === 'recording' ? 'recording' : ''}`}
          onClick={toggleRecord}
          disabled={status === 'transcribing' || status === 'thinking' || status === 'speaking'}
          data-testid="voice-mentor-record"
          style={{ opacity: (status === 'transcribing' || status === 'thinking' || status === 'speaking') ? 0.4 : 1 }}
        >
          {status === 'recording' ? (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="var(--red)"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>
          ) : (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--blue)" strokeWidth="2">
              <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
              <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
              <line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/>
            </svg>
          )}
        </button>
      </div>
    </div>
  );
}

export function VoiceMentorFab({ onClick }) {
  return (
    <button className="voice-mentor-fab" onClick={onClick} data-testid="voice-mentor-fab">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2B7FFF" strokeWidth="2">
        <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
        <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
        <line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/>
      </svg>
    </button>
  );
}
