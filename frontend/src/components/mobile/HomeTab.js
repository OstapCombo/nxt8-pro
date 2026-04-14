import { useState, useEffect, useRef, useCallback } from 'react';
import { useLang } from '../../context/LangContext';
import { PRIO_COLOR, PRIO_SYM, MOCK_TEAM, NOTIF_ICONS_DATA } from './constants';
import { NIcon } from './NIcon';

const NOTIF_ICONS = NOTIF_ICONS_DATA.map(n => ({
  icon: <NIcon type={n.type} />, cls: n.cls, title: n.title, sub: n.sub, time: n.time
}));

export function HomeTab({ aiIndex, aiChange, streak, taskList, dashboard, notifications, user, onAddTask, onUpdateTask, onDeleteTask, onOpenChat }) {
  const { t } = useLang();
  const [taskInput, setTaskInput] = useState('');
  const [period, setPeriod] = useState('7d');
  const [ntab, setNtab] = useState('all');
  const [liveAiNum, setLiveAiNum] = useState(aiIndex);
  const [selectedTask, setSelectedTask] = useState(null);
  const canvasRef = useRef(null);
  const chartRef = useRef(null);
  const liveTimerRef = useRef(null);
  const liveVal = useRef(aiIndex);

  const totalVal = taskList.reduce((s, t) => s + (t.amount || 0), 0);
  const doubleLines = [...taskList, ...taskList];

  const chartData = {
    "7d":  { l: ["Mar 28","29","30","31","Apr 1","2","3"], v: [6.8,7.1,7.0,7.4,7.2,7.8,aiIndex], t: 7.0 },
    "30d": { l: ["Mar 5","10","15","20","25","30","Apr 3"], v: [5.2,5.8,6.4,6.9,7.2,7.6,aiIndex], t: 7.0 },
    "90d": { l: ["Jan","Feb","Mar","Apr","May","Jun","Jul"], v: [4.1,4.8,5.5,6.2,7.0,7.5,aiIndex], t: 6.5 },
  };

  const initChart = useCallback(async (p) => {
    if (!canvasRef.current) return;
    if (chartRef.current) { chartRef.current.destroy(); chartRef.current = null; }
    if (liveTimerRef.current) { clearInterval(liveTimerRef.current); liveTimerRef.current = null; }

    const ctx = canvasRef.current.getContext("2d");
    if (!ctx) return;
    const d = chartData[p];

    const { Chart, registerables } = await import("chart.js");
    Chart.register(...registerables);

    chartRef.current = new Chart(ctx, {
      type: "line",
      data: {
        labels: [...d.l],
        datasets: [
          {
            label: "AI", data: [...d.v],
            borderColor: "#2B7FFF", borderWidth: 2.5, fill: true,
            backgroundColor: (c) => {
              const g = c.chart.ctx.createLinearGradient(0, 0, 0, 180);
              g.addColorStop(0, "rgba(43,127,255,0.6)");
              g.addColorStop(0.25, "rgba(43,127,255,0.32)");
              g.addColorStop(0.6, "rgba(43,127,255,0.1)");
              g.addColorStop(1, "rgba(43,127,255,0)");
              return g;
            },
            tension: 0.42,
            pointRadius: (c) => c.dataIndex === c.dataset.data.length - 1 ? 5 : 0,
            pointBackgroundColor: "#2B7FFF",
            pointBorderColor: "#2B7FFF",
            pointBorderWidth: 0,
            pointHoverRadius: 6,
            pointHoverBackgroundColor: "#2B7FFF",
            pointHoverBorderColor: "rgba(43,127,255,0.5)",
            pointHoverBorderWidth: 2,
          },
          {
            label: "Target", data: Array(d.l.length).fill(d.t),
            borderColor: "rgba(255,107,0,0.45)", borderWidth: 1.2,
            borderDash: [3, 5], fill: false, pointRadius: 0, tension: 0,
          },
          {
            label: "Ghost", data: d.v.map(v => v - 0.35),
            borderColor: "rgba(43,127,255,0.18)", borderWidth: 1.2,
            fill: { target: "origin", above: "rgba(43,127,255,0.04)" },
            pointRadius: 0, tension: 0.42,
          },
        ],
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        animation: { duration: 500, easing: "easeInOutCubic" },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: "rgba(4,6,18,0.97)",
            borderColor: "rgba(43,127,255,0.35)", borderWidth: 1,
            titleColor: "#d8dce8", bodyColor: "rgba(255,255,255,0.65)",
            padding: 12, cornerRadius: 10, displayColors: false,
          },
        },
        interaction: { mode: "index", intersect: false },
        scales: {
          x: {
            grid: { color: "rgba(43,127,255,0.04)" },
            ticks: { color: "rgba(255,255,255,0.28)", font: { size: 10, family: "JetBrains Mono" } },
          },
          y: {
            grid: { color: "rgba(43,127,255,0.06)" },
            ticks: { color: "rgba(255,255,255,0.3)", font: { size: 10, family: "JetBrains Mono" }, maxTicksLimit: 5 },
            min: 4, max: 10,
          },
        },
      },
    });

    if (p === "7d") {
      liveVal.current = d.v[d.v.length - 1];
      let tick = 0;
      liveTimerRef.current = setInterval(() => {
        tick++;
        const volatility = tick % 5 === 0 ? 0.45 : 0.18;
        liveVal.current += (Math.random() - 0.47) * volatility + 0.02;
        liveVal.current = Math.max(6.5, Math.min(9.8, liveVal.current));
        const chart = chartRef.current;
        if (!chart) return;
        const ds = chart.data.datasets[0];
        if (ds.data.length >= 12) { ds.data.shift(); chart.data.labels.shift(); }
        ds.data.push(parseFloat(liveVal.current.toFixed(2)));
        chart.data.datasets[2].data = ds.data.map(v => v - 0.35);
        const now = new Date();
        chart.data.labels.push(now.getHours() + ":" + String(now.getSeconds()).padStart(2, "0"));
        chart.data.datasets[1].data = Array(chart.data.labels.length).fill(d.t);
        chart.update();
        setLiveAiNum(parseFloat(liveVal.current.toFixed(1)));
      }, 1100);
    }
  }, [aiIndex]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const timer = setTimeout(() => initChart(period), 100);
    return () => {
      clearTimeout(timer);
      if (liveTimerRef.current) clearInterval(liveTimerRef.current);
      if (chartRef.current) { chartRef.current.destroy(); chartRef.current = null; }
    };
  }, [period, initChart]);

  const addTask = async () => {
    if (!taskInput.trim()) return;
    if (!user) { setTaskInput(''); return; }
    await onAddTask(taskInput.trim(), 'medium', 0);
    setTaskInput('');
  };

  const openTaskDetail = (task) => {
    const enriched = { ...task };
    if (!enriched.assigned_by) {
      enriched.assigned_by = MOCK_TEAM[0];
      const idx = taskList.findIndex(t => t.id === task.id);
      enriched.executors = idx % 2 === 0 ? [MOCK_TEAM[1], MOCK_TEAM[2]] : [MOCK_TEAM[2], MOCK_TEAM[3]];
    }
    setSelectedTask(enriched);
  };

  const notifs = notifications?.length ? notifications : NOTIF_ICONS_DATA.map((n, i) => ({
    title: n.title, content: n.sub, time: n.time, read: i >= 3, type: i % 2 === 0 ? 'system' : 'mention'
  }));

  const filteredNotifs = ntab === 'all' ? notifs :
    ntab === 'mentions' ? notifs.filter(n => n.type === 'mention') :
    notifs.filter(n => n.type === 'system');

  return (
    <>
      {/* TASKS CARD */}
      {selectedTask ? (
        <div className="nxt-card card-green" data-testid="task-detail-panel">
          <div className="term-bar">
            <div className="ttitle" style={{cursor:'pointer'}} onClick={() => setSelectedTask(null)} data-testid="task-detail-back">
              <span style={{marginRight:6}}>←</span>tasks.nxt
            </div>
            <div className="tmeta" style={{color: PRIO_COLOR[selectedTask.priority]}}>{(selectedTask.priority || 'medium').toUpperCase()}</div>
          </div>
          <div className="task-detail-body">
            <div className="task-detail-title">{selectedTask.title}</div>
            <div className="task-scheme">
              <div className="task-person" data-testid="task-assigner">
                <div className="task-person-av" style={{borderColor:'#FF6B00',color:'#FF6B00'}}>{selectedTask.assigned_by?.name?.[0]}</div>
                <div style={{flex:1}}>
                  <div className="task-person-name">{selectedTask.assigned_by?.name}</div>
                  <div className="task-person-pos">{selectedTask.assigned_by?.position}</div>
                </div>
                <div className="task-badge-assigned">ASSIGNED</div>
              </div>
              <div className="task-arrow-down">↓</div>
              <div className="task-exec-label">EXECUTORS</div>
              {selectedTask.executors?.map((ex, i) => (
                <div key={i} className="task-person" data-testid={`task-executor-${i}`}>
                  <div className="task-person-av" style={{borderColor:'#2B7FFF',color:'#2B7FFF'}}>{ex.name?.[0]}</div>
                  <div style={{flex:1}}>
                    <div className="task-person-name">{ex.name}</div>
                    <div className="task-person-pos">{ex.position}</div>
                  </div>
                </div>
              ))}
            </div>
            <div className="task-chat-btn" onClick={onOpenChat} data-testid="task-open-chat">&gt; open company chat</div>
          </div>
        </div>
      ) : (
        <div className="nxt-card card-green">
          <div className="term-bar">
            <div className="ttitle">{t('tasks_title')} — <span style={{ color: '#FF6B00', textShadow: '0 0 8px rgba(255,107,0,0.4)' }}>${totalVal.toLocaleString()}</span></div>
            <div className="tmeta">{taskList.length} {t('tasks_count')}</div>
          </div>
          <div className="tterminal">
            <div className="tterminal-inner">
              {doubleLines.map((t, i) => (
                <div key={`${t.id}-${i}`}
                  className={`tline${t.status === 'done' ? ' done' : ''}`}
                  onClick={() => openTaskDetail(t)}
                  data-testid={`task-item-${i % taskList.length}`}
                >
                  <span className="tln">{(i % taskList.length) + 1}</span>
                  <span className="tsym" style={{ color: t.status === 'done' ? '#22D3A5' : PRIO_COLOR[t.priority] || '#60A5FA' }}>
                    {t.status === 'done' ? '✓' : PRIO_SYM[t.priority] || '>'}
                  </span>
                  <span className="tkw" style={{ color: t.status === 'done' ? '#22D3A5' : PRIO_COLOR[t.priority] || '#60A5FA' }}>
                    {(t.priority || 'medium').toUpperCase()}
                  </span>
                  <span style={{ color: t.status === 'done' ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.75)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {t.title}
                  </span>
                  {t.status !== 'done' && t.amount > 0 && <span className="ttag">${t.amount.toLocaleString()}</span>}
                  {t.status === 'done' && <span className="tdone">done</span>}
                </div>
              ))}
            </div>
          </div>
          <div className="tinput-row">
            <span className="tprompt">&rsaquo;</span>
            <input
              data-testid="new-task-input"
              className="tinput"
              placeholder={t('new_task')}
              value={taskInput}
              onChange={e => setTaskInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && addTask()}
            />
            <button data-testid="add-task-button" className="trun" onClick={addTask}>{t('run')}</button>
          </div>
        </div>
      )}

      {/* CHART CARD */}
      <div className="nxt-card card-blue">
        <div className="chart-header">
          <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {t('ai_index_growth')}
            <span className="live-badge">
              <span className="live-dot-new" />
              {t('live')}
            </span>
          </div>
          <div className="period-tabs">
            {["7d", "30d", "90d"].map(p => (
              <button key={p} data-testid={`chart-tab-${p}`}
                className={`pbtn${period === p ? ' active' : ''}`}
                onClick={() => setPeriod(p)}>{p}</button>
            ))}
          </div>
        </div>
        <div className="chart-wrap">
          <div style={{ position: 'absolute', inset: 0, zIndex: 3, pointerEvents: 'none',
            background: 'repeating-linear-gradient(0deg,transparent,transparent 3px,rgba(43,127,255,0.012) 3px,rgba(43,127,255,0.012) 4px)',
            animation: 'scanMove 8s linear infinite' }} />
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '1px', zIndex: 4, pointerEvents: 'none',
            background: 'linear-gradient(90deg,transparent,rgba(43,127,255,0.6),rgba(34,211,165,0.35),transparent)',
            animation: 'edgePulse 2.5s ease-in-out infinite' }} />
          <canvas ref={canvasRef} style={{ position: 'relative', zIndex: 2, width: '100%', height: '100%' }} />
        </div>
        <div className="chart-stats">
          <div className="si">
            <div className="sv" style={{ color: liveAiNum >= 8 ? '#22D3A5' : liveAiNum >= 7 ? '#2B7FFF' : '#FF6B00', transition: 'color 0.5s' }}>{liveAiNum.toFixed(1)}</div>
            <div className="sl">{t('now')}</div>
          </div>
          <div className="si"><div className="sv">7.6</div><div className="sl">{t('week_avg')}</div></div>
          <div className="si"><div className="sv">8.4</div><div className="sl">{t('record')}</div></div>
          <div className="si"><div className="sv" style={{ color: '#FF6B00' }}>{streak}</div><div className="sl">{t('streak')}</div></div>
        </div>
      </div>

      {/* NOTIFICATIONS CARD */}
      <div className="nxt-card" style={{ marginBottom: 16 }}>
        <div className="chart-header">
          <div className="card-title">{t('notifications')}</div>
        </div>
        <div className="ntabs">
          {["all", "mentions", "system"].map(tab => (
            <button key={tab} className={`ntab${ntab === tab ? ' active' : ''}`} onClick={() => setNtab(tab)}>
              {tab === 'all' ? <>All <span className="nbadge">{notifs.filter(n => !n.read).length || 5}</span></> :
               tab === 'mentions' ? 'Mentions' : 'System'}
            </button>
          ))}
        </div>
        <div>
          {filteredNotifs.slice(0, 5).map((n, i) => (
            <div key={i} className="nxt-notif">
              <div className={`ni-icon ${NOTIF_ICONS[i % NOTIF_ICONS.length]?.cls || 'ni-b'}`}>
                {NOTIF_ICONS[i % NOTIF_ICONS.length]?.icon}
              </div>
              <div style={{ flex: 1 }}>
                <div className="ni-title">{n.title}</div>
                <div className="ni-sub">{n.content || n.sub}</div>
              </div>
              <div className="ni-time">{n.time}</div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
