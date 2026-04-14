export function MobileHeader({ user, dashboard }) {
  const aiIndex = dashboard?.ai_index || 8.1;
  const aiChange = dashboard?.ai_index_change || 0.3;
  const streak = dashboard?.streak_days || 14;

  return (
    <div data-testid="mobile-header" className="flex items-center justify-between px-4 py-3 border-b border-[#1a1a1a]" style={{ background: '#0d0d0d' }}>
      <div className="flex items-center gap-3">
        <span className="text-lg font-bold mono text-white">NXT8</span>
        <div className="flex gap-1.5">
          {['A', 'S', 'M', '8'].map((l, i) => (
            <div
              key={i}
              className="w-6 h-6 rounded flex items-center justify-center text-[10px] font-bold mono text-[#ccc]"
              style={{ background: '#1a1a1a', border: '1px solid #222', animation: `letterPulse 3s ease-in-out ${i * 0.5}s infinite` }}
            >
              {l}
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="text-right">
          <div className="text-lg font-bold mono text-white leading-none">{aiIndex}</div>
          <div className="flex items-center gap-1 justify-end">
            <span className={`text-[10px] mono ${aiChange >= 0 ? 'text-[#22c55e]' : 'text-[#ef4444]'}`}>
              {aiChange >= 0 ? '+' : ''}{aiChange}
            </span>
            <span className="text-[10px] text-[#333] mono">|</span>
            <span className="text-[10px] text-[#555] mono">{streak}d</span>
          </div>
        </div>
      </div>
    </div>
  );
}
