export default function SiteThumbnail({ seed = 0, className = 'w-11 h-11' }) {
  const palettes = [
    { sky: '#dbeafe', roof: '#0f172a', wall: '#f8fafc', window: '#38bdf8', accent: '#0ea5e9' },
    { sky: '#ccfbf1', roof: '#1e293b', wall: '#ffffff', window: '#2dd4bf', accent: '#14b8a6' },
    { sky: '#ede9fe', roof: '#1e1b4b', wall: '#f8fafc', window: '#818cf8', accent: '#6366f1' },
    { sky: '#e0f2fe', roof: '#0c4a6e', wall: '#ffffff', window: '#38bdf8', accent: '#0284c7' },
  ];
  const p = palettes[Math.abs(seed) % palettes.length];

  return (
    <div
      className={`${className} rounded-xl overflow-hidden border border-slate-200/80 shrink-0 shadow-xs`}
      style={{ background: `linear-gradient(135deg, ${p.sky}, #ffffff)` }}
    >
      <svg viewBox="0 0 64 48" className="w-full h-full" fill="none">
        {/* Ground */}
        <rect x="0" y="38" width="64" height="10" fill="#e2e8f0" />
        {/* Modern Villa Body */}
        <rect x="10" y="20" width="30" height="18" rx="1.5" fill={p.wall} stroke="#cbd5e1" strokeWidth="1" />
        <rect x="36" y="14" width="18" height="24" rx="1.5" fill={p.wall} stroke="#cbd5e1" strokeWidth="1" />
        {/* Flat Modern Roofs */}
        <rect x="8" y="18" width="34" height="3" rx="1" fill={p.roof} />
        <rect x="34" y="12" width="22" height="3" rx="1" fill={p.roof} />
        {/* Glowing Smart Windows */}
        <rect x="14" y="24" width="9" height="8" rx="1" fill={p.window} fillOpacity="0.85" />
        <rect x="26" y="24" width="7" height="14" rx="1" fill={p.accent} fillOpacity="0.35" />
        <rect x="40" y="18" width="10" height="7" rx="1" fill={p.window} fillOpacity="0.9" />
        <rect x="40" y="28" width="10" height="7" rx="1" fill={p.window} fillOpacity="0.65" />
        {/* Tree accent */}
        <circle cx="7" cy="33" r="4" fill="#34d399" fillOpacity="0.7" />
      </svg>
    </div>
  );
}
