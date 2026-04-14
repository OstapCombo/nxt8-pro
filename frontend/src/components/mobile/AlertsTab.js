import { useLang } from '../../context/LangContext';
import { NOTIF_ICONS_DATA } from './constants';

export function AlertsTab({ notifications }) {
  const { t } = useLang();
  const notifs = notifications?.length ? notifications : NOTIF_ICONS_DATA.map((n, i) => ({
    title: n.title, content: n.sub, time: n.time, read: i >= 3
  }));

  return (
    <div style={{ padding: 12 }}>
      <div className="card-title" style={{ marginBottom: 12 }}>{t('alerts_title', { count: notifs.length })}</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {notifs.map((n, i) => (
          <div key={i} className="nxt-card" style={{
            margin: 0, padding: '10px 12px',
            border: `0.5px solid ${n.read ? 'var(--card-border)' : 'rgba(43,127,255,0.25)'}`,
            boxShadow: n.read ? 'none' : '0 0 12px rgba(43,127,255,0.1)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <span className="ni-title" style={{ color: n.read ? 'var(--t2)' : 'var(--t1)' }}>{n.title}</span>
              <span className="ni-time">{n.time}</span>
            </div>
            <div className="ni-sub" style={{ marginTop: 4 }}>{n.content}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
