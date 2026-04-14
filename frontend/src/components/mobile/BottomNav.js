import { useLang } from '../../context/LangContext';

export function BottomNav({ activeTab, setActiveTab, alertCount, showTeam }) {
  const { t } = useLang();

  const tabs = [
    { id: 'home', label: t('nav_home'), icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg> },
    { id: 'cmd', label: t('nav_cmd'), icon: <span style={{ fontSize: 16, fontWeight: 700 }}>&gt;_</span> },
    { id: 'agents', label: t('nav_agents'), icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg> },
    showTeam
      ? { id: 'team', label: t('nav_team'), icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg> }
      : { id: 'map', label: t('nav_map'), icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><polyline points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/></svg> },
    { id: 'alerts', label: t('nav_alerts'), icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg> },
  ];

  return (
    <div data-testid="mobile-nav" className="nxt-bottom-nav">
      {tabs.map(tab => (
        <button key={tab.id} data-testid={`mobile-tab-${tab.id}`}
          onClick={() => setActiveTab(tab.id)}
          className={`nav-item${activeTab === tab.id ? ' active' : ''}`}>
          <div style={{ position: 'relative' }}>
            {tab.icon}
            {tab.id === 'alerts' && alertCount > 0 && <div className="nav-badge" />}
          </div>
          <span className="nav-label">{tab.label}</span>
        </button>
      ))}
    </div>
  );
}
