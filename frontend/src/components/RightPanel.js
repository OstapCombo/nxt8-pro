import { useState } from 'react';

export function RightPanel({ notifications, mobile }) {
  const [activeTab, setActiveTab] = useState('all');

  const defaultNotifs = [
    { title: 'Стив завершил сессию', content: 'AI-Index обновлён до 8.1', type: 'mention', time: '5м', read: false },
    { title: 'AI-Index обновлён', content: 'Ваш балл вырос +0.3', type: 'system', time: '19:00', read: false },
    { title: 'Напоминание', content: 'Вечерний отчёт в 18:00', type: 'all', time: '18:00', read: false },
    { title: 'Рекорд недели!', content: 'Вы в топ-3', type: 'system', time: '17:30', read: true },
    { title: 'Новый сотрудник', content: 'Мария К. присоединилась', type: 'all', time: '09:00', read: true },
  ];

  const notifs = notifications?.length ? notifications : defaultNotifs;
  const tabs = [
    { id: 'all', label: 'Все', count: notifs.length },
    { id: 'mention', label: 'Упоминания', count: notifs.filter(n => n.type === 'mention').length },
    { id: 'system', label: 'Система', count: notifs.filter(n => n.type === 'system').length },
  ];

  const filtered = activeTab === 'all' ? notifs : notifs.filter(n => n.type === activeTab);

  const containerClass = mobile ? 'px-4 py-3' : 'h-full flex flex-col p-4';

  return (
    <div data-testid="right-panel" className={containerClass}>
      <div className="flex items-center justify-between mb-4">
        <span className="text-xs text-[#555] mono">// notifications</span>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-4 p-1 rounded-md" style={{ background: '#1a1a1a' }}>
        {tabs.map(tab => (
          <button
            key={tab.id}
            data-testid={`notif-tab-${tab.id}`}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 py-1.5 text-xs rounded mono transition-colors flex items-center justify-center gap-1 ${
              activeTab === tab.id ? 'bg-[#222] text-white' : 'text-[#555] hover:text-[#888]'
            }`}
          >
            {tab.label}
            {tab.count > 0 && <span className="text-[10px] text-[#333]">{tab.count}</span>}
          </button>
        ))}
      </div>

      {/* Notification list */}
      <div className={`space-y-1 ${mobile ? '' : 'flex-1 overflow-y-auto'}`}>
        {filtered.map((n, i) => (
          <div
            key={i}
            data-testid={`notification-item-${i}`}
            className="p-3 rounded-md transition-colors hover:bg-[#1a1a1a] active:bg-[#1a1a1a]"
            style={{ borderLeft: n.read ? '2px solid transparent' : '2px solid #22c55e' }}
          >
            <div className="flex items-start justify-between">
              <p className={`text-sm ${n.read ? 'text-[#555]' : 'text-[#ccc]'}`}>{n.title}</p>
              <span className="text-[10px] text-[#333] mono ml-2 shrink-0">{n.time}</span>
            </div>
            <p className="text-xs text-[#555] mt-1">{n.content}</p>
          </div>
        ))}
      </div>

      {/* Video Chat */}
      <div className={`glass-card p-4 ${mobile ? 'mt-4' : 'mt-4'}`}>
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs text-[#555] mono">Видеочат руководства</span>
          <div className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[#22c55e]"></span>
            <span className="text-xs mono text-[#555]">3_online</span>
          </div>
        </div>
        <div className="flex -space-x-2">
          {['#3b82f6', '#22c55e', '#eab308'].map((c, i) => (
            <div key={i} className="w-8 h-8 rounded-full border-2 border-[#141414] flex items-center justify-center text-[10px] mono text-white" style={{ background: c }}>
              {['ИП', 'АС', 'ПК'][i]}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
