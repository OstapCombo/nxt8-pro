import { useState, useEffect, useRef } from 'react';

export function CenterPanel({ dashboard, mobile }) {
  const [activeTab, setActiveTab] = useState('7d');
  const canvasRef = useRef(null);
  const history = dashboard?.ai_index_history || [];
  const aiIndex = dashboard?.ai_index || 8.1;
  const weekAvg = dashboard?.week_avg || 7.6;
  const record = dashboard?.record || 8.4;
  const streak = dashboard?.streak_days || 14;

  useEffect(() => {
    if (!canvasRef.current || history.length === 0) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const w = rect.width;
    const h = rect.height;
    const padding = { top: 20, right: 20, bottom: 30, left: 40 };
    const plotW = w - padding.left - padding.right;
    const plotH = h - padding.top - padding.bottom;

    const values = history.map(d => d.value);
    const minV = Math.floor(Math.min(...values) - 1);
    const maxV = Math.ceil(Math.max(...values) + 1);
    const range = maxV - minV || 1;

    ctx.clearRect(0, 0, w, h);

    // Grid
    ctx.strokeStyle = '#1a1a1a';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = padding.top + (plotH / 4) * i;
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(w - padding.right, y);
      ctx.stroke();
      const val = maxV - (range / 4) * i;
      ctx.fillStyle = '#333';
      ctx.font = `${mobile ? 9 : 10}px JetBrains Mono`;
      ctx.textAlign = 'right';
      ctx.fillText(val.toFixed(1), padding.left - 8, y + 4);
    }

    // X labels
    ctx.fillStyle = '#333';
    ctx.font = `${mobile ? 9 : 10}px JetBrains Mono`;
    ctx.textAlign = 'center';
    history.forEach((d, i) => {
      const x = padding.left + (plotW / (history.length - 1)) * i;
      ctx.fillText(d.date, x, h - 8);
    });

    const points = history.map((d, i) => ({
      x: padding.left + (plotW / (history.length - 1)) * i,
      y: padding.top + plotH - ((d.value - minV) / range) * plotH
    }));

    const gradient = ctx.createLinearGradient(0, padding.top, 0, h - padding.bottom);
    gradient.addColorStop(0, 'rgba(34, 197, 94, 0.15)');
    gradient.addColorStop(1, 'rgba(34, 197, 94, 0)');

    const animDuration = 1500;
    const startTime = performance.now();

    function animate(time) {
      const progress = Math.min((time - startTime) / animDuration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const visiblePoints = Math.ceil(eased * points.length);

      ctx.clearRect(padding.left - 1, padding.top - 1, plotW + 2, plotH + 2);

      // Gradient fill
      ctx.beginPath();
      ctx.moveTo(points[0].x, h - padding.bottom);
      for (let i = 0; i < visiblePoints && i < points.length; i++) {
        ctx.lineTo(points[i].x, points[i].y);
      }
      if (visiblePoints > 0) {
        ctx.lineTo(points[Math.min(visiblePoints - 1, points.length - 1)].x, h - padding.bottom);
      }
      ctx.closePath();
      ctx.fillStyle = gradient;
      ctx.fill();

      // Line
      ctx.beginPath();
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 2;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      for (let i = 0; i < visiblePoints && i < points.length; i++) {
        if (i === 0) ctx.moveTo(points[i].x, points[i].y);
        else ctx.lineTo(points[i].x, points[i].y);
      }
      ctx.stroke();

      // Dots
      for (let i = 0; i < visiblePoints && i < points.length; i++) {
        ctx.beginPath();
        ctx.arc(points[i].x, points[i].y, 3, 0, Math.PI * 2);
        ctx.fillStyle = i === points.length - 1 && progress >= 1 ? '#22c55e' : '#0a0a0a';
        ctx.fill();
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      if (progress < 1) requestAnimationFrame(animate);
    }
    requestAnimationFrame(animate);
  }, [history, activeTab, mobile]);

  const containerClass = mobile ? 'px-4 py-3' : 'h-full flex flex-col p-4';

  return (
    <div data-testid="center-panel" className={containerClass}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <span className="text-xs text-[#555] mono">// ai_index.stream</span>
        <div className="flex gap-1">
          {['7d', '30d', '90d'].map(tab => (
            <button
              key={tab}
              data-testid={`chart-tab-${tab}`}
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-1 text-xs rounded mono transition-colors ${
                activeTab === tab ? 'bg-[#1a1a1a] text-white border border-[#333]' : 'text-[#555] hover:text-[#888]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Chart */}
      <div className={`glass-card p-3 mb-4 ${mobile ? '' : 'flex-1'}`}>
        <canvas
          ref={canvasRef}
          className="w-full"
          style={{ height: mobile ? '200px' : '100%', minHeight: mobile ? '200px' : '180px' }}
        />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-2">
        <StatBox label="Сегодня" value={aiIndex} color="#22c55e" />
        <StatBox label="Нед avg" value={weekAvg} color="#888" />
        <StatBox label="Рекорд" value={record} color="#eab308" />
        <StatBox label="Streak" value={streak} icon="fire" color="#ef4444" />
      </div>
    </div>
  );
}

function StatBox({ label, value, color, icon }) {
  return (
    <div className="glass-card p-2 sm:p-3 text-center">
      <div className="text-base sm:text-xl font-bold mono" style={{ color }}>
        {icon === 'fire' && <span className="inline-block mr-0.5">&#128293;</span>}
        {value}
      </div>
      <div className="text-[9px] sm:text-[10px] text-[#555] mono mt-0.5">{label}</div>
    </div>
  );
}
