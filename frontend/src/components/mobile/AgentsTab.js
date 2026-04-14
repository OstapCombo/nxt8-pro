import { useLang } from '../../context/LangContext';
import { AGENTS } from './constants';

export function AgentsTab({ onSelectAgent }) {
  const { t } = useLang();
  return (
    <div style={{ padding: 12 }}>
      <div className="card-title" style={{ marginBottom: 12 }}>{t('agents_active', { count: AGENTS.length })}</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {AGENTS.map(a => (
          <div key={a.id} data-testid={`agent-card-${a.id}`} onClick={() => onSelectAgent(a.id)}
            className="nxt-notif" style={{ borderRadius: 10, border: '0.5px solid var(--card-border)', background: 'var(--card-bg)', cursor: 'pointer', borderBottom: 'none' }}>
            <div style={{ width: 32, height: 32, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700, background: `${a.color}20`, border: `1px solid ${a.color}`, color: a.color }}>{a.name[0]}</div>
            <div style={{ flex: 1 }}>
              <div className="ni-title">{a.name}</div>
              <div className="ni-sub">{a.title}</div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#22D3A5' }} />
              <span style={{ fontSize: 9, color: '#22D3A5' }}>{t('online')}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
