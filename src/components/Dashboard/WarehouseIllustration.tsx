/**
 * Architectural isometric warehouse cutaway illustration
 * crafted with clean vector geometry matching the dashboard aesthetic.
 */
export function WarehouseIllustration() {
  return (
    <svg
      viewBox="0 0 760 400"
      className="w-full h-full max-h-[340px] select-none"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Isometric warehouse facility overview"
    >
      <defs>
        <pattern
          id="corrugated-left"
          width="6"
          height="10"
          patternUnits="userSpaceOnUse"
          patternTransform="skewY(26)"
        >
          <line x1="0" y1="0" x2="0" y2="10" stroke="#9ca3af" strokeWidth="1.2" opacity="0.55" />
        </pattern>
        <pattern
          id="corrugated-right"
          width="6"
          height="10"
          patternUnits="userSpaceOnUse"
          patternTransform="skewY(-26)"
        >
          <line x1="0" y1="0" x2="0" y2="10" stroke="#6b7280" strokeWidth="1.2" opacity="0.45" />
        </pattern>
        <linearGradient id="roofGrad" x1="180" y1="30" x2="580" y2="230" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="65%" stopColor="#f5f5f4" />
          <stop offset="100%" stopColor="#e7e5e4" />
        </linearGradient>
        <linearGradient id="groundShadow" x1="100" y1="260" x2="660" y2="390" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#78716c" stopOpacity="0.16" />
          <stop offset="50%" stopColor="#57534e" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#78716c" stopOpacity="0.06" />
        </linearGradient>
        <linearGradient id="bayInterior" x1="450" y1="210" x2="600" y2="330" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1c1917" />
          <stop offset="100%" stopColor="#44403c" />
        </linearGradient>
      </defs>

      {/* Ambient ground shadow */}
      <polygon points="48,266 408,396 718,274 378,166" fill="url(#groundShadow)" />

      {/* Main building left wall */}
      <polygon points="118,128 386,262 386,356 118,222" fill="#e5e7eb" stroke="#3f3f46" strokeWidth="1.6" />
      <polygon points="118,128 386,262 386,356 118,222" fill="url(#corrugated-left)" />

      {/* Structural vertical dark columns on left wall */}
      <line x1="252" y1="195" x2="252" y2="289" stroke="#3f3f46" strokeWidth="4" />
      <line x1="120" y1="129" x2="120" y2="223" stroke="#27272a" strokeWidth="3.5" />

      {/* Main building right wall */}
      <polygon points="386,262 652,130 652,226 386,356" fill="#d4d4d8" stroke="#3f3f46" strokeWidth="1.6" />
      <polygon points="386,262 652,130 652,226 386,356" fill="url(#corrugated-right)" />

      {/* Corner steel pillar */}
      <rect x="382" y="259" width="8" height="98" fill="#27272a" />

      {/* Wide open loading dock bay revealing interior racks */}
      <polygon points="434,250 584,176 584,262 434,336" fill="url(#bayInterior)" stroke="#27272a" strokeWidth="3" />
      {/* Roll-up shutter top bar */}
      <polygon points="432,244 586,168 586,184 432,260" fill="#52525b" stroke="#27272a" strokeWidth="1.5" />

      {/* Interior shelving racks visible inside dock */}
      <g opacity="0.9">
        {/* Rack row 1 */}
        <polygon points="452,276 508,248 508,290 452,318" fill="#78716c" fillOpacity="0.45" stroke="#a8a29e" strokeWidth="1" />
        <line x1="452" y1="292" x2="508" y2="264" stroke="#d6d3d1" strokeWidth="1.2" />
        <line x1="452" y1="306" x2="508" y2="278" stroke="#d6d3d1" strokeWidth="1.2" />
        {/* Orange & amber boxes on racks */}
        <polygon points="458,284 472,277 472,286 458,293" fill="#ff6b35" />
        <polygon points="476,275 490,268 490,277 476,284" fill="#e7e5e4" />
        <polygon points="462,299 478,291 478,300 462,308" fill="#facc15" />
        <polygon points="484,288 498,281 498,290 484,297" fill="#d6d3d1" />

        {/* Rack row 2 */}
        <polygon points="520,242 568,218 568,258 520,282" fill="#78716c" fillOpacity="0.4" stroke="#a8a29e" strokeWidth="1" />
        <line x1="520" y1="258" x2="568" y2="234" stroke="#d6d3d1" strokeWidth="1.2" />
        <polygon points="528,249 542,242 542,251 528,258" fill="#e7e5e4" />
        <polygon points="546,240 558,234 558,243 546,249" fill="#ff6b35" />
        <polygon points="532,265 548,257 548,266 532,274" fill="#d6d3d1" />
      </g>

      {/* Roof slab */}
      <polygon points="114,126 382,24 656,128 386,262" fill="url(#roofGrad)" stroke="#3f3f46" strokeWidth="2.2" />
      {/* Roof seam line */}
      <line x1="252" y1="194" x2="516" y2="75" stroke="#52525b" strokeWidth="1.4" strokeDasharray="6 4" />
      <line x1="114" y1="126" x2="386" y2="262" stroke="#27272a" strokeWidth="2.8" />
      <line x1="386" y1="262" x2="656" y2="128" stroke="#27272a" strokeWidth="2.8" />

      {/* Rooftop HVAC Unit 1 (left corner) */}
      <g transform="translate(128,82)">
        <polygon points="0,16 26,4 48,14 22,26" fill="#f4f4f5" stroke="#3f3f46" strokeWidth="1.4" />
        <polygon points="0,16 22,26 22,52 0,42" fill="#d4d4d8" stroke="#3f3f46" strokeWidth="1.4" />
        <polygon points="22,26 48,14 48,40 22,52" fill="#a1a1aa" stroke="#3f3f46" strokeWidth="1.4" />
        <rect x="6" y="26" width="12" height="10" transform="skewY(25)" fill="#52525b" />
        <ellipse cx="35" cy="30" rx="6" ry="8" fill="#52525b" stroke="#27272a" strokeWidth="1" />
      </g>

      {/* Rooftop HVAC Unit 2 (center-front) */}
      <g transform="translate(316,136)">
        <polygon points="0,12 22,2 40,10 18,20" fill="#fafafa" stroke="#3f3f46" strokeWidth="1.2" />
        <polygon points="0,12 18,20 18,36 0,28" fill="#d4d4d8" stroke="#3f3f46" strokeWidth="1.2" />
        <polygon points="18,20 40,10 40,26 18,36" fill="#71717a" stroke="#3f3f46" strokeWidth="1.2" />
        <ellipse cx="18" cy="10" rx="5" ry="2.8" fill="#3f3f46" />
      </g>

      {/* Rooftop Vents & Cooling Towers */}
      <g transform="translate(278,94)">
        <polygon points="0,10 18,2 34,9 16,17" fill="#e4e4e7" stroke="#3f3f46" strokeWidth="1.2" />
        <polygon points="0,10 16,17 16,32 0,25" fill="#cbd5e1" stroke="#3f3f46" strokeWidth="1.2" />
        <polygon points="16,17 34,9 34,24 16,32" fill="#94a3b8" stroke="#3f3f46" strokeWidth="1.2" />
      </g>

      <g transform="translate(428,60)">
        <polygon points="0,12 24,1 44,10 20,21" fill="#ffffff" stroke="#3f3f46" strokeWidth="1.2" />
        <polygon points="0,12 20,21 20,40 0,31" fill="#e4e4e7" stroke="#3f3f46" strokeWidth="1.2" />
        <polygon points="20,21 44,10 44,29 20,40" fill="#a1a1aa" stroke="#3f3f46" strokeWidth="1.2" />
        {/* Tiny solar/duct pipe */}
        <line x1="20" y1="40" x2="20" y2="56" stroke="#52525b" strokeWidth="1.8" />
        <line x1="40" y1="28" x2="40" y2="48" stroke="#52525b" strokeWidth="1.8" />
      </g>

      {/* Rooftop subtle coral safety marker */}
      <circle cx="386" cy="240" r="4" fill="#ff6b35" />

      {/* Exterior Pallet Stack 1 (front-left) */}
      <g transform="translate(116,222)">
        <polygon points="0,16 32,2 68,20 36,34" fill="#f5f5f4" stroke="#57534e" strokeWidth="1.2" />
        <polygon points="0,16 36,34 36,78 0,60" fill="#d6d3d1" stroke="#57534e" strokeWidth="1.2" />
        <polygon points="36,34 68,20 68,64 36,78" fill="#a8a29e" stroke="#57534e" strokeWidth="1.2" />
        <line x1="0" y1="36" x2="36" y2="54" stroke="#78716c" strokeWidth="1" />
        <line x1="36" y1="54" x2="68" y2="40" stroke="#78716c" strokeWidth="1" />
      </g>

      {/* Exterior Pallet Stack 2 (mid-left) */}
      <g transform="translate(178,248)">
        <polygon points="0,18 36,2 76,22 40,38" fill="#ffffff" stroke="#57534e" strokeWidth="1.2" />
        <polygon points="0,18 40,38 40,86 0,66" fill="#e7e5e4" stroke="#57534e" strokeWidth="1.2" />
        <polygon points="40,38 76,22 76,70 40,86" fill="#a8a29e" stroke="#57534e" strokeWidth="1.2" />
        <line x1="0" y1="42" x2="40" y2="62" stroke="#78716c" strokeWidth="1" />
        <line x1="40" y1="62" x2="76" y2="46" stroke="#78716c" strokeWidth="1" />
        {/* Strapping bands */}
        <line x1="18" y1="27" x2="18" y2="75" stroke="#57534e" strokeWidth="1" strokeDasharray="3 2" />
        <line x1="58" y1="30" x2="58" y2="78" stroke="#57534e" strokeWidth="1" strokeDasharray="3 2" />
      </g>

      {/* Exterior Pallet Stack 3 (near corner) */}
      <g transform="translate(248,278)">
        <polygon points="0,16 32,2 64,18 32,32" fill="#fafaf9" stroke="#57534e" strokeWidth="1.2" />
        <polygon points="0,16 32,32 32,74 0,58" fill="#d6d3d1" stroke="#57534e" strokeWidth="1.2" />
        <polygon points="32,32 64,18 64,60 32,74" fill="#a8a29e" stroke="#57534e" strokeWidth="1.2" />
        <line x1="16" y1="24" x2="16" y2="66" stroke="#ff6b35" strokeWidth="1.4" opacity="0.8" />
      </g>

      {/* Foreground shipping crates */}
      <g transform="translate(306,304)">
        <polygon points="0,14 28,2 56,16 28,28" fill="#ffffff" stroke="#57534e" strokeWidth="1.1" />
        <polygon points="0,14 28,28 28,60 0,46" fill="#e7e5e4" stroke="#57534e" strokeWidth="1.1" />
        <polygon points="28,28 56,16 56,48 28,60" fill="#a8a29e" stroke="#57534e" strokeWidth="1.1" />
      </g>

      {/* Side dock pallets (right) */}
      <g transform="translate(474,312)">
        <polygon points="0,14 28,2 56,16 28,28" fill="#f5f5f4" stroke="#57534e" strokeWidth="1.1" />
        <polygon points="0,14 28,28 28,54 0,40" fill="#d6d3d1" stroke="#57534e" strokeWidth="1.1" />
        <polygon points="28,28 56,16 56,42 28,54" fill="#a8a29e" stroke="#57534e" strokeWidth="1.1" />
      </g>

      {/* Subtle architectural entrance sign plate */}
      <polygon points="402,276 420,267 420,280 402,289" fill="#ffffff" stroke="#3f3f46" strokeWidth="1.2" />
      <circle cx="411" cy="278" r="2.2" fill="#0097a7" />
    </svg>
  );
}
