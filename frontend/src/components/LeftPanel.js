const LETTERS = ['A', 'S', 'M', '8'];

export function LeftPanel({ user, tasks, dashboard, mobile }) {
  const aiIndex = dashboard?.ai_index || user?.ai_index || 8.1;
  const aiChange = dashboard?.ai_index_change || user?.ai_index_change || 0.3;
  const streak = dashboard?.streak_days || user?.streak_days || 14;
  const totalAmount = dashboard?.done_amount || 4400;
  const taskCount = tasks?.length || 5;

  if (mobile) {
    return (
      <div data-testid="left-panel-mobile" className="px-4 py-3">
        {/* AI Index compact */}
        <div className="glass-card p-4 mb-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs text-[#555] mono">AI_INDEX</span>
              <div className="text-3xl font-bold text-white mono">{aiIndex}</div>
            </div>
            <div className="text-right">
              <span className={`text-sm mono ${aiChange >= 0 ? 'text-[#22c55e]' : 'text-[#ef4444]'}`}>
                {aiChange >= 0 ? '+' : ''}{aiChange} ▲
              </span>
              <div className="text-xs text-[#555] mono">▲ {streak}d streak</div>
            </div>
          </div>
        </div>

        {/* Tasks header */}
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs text-[#555] mono">tasks.nxt — ${totalAmount.toLocaleString()}</span>
          <span className="text-xs text-[#333] mono">{taskCount} tasks</span>
        </div>

        {/* Tasks list - no scroll animation on mobile */}
        <div className="space-y-0">
          {(tasks?.length ? tasks : defaultTasks).map((task, idx) => (
            <TaskItem key={task.id || idx} task={task} idx={idx} />
          ))}
        </div>

        {/* RUN button */}
        <div className="mt-4 flex items-center gap-2">
          <button
            data-testid="run-button"
            className="flex-1 py-3 rounded-md text-sm font-medium mono text-black transition-all btn-glow"
            style={{ background: '#22c55e' }}
          >
            ›RUN
          </button>
          <div className="flex items-center gap-1 px-3 py-3 rounded-md" style={{ background: '#1a1a1a', border: '1px solid #222' }}>
            <span className="w-2 h-2 rounded-full bg-[#22c55e] live-dot"></span>
            <span className="text-xs mono text-[#22c55e]">LIVE</span>
          </div>
        </div>
      </div>
    );
  }

  // Desktop version
  return (
    <div data-testid="left-panel" className="h-full flex flex-col p-4 overflow-hidden">
      <div className="flex items-center gap-2 mb-6">
        <span className="text-xl font-bold tracking-tight text-white mono">NXT8</span>
      </div>

      <div className="flex gap-3 mb-6">
        {LETTERS.map((letter, i) => (
          <div
            key={i}
            className="w-10 h-10 rounded-md flex items-center justify-center text-lg font-bold mono"
            style={{ background: '#1a1a1a', border: '1px solid #222', color: '#e5e5e5', animation: `letterPulse 3s ease-in-out ${i * 0.5}s infinite` }}
          >
            {letter}
          </div>
        ))}
      </div>

      <div className="glass-card p-4 mb-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs text-[#555] mono">AI_INDEX</span>
          <span className={`text-xs mono ${aiChange >= 0 ? 'text-[#22c55e]' : 'text-[#ef4444]'}`}>
            {aiChange >= 0 ? '+' : ''}{aiChange} ▲
          </span>
        </div>
        <div className="text-4xl font-bold text-white mono">{aiIndex}</div>
        <div className="text-xs text-[#555] mt-1 mono">▲ {streak}d_streak</div>
      </div>

      <div className="flex items-center justify-between mb-3">
        <span className="text-xs text-[#555] mono">tasks.nxt — ${totalAmount.toLocaleString()}</span>
        <span className="text-xs text-[#333] mono">{taskCount} tasks</span>
      </div>

      <div className="flex-1 overflow-hidden relative">
        <TaskScroller tasks={tasks} />
      </div>

      <div className="mt-4 flex items-center gap-2">
        <button
          data-testid="run-button-desktop"
          className="flex-1 py-2.5 rounded-md text-sm font-medium mono text-black transition-all btn-glow"
          style={{ background: '#22c55e' }}
        >
          ›RUN
        </button>
        <div className="flex items-center gap-1 px-3 py-2.5 rounded-md" style={{ background: '#1a1a1a', border: '1px solid #222' }}>
          <span className="w-2 h-2 rounded-full bg-[#22c55e] live-dot"></span>
          <span className="text-xs mono text-[#22c55e]">LIVE</span>
        </div>
      </div>
    </div>
  );
}

const defaultTasks = [
  { id: '01', title: 'Send morning plan to the team', priority: 'high', status: 'done', amount: 0 },
  { id: '02', title: 'Client call — Acme Corp', priority: 'critical', status: 'pending', amount: 2400 },
  { id: '03', title: 'Update CRM pipeline', priority: 'medium', status: 'pending', amount: 600 },
  { id: '04', title: 'Review team AI-Index', priority: 'low', status: 'pending', amount: 400 },
  { id: '05', title: 'Submit evening report', priority: 'high', status: 'pending', amount: 200 },
];

const priorityConfig = {
  critical: { icon: '!!', color: '#ef4444', label: 'CRITICAL' },
  high: { icon: '!', color: '#eab308', label: 'HIGH' },
  medium: { icon: '>', color: '#3b82f6', label: 'MEDIUM' },
  low: { icon: '-', color: '#555', label: 'LOW' },
};

function TaskItem({ task, idx }) {
  const p = priorityConfig[task.priority] || priorityConfig.medium;
  const isDone = task.status === 'done';
  const num = String(idx + 1).padStart(2, '0');
  return (
    <div
      data-testid={`task-item-${idx}`}
      className="flex items-start gap-3 py-3 border-b border-[#1a1a1a]"
    >
      <span className="text-xs text-[#333] mono mt-0.5">{num}</span>
      <span className="text-xs mono mt-0.5" style={{ color: p.color }}>
        {isDone ? '✓' : p.icon}
      </span>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-[10px] mono px-1 py-0.5 rounded" style={{ color: p.color, background: `${p.color}15` }}>
            {p.label}
          </span>
        </div>
        <p className={`text-sm mt-1 ${isDone ? 'line-through text-[#555]' : 'text-[#ccc]'}`}>
          {task.title}
        </p>
        {isDone && <span className="text-[10px] text-[#22c55e] mono">✓ done</span>}
      </div>
      {task.amount > 0 && (
        <span className="text-xs text-[#555] mono mt-0.5 shrink-0">${task.amount.toLocaleString()}</span>
      )}
    </div>
  );
}

function TaskScroller({ tasks }) {
  const displayTasks = tasks?.length ? tasks : defaultTasks;

  const renderTask = (task, idx, prefix = '') => (
    <TaskItem key={`${prefix}${task.id || idx}`} task={task} idx={idx} />
  );

  return (
    <div className="task-scroll">
      {displayTasks.map((t, i) => renderTask(t, i, ''))}
      {displayTasks.map((t, i) => renderTask(t, i, 'dup-'))}
    </div>
  );
}
