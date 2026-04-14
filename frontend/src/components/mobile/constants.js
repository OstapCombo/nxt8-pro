export const TICKER_DATA = [
  { t: "NXT8.BUSINESS", c: "ti-brand" },
  { t: "Welcome! NXT8 — the first AI ecosystem that trains your team and measures results in revenue every day", c: "ti-dim" },
  { t: "AI-INDEX:", c: "ti-blue" },
  { t: "Alex M. \u25B2 9.1 +0.4", c: "ti-pos" },
  { t: "|", c: "ti-sep" },
  { t: "Sophie L. \u2192 7.8", c: "ti-dim" },
  { t: "|", c: "ti-sep" },
  { t: "Peter K. \u25BC 4.2 -1.2", c: "ti-neg" },
  { t: "Deals: 3 | $34,000", c: "ti-pos" },
  { t: "Avg AI-Index: 7.4 \u25B2", c: "ti-pos" },
  { t: "ORACLE: \u00ABTeam above average\u00BB", c: "ti-brand" },
  { t: "Maria K. \u2014 onboarding started", c: "ti-dim" },
  { t: "NXT8 \u2014 the standard of work in the AI era", c: "ti-brand" },
];

export const PRIO_COLOR = {
  critical: "#FF4B6B", high: "#FF6B00", medium: "#60A5FA", low: "rgba(255,255,255,0.28)",
  CRITICAL: "#FF4B6B", HIGH: "#FF6B00", MEDIUM: "#60A5FA", LOW: "rgba(255,255,255,0.28)",
};

export const PRIO_SYM = {
  critical: "!!", high: "!", medium: ">", low: "-",
  CRITICAL: "!!", HIGH: "!", MEDIUM: ">", LOW: "-",
};

export const AGENTS = [
  { id: 'zeus', name: 'Zeus', title: 'Coordinator', color: '#f97316' },
  { id: 'socrates', name: 'Socrates', title: 'Performance AI', color: '#10b981' },
  { id: 'plutus', name: 'Plutus', title: 'CFO', color: '#22c55e' },
  { id: 'hermes', name: 'Hermes', title: 'COO', color: '#06b6d4' },
  { id: 'themis', name: 'Themis', title: 'Legal AI', color: '#a855f7' },
  { id: 'athena', name: 'Athena', title: 'Data Analyst', color: '#3b82f6' },
  { id: 'aphrodite', name: 'Aphrodite', title: 'Marketing', color: '#eab308' },
  { id: 'astrea', name: 'Astrea', title: 'HR AI', color: '#ec4899' },
];

export const MOCK_TEAM = [
  { name: 'Alex M.', role: 'boss', position: 'CEO' },
  { name: 'Sophie L.', role: 'manager', position: 'Sales Lead' },
  { name: 'Peter K.', role: 'employee', position: 'Sales Rep' },
  { name: 'Maria K.', role: 'employee', position: 'Junior Dev' },
];

export const NOTIF_ICONS_DATA = [
  { cls: "ni-b", title: "AI-Index updated: 8.1", sub: "Alex M. \u2022 +0.4 this week", time: "2m", type: "index" },
  { cls: "ni-o", title: "Deal Acme Corp closed", sub: "$2,400 \u2192 pipeline", time: "15m", type: "deal" },
  { cls: "ni-b", title: "Zeus AI: new recommendation", sub: "Improve lead response speed", time: "1h", type: "ai" },
  { cls: "ni-g", title: "Team report ready", sub: "5 tasks \u2022 3 completed", time: "2h", type: "report" },
  { cls: "ni-o", title: "Streak 14 days!", sub: "Month record \u2014 keep going!", time: "3h", type: "streak" },
];

export const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
