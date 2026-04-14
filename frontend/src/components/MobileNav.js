export function MobileNav({ activeTab, setActiveTab, notifCount }) {
  const tabs = [
    { id: 'tasks', label: 'Задачи', icon: 'list' },
    { id: 'chart', label: 'Индекс', icon: 'chart' },
    { id: 'notifications', label: 'Уведом.', icon: 'bell', badge: notifCount },
  ];

  const icons = {
    list: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
        <line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/>
        <line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>
      </svg>
    ),
    chart: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="22,12 18,12 15,21 9,3 6,12 2,12"/>
      </svg>
    ),
    bell: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>
      </svg>
    ),
  };

  return (
    <div
      data-testid="mobile-nav"
      className="fixed bottom-0 left-0 right-0 z-[10001] flex items-stretch border-t border-[#1a1a1a]"
      style={{ background: '#0d0d0d', paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      {tabs.map(tab => (
        <button
          key={tab.id}
          data-testid={`mobile-tab-${tab.id}`}
          onClick={() => setActiveTab(tab.id)}
          className={`flex-1 flex flex-col items-center justify-center py-2.5 gap-0.5 transition-colors relative ${
            activeTab === tab.id ? 'text-[#22c55e]' : 'text-[#555]'
          }`}
        >
          {activeTab === tab.id && (
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-[2px] bg-[#22c55e] rounded-b"></div>
          )}
          <div className="relative">
            {icons[tab.icon]}
            {tab.badge > 0 && (
              <span className="absolute -top-1 -right-2 w-3.5 h-3.5 rounded-full bg-[#22c55e] text-[8px] text-black font-bold flex items-center justify-center">
                {tab.badge > 9 ? '9+' : tab.badge}
              </span>
            )}
          </div>
          <span className="text-[10px] mono">{tab.label}</span>
        </button>
      ))}
    </div>
  );
}
