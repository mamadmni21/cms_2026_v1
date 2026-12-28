interface PartSchematicProps {
  iconKey: string;
  itemCode: string;
  photoUrl?: string;
  alt: string;
  className?: string;
}

export function PartSchematic({ iconKey, itemCode, photoUrl, alt, className = '' }: PartSchematicProps) {
  if (photoUrl) {
    return (
      <div className={`relative w-full h-full overflow-hidden rounded-md bg-slate-100 border border-slate-200 ${className}`}>
        <img
          src={photoUrl}
          alt={alt}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative w-full h-full rounded-md bg-slate-50 border border-slate-200 flex flex-col items-center justify-center p-2 select-none ${className}`}
      title={alt}
    >
      <svg
        viewBox="0 0 120 90"
        className="w-full h-full max-w-[116px] max-h-[82px]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <pattern id={`grid-${iconKey}`} width="12" height="12" patternUnits="userSpaceOnUse">
            <path d="M 12 0 L 0 0 0 12" fill="none" stroke="#e2e8f0" strokeWidth="0.6" />
          </pattern>
        </defs>
        <rect width="120" height="90" fill={`url(#grid-${iconKey})`} rx="4" />

        {iconKey === 'flange' && (
          <g transform="translate(60,45)">
            <ellipse cx="0" cy="0" rx="30" ry="34" fill="#ea580c" fillOpacity="0.18" stroke="#c2410c" strokeWidth="2.2" />
            <circle cx="0" cy="0" r="15" fill="#f8fafc" stroke="#334155" strokeWidth="2.2" />
            <circle cx="0" cy="-24" r="4.5" fill="#f8fafc" stroke="#334155" strokeWidth="1.8" />
            <circle cx="0" cy="24" r="4.5" fill="#f8fafc" stroke="#334155" strokeWidth="1.8" />
            <circle cx="0" cy="0" r="10.5" stroke="#0097a7" strokeWidth="1.2" strokeDasharray="3 2" />
          </g>
        )}

        {iconKey === 'die_set' && (
          <g transform="translate(26,18)">
            <rect x="6" y="4" width="56" height="14" rx="2" fill="#cbd5e1" stroke="#334155" strokeWidth="2" />
            <rect x="14" y="18" width="8" height="22" fill="#0097a7" fillOpacity="0.35" stroke="#0f766e" strokeWidth="1.8" />
            <rect x="46" y="18" width="8" height="22" fill="#0097a7" fillOpacity="0.35" stroke="#0f766e" strokeWidth="1.8" />
            <rect x="26" y="22" width="16" height="12" rx="1" fill="#475569" />
            <rect x="4" y="40" width="60" height="14" rx="2" fill="#94a3b8" stroke="#334155" strokeWidth="2" />
          </g>
        )}

        {iconKey === 'fan_cap' && (
          <g transform="translate(60,45)">
            <circle cx="0" cy="0" r="30" fill="#e2e8f0" stroke="#334155" strokeWidth="2" />
            <circle cx="0" cy="0" r="22" stroke="#0097a7" strokeWidth="1.4" strokeDasharray="4 3" />
            <path d="M0 -8 C10 -18, 22 -8, 12 2 Z" fill="#475569" />
            <path d="M8 0 C18 10, 8 22, -2 12 Z" fill="#475569" />
            <path d="M0 8 C-10 18, -22 8, -12 -2 Z" fill="#475569" />
            <path d="M-8 0 C-18 -10, -8 -22, 2 -12 Z" fill="#475569" />
            <circle cx="0" cy="0" r="6" fill="#0097a7" stroke="#0f172a" strokeWidth="1.4" />
          </g>
        )}

        {iconKey === 'bearing' && (
          <g transform="translate(60,45)">
            <circle cx="0" cy="0" r="30" fill="#cbd5e1" stroke="#334155" strokeWidth="2.2" />
            <circle cx="0" cy="0" r="23" fill="#f8fafc" stroke="#334155" strokeWidth="1.6" />
            <circle cx="0" cy="0" r="12" fill="#cbd5e1" stroke="#334155" strokeWidth="2" />
            <circle cx="0" cy="0" r="7" fill="#ffffff" stroke="#0097a7" strokeWidth="1.6" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <circle
                key={deg}
                cx={Math.cos((deg * Math.PI) / 180) * 17.5}
                cy={Math.sin((deg * Math.PI) / 180) * 17.5}
                r="3.2"
                fill="#475569"
              />
            ))}
          </g>
        )}

        {iconKey === 'motor' && (
          <g transform="translate(22,22)">
            <rect x="6" y="8" width="52" height="32" rx="3" fill="#334155" stroke="#0f172a" strokeWidth="1.8" />
            <line x1="14" y1="14" x2="50" y2="14" stroke="#94a3b8" strokeWidth="1.5" />
            <line x1="14" y1="21" x2="50" y2="21" stroke="#94a3b8" strokeWidth="1.5" />
            <line x1="14" y1="28" x2="50" y2="28" stroke="#94a3b8" strokeWidth="1.5" />
            <line x1="14" y1="35" x2="50" y2="35" stroke="#94a3b8" strokeWidth="1.5" />
            <rect x="58" y="18" width="16" height="12" fill="#0097a7" stroke="#0f172a" strokeWidth="1.6" />
            <rect x="18" y="0" width="22" height="8" rx="1" fill="#64748b" stroke="#0f172a" strokeWidth="1.4" />
            <rect x="8" y="40" width="48" height="6" fill="#475569" />
          </g>
        )}

        {iconKey === 'sensor' && (
          <g transform="translate(22,30)">
            <rect x="12" y="8" width="48" height="14" rx="2" fill="#94a3b8" stroke="#334155" strokeWidth="1.8" />
            <rect x="60" y="10" width="14" height="10" rx="1" fill="#0284c7" stroke="#0c4a6e" strokeWidth="1.5" />
            <rect x="26" y="4" width="6" height="22" fill="#475569" />
            <rect x="38" y="4" width="6" height="22" fill="#475569" />
            <path d="M12 15 H2 C0 15 0 24 8 24" stroke="#0f172a" strokeWidth="2.2" fill="none" />
          </g>
        )}

        {iconKey === 'valve' && (
          <g transform="translate(24,20)">
            <rect x="10" y="18" width="52" height="24" rx="2" fill="#cbd5e1" stroke="#334155" strokeWidth="1.8" />
            <rect x="2" y="22" width="8" height="16" rx="1" fill="#0f172a" />
            <rect x="62" y="22" width="8" height="16" rx="1" fill="#0284c7" />
            <rect x="18" y="6" width="14" height="12" rx="1" fill="#0097a7" stroke="#0f172a" strokeWidth="1.4" />
            <circle cx="24" cy="30" r="3.5" fill="#475569" />
            <circle cx="36" cy="30" r="3.5" fill="#475569" />
            <circle cx="48" cy="30" r="3.5" fill="#475569" />
          </g>
        )}

        {iconKey === 'cylinder' && (
          <g transform="translate(18,24)">
            <rect x="10" y="6" width="46" height="30" rx="3" fill="#e2e8f0" stroke="#334155" strokeWidth="2" />
            <rect x="56" y="16" width="26" height="10" rx="1" fill="#94a3b8" stroke="#334155" strokeWidth="1.6" />
            <circle cx="20" cy="14" r="3" fill="#0097a7" />
            <circle cx="46" cy="14" r="3" fill="#0097a7" />
            <line x1="18" y1="28" x2="48" y2="28" stroke="#64748b" strokeWidth="1.8" />
          </g>
        )}

        {!['flange', 'die_set', 'fan_cap', 'bearing', 'motor', 'sensor', 'valve', 'cylinder'].includes(iconKey) && (
          <g transform="translate(30,18)">
            <rect x="8" y="8" width="44" height="38" rx="4" fill="#e0f7fa" stroke="#0097a7" strokeWidth="2" />
            <path d="M18 22 H42 M18 30 H38 M18 38 H32" stroke="#0f766e" strokeWidth="2" strokeLinecap="round" />
            <circle cx="44" cy="38" r="5" fill="#0097a7" />
          </g>
        )}
      </svg>
      <span className="font-mono text-[9px] text-slate-500 mt-1 truncate max-w-full">
        {itemCode}
      </span>
    </div>
  );
}
