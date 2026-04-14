export function MarqueeTicker({ data }) {
  const items = [
    { label: 'NXT8.BUSINESS', type: 'brand' },
    { label: `+ $${data?.done_amount?.toLocaleString() || '2,400'} closed`, type: 'positive' },
    { label: `AI-Index ${data?.ai_index_change >= 0 ? '+' : ''}${data?.ai_index_change || 0.3}`, type: data?.ai_index_change >= 0 ? 'positive' : 'negative' },
    { label: 'Top-3 this week', type: 'neutral' },
    { label: 'Welcome! NXT8 — the first AI ecosystem that trains your team and measures results in revenue every day', type: 'neutral' },
    { label: `AI-INDEX: Alex M. \u25B2 9.1 +0.4 | Sophie L. \u2192 7.8 | Peter K. \u25BC 4.2 -1.2`, type: 'mixed' },
    { label: `Deals: ${data?.done_tasks || 3} | $${data?.done_amount?.toLocaleString() || '34,000'}`, type: 'neutral' },
    { label: `Avg AI-Index: ${data?.week_avg || '7.4'} \u25B2`, type: 'positive' },
    { label: `ORACLE: \u00ABTeam above average\u00BB`, type: 'neutral' },
    { label: 'Maria K. \u2014 onboarding started', type: 'neutral' },
    { label: 'NXT8 \u2014 the standard of work in the AI era', type: 'neutral' },
  ];

  const renderItem = (item, idx) => {
    let color = '#555';
    if (item.type === 'positive') color = '#22c55e';
    if (item.type === 'negative') color = '#ef4444';
    if (item.type === 'brand') color = '#e5e5e5';
    return (
      <span key={idx} className="inline-flex items-center mx-4">
        <span className="text-[#333] mx-2">&#9670;</span>
        <span className="mono text-xs" style={{ color }}>{item.label}</span>
      </span>
    );
  };

  return (
    <div
      data-testid="marquee-ticker"
      className="w-full overflow-hidden border-b border-[#1a1a1a] py-2"
      style={{ background: '#0d0d0d' }}
    >
      <div className="marquee-track">
        {items.map((item, i) => renderItem(item, i))}
        {items.map((item, i) => renderItem(item, `dup-${i}`))}
      </div>
    </div>
  );
}
