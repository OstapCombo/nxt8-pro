export function NIcon({ type }) {
  if (type === "index") return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <polyline points="1,12 5,8 8,10 12,4 15,6" stroke="#2B7FFF" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
      <circle cx="15" cy="6" r="1.2" fill="#2B7FFF"/>
    </svg>
  );
  if (type === "deal") return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <rect x="1.5" y="4.5" width="13" height="9" rx="1.5" stroke="#FF6B00" strokeWidth="1.1"/>
      <path d="M5 4.5V3.5C5 2.67 5.67 2 6.5 2h3C10.33 2 11 2.67 11 3.5v1" stroke="#FF6B00" strokeWidth="1.1" strokeLinecap="round"/>
      <line x1="8" y1="7" x2="8" y2="11" stroke="#FF6B00" strokeWidth="1.1" strokeLinecap="round"/>
      <line x1="6" y1="9" x2="10" y2="9" stroke="#FF6B00" strokeWidth="1.1" strokeLinecap="round"/>
    </svg>
  );
  if (type === "ai") return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <rect x="3" y="4" width="10" height="8" rx="2" stroke="#2B7FFF" strokeWidth="1.1"/>
      <circle cx="5.5" cy="8" r="1" fill="#2B7FFF"/><circle cx="8" cy="8" r="1" fill="#2B7FFF"/><circle cx="10.5" cy="8" r="1" fill="#2B7FFF"/>
      <line x1="5" y1="4" x2="5" y2="2.5" stroke="#2B7FFF" strokeWidth="1.1" strokeLinecap="round"/>
      <line x1="8" y1="4" x2="8" y2="2.5" stroke="#2B7FFF" strokeWidth="1.1" strokeLinecap="round"/>
      <line x1="11" y1="4" x2="11" y2="2.5" stroke="#2B7FFF" strokeWidth="1.1" strokeLinecap="round"/>
    </svg>
  );
  if (type === "report") return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <rect x="3" y="1.5" width="10" height="13" rx="1.5" stroke="#22D3A5" strokeWidth="1.1"/>
      <line x1="5.5" y1="5.5" x2="10.5" y2="5.5" stroke="#22D3A5" strokeWidth="1.1" strokeLinecap="round"/>
      <line x1="5.5" y1="8" x2="10.5" y2="8" stroke="#22D3A5" strokeWidth="1.1" strokeLinecap="round"/>
      <line x1="5.5" y1="10.5" x2="8.5" y2="10.5" stroke="#22D3A5" strokeWidth="1.1" strokeLinecap="round"/>
    </svg>
  );
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <polygon points="8,1.5 10,6 15,6 11,9.5 12.5,14.5 8,11.5 3.5,14.5 5,9.5 1,6 6,6" stroke="#FF6B00" strokeWidth="1.1" strokeLinejoin="round" fill="none"/>
    </svg>
  );
}
