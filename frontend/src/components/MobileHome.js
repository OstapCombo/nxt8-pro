import { useState } from 'react';
import { useLang } from '../context/LangContext';
import { TICKER_DATA } from './mobile/constants';
import { HomeTab } from './mobile/HomeTab';
import { CmdTab } from './mobile/CmdTab';
import { AgentsTab } from './mobile/AgentsTab';
import { MapTab } from './mobile/MapTab';
import { AlertsTab } from './mobile/AlertsTab';
import { TeamTab } from './mobile/TeamTab';
import { VoiceMentor, VoiceMentorFab } from './mobile/VoiceMentor';
import { BottomNav } from './mobile/BottomNav';

export function MobileHome({ user, dashboard, tasks, notifications, onAddTask, onUpdateTask, onDeleteTask }) {
  const [activeTab, setActiveTab] = useState('home');
  const [showVoiceMentor, setShowVoiceMentor] = useState(false);
  const { t } = useLang();

  const aiIndex = dashboard?.ai_index || 8.1;
  const aiChange = dashboard?.ai_index_change || 0.3;
  const streak = dashboard?.streak_days || 14;
  const taskList = tasks?.length ? tasks : [];
  const unreadNotifs = notifications?.filter(n => !n.read)?.length || 5;

  const showTeam = user && (user.role === 'boss' || user.role === 'manager' || user.company_id);

  return (
    <div data-testid="mobile-home" style={{ minHeight: '100vh', background: 'var(--bg)', color: 'var(--t1)', fontFamily: "'JetBrains Mono',monospace" }}>
      {/* Background effects */}
      <div className="bg-mesh" />
      <div className="bg-grid" />
      <div className="glow-floor" />
      <div style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none', overflow: 'hidden' }}>
        <div className="glow-orb glow-orb-blue" />
        <div className="glow-orb glow-orb-green" />
        <div className="glow-orb glow-orb-orange" />
      </div>

      {/* FIXED TOP: TICKER + HEADER */}
      <div className="nxt-top-fixed">
        <div className="ticker-wrap">
          <div className="ticker-track">
            {[
              { t: "NXT8.BUSINESS", c: "ti-brand" },
              { t: t('welcome_ticker'), c: "ti-dim" },
              { t: "AI-INDEX:", c: "ti-blue" },
              { t: "Alex M. \u25B2 9.1 +0.4", c: "ti-pos" },
              { t: "|", c: "ti-sep" },
              { t: "Sophie L. \u2192 7.8", c: "ti-dim" },
              { t: "|", c: "ti-sep" },
              { t: "Peter K. \u25BC 4.2 -1.2", c: "ti-neg" },
              { t: "Deals: 3 | $34,000", c: "ti-pos" },
              { t: "Avg AI-Index: 7.4 \u25B2", c: "ti-pos" },
              { t: t('standard_ticker'), c: "ti-brand" },
            ].flatMap(d => [d, d]).map((d, i) => (
              <span key={i} className={`ti ${d.c}`}>{d.t}</span>
            ))}
          </div>
        </div>
        <div className="nxt-header">
          <div className="nxt-logo">NXT8</div>
          <div className="header-right">
            <div className="avatars">
              <div className="av-outline" style={{ borderColor: 'rgba(255,107,0,0.5)', boxShadow: '0 0 8px rgba(255,107,0,0.25)' }}>
                <span style={{ color: '#FF6B00' }}>A</span>
              </div>
              <div className="av-outline" style={{ borderColor: 'rgba(43,127,255,0.5)', boxShadow: '0 0 8px rgba(43,127,255,0.25)' }}>
                <span style={{ color: '#2B7FFF' }}>S</span>
              </div>
              <div className="av-outline" style={{ borderColor: 'rgba(34,211,165,0.5)', boxShadow: '0 0 8px rgba(34,211,165,0.25)' }}>
                <span style={{ color: '#22D3A5' }}>M</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="nxt-top-spacer" />

      {/* AI STRIP */}
      <div className="ai-strip">
        <div className="ai-left">
          <span className="ai-lbl">{t('ai_index')}</span>
          <span className="ai-num" data-testid="ai-index-value">{aiIndex.toFixed ? aiIndex.toFixed(1) : aiIndex}</span>
          <span className="ai-delta">+{aiChange} ▲</span>
        </div>
        <div className="ai-streak">▲ {streak}d_{t('streak')}</div>
      </div>

      {/* CONTENT */}
      <div style={{ position: 'relative', zIndex: 1, paddingBottom: 72, overflow: 'auto' }}>
        {activeTab === 'home' && (
          <HomeTab
            aiIndex={aiIndex} aiChange={aiChange} streak={streak}
            taskList={taskList} dashboard={dashboard}
            notifications={notifications} user={user}
            onAddTask={onAddTask} onUpdateTask={onUpdateTask} onDeleteTask={onDeleteTask}
            onOpenChat={() => setActiveTab('cmd')}
          />
        )}
        {activeTab === 'cmd' && <CmdTab user={user} />}
        {activeTab === 'agents' && <AgentsTab onSelectAgent={() => setActiveTab('cmd')} />}
        {activeTab === 'map' && <MapTab />}
        {activeTab === 'team' && <TeamTab user={user} />}
        {activeTab === 'alerts' && <AlertsTab notifications={notifications} />}
      </div>

      {/* VOICE MENTOR FAB */}
      {!showVoiceMentor && <VoiceMentorFab onClick={() => setShowVoiceMentor(true)} />}

      {/* VOICE MENTOR DIALOG */}
      {showVoiceMentor && <VoiceMentor user={user} onClose={() => setShowVoiceMentor(false)} />}

      {/* BOTTOM NAV */}
      <BottomNav activeTab={activeTab} setActiveTab={setActiveTab} alertCount={unreadNotifs} showTeam={showTeam} />
    </div>
  );
}
