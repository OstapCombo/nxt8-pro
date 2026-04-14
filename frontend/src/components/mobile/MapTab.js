import { useLang } from '../../context/LangContext';

export function MapTab() {
  const { t } = useLang();
  return (
    <div style={{ padding: 16 }}>
      <div className="card-title" style={{ marginBottom: 8 }}>{t('map_title')}</div>
      <div className="nxt-card" style={{ padding: 24, textAlign: 'center', margin: 0 }}>
        <span style={{ fontSize: 11, color: 'var(--t3)' }}>{t('map_dev')}</span>
      </div>
    </div>
  );
}
