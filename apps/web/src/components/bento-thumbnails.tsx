export function ThumbYourWrapped() {
  return (
    <svg viewBox="0 0 64 64" className="h-12 w-12 shrink-0" aria-hidden="true">
      <defs>
        <radialGradient id="tw-g" cx="50%" cy="50%" r="60%">
          <stop offset="0%" stopColor="#8fd65b" />
          <stop offset="45%" stopColor="#4fd1c5" />
          <stop offset="80%" stopColor="#6246ea" />
          <stop offset="100%" stopColor="#141418" />
        </radialGradient>
      </defs>
      <rect width="64" height="64" rx="6" fill="#141418" />
      <ellipse cx="32" cy="10" rx="34" ry="14" fill="none" stroke="url(#tw-g)" strokeWidth="5" opacity="0.85" />
      <ellipse cx="32" cy="54" rx="34" ry="14" fill="none" stroke="url(#tw-g)" strokeWidth="5" opacity="0.85" />
      <text x="32" y="39" textAnchor="middle" fill="#b8b6ff" fontSize="21" fontWeight="900" fontStyle="italic" letterSpacing="-1">
        2026
      </text>
    </svg>
  );
}

export function ThumbParty() {
  return (
    <svg viewBox="0 0 64 64" className="h-12 w-12 shrink-0" aria-hidden="true">
      <defs>
        <linearGradient id="tp-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#8fd65b" />
          <stop offset="50%" stopColor="#ff6b4a" />
          <stop offset="100%" stopColor="#6246ea" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="6" fill="#15151b" />
      <circle cx="32" cy="32" r="24" fill="none" stroke="url(#tp-g)" strokeWidth="3" opacity="0.85" />
      <circle cx="32" cy="32" r="15" fill="none" stroke="#4fd1c5" strokeWidth="2" opacity="0.7" />
      <circle cx="20" cy="21" r="7" fill="#1b1b22" stroke="#b8b6ff" strokeWidth="1.6" />
      <circle cx="20" cy="19.5" r="2.2" fill="#f4f4f8" />
      <path d="M16.5 24.5c1.5-1.5 5.5-1.5 7 0" stroke="#f4f4f8" strokeWidth="1.4" fill="none" />
      <circle cx="43" cy="24" r="7" fill="#1b1b22" stroke="#8fd65b" strokeWidth="1.6" />
      <circle cx="43" cy="22.5" r="2.2" fill="#f4f4f8" />
      <path d="M39.5 27.5c1.5-1.5 5.5-1.5 7 0" stroke="#f4f4f8" strokeWidth="1.4" fill="none" />
      <circle cx="34" cy="45" r="7" fill="#1b1b22" stroke="#f3b54a" strokeWidth="1.6" />
      <circle cx="34" cy="43.5" r="2.2" fill="#f4f4f8" />
      <path d="M30.5 48.5c1.5-1.5 5.5-1.5 7 0" stroke="#f4f4f8" strokeWidth="1.4" fill="none" />
    </svg>
  );
}

export function ThumbTopModels() {
  return (
    <svg viewBox="0 0 64 64" className="h-12 w-12 shrink-0" aria-hidden="true">
      <defs>
        <linearGradient id="tm-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f3b54a" />
          <stop offset="45%" stopColor="#4fd1c5" />
          <stop offset="100%" stopColor="#6246ea" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="6" fill="#181820" />
      <path d="M0 36 Q18 24 34 32 T64 26 L64 64 L0 64 Z" fill="url(#tm-g)" opacity="0.35" />
      <text x="6" y="17" fill="#ff8f6b" fontSize="8.5" fontWeight="900">Your Top</text>
      <text x="6" y="27" fill="#ff8f6b" fontSize="8.5" fontWeight="900">Models</text>
      <text x="32" y="57" textAnchor="middle" fill="#8ae7e0" fontSize="22" fontWeight="900" fontStyle="italic" letterSpacing="-1.5">
        2026
      </text>
    </svg>
  );
}

export function ThumbChaos() {
  return (
    <svg viewBox="0 0 64 64" className="h-12 w-12 shrink-0" aria-hidden="true">
      <defs>
        <radialGradient id="tc-g" cx="75%" cy="25%" r="70%">
          <stop offset="0%" stopColor="#8fd65b" />
          <stop offset="50%" stopColor="#4fd1c5" />
          <stop offset="100%" stopColor="#17171f" />
        </radialGradient>
      </defs>
      <rect width="64" height="64" rx="6" fill="url(#tc-g)" />
      <rect x="6" y="6" width="52" height="52" rx="8" fill="#17171f" opacity="0.86" />
      <path d="M35 16 L22 35 L32 35 L27 49 L43 29 L33 29 Z" fill="none" stroke="#c5c4ff" strokeWidth="2.6" strokeLinejoin="round" />
    </svg>
  );
}

export function ThumbInvestigate() {
  return (
    <svg viewBox="0 0 64 64" className="h-12 w-12 shrink-0" aria-hidden="true">
      <defs>
        <radialGradient id="ti-g" cx="50%" cy="50%" r="65%">
          <stop offset="0%" stopColor="#f3b54a" />
          <stop offset="52%" stopColor="#ff6b4a" />
          <stop offset="100%" stopColor="#121218" />
        </radialGradient>
      </defs>
      <rect width="64" height="64" rx="6" fill="#13131b" />
      <circle cx="32" cy="32" r="24" fill="url(#ti-g)" opacity="0.28" />
      <circle cx="29" cy="29" r="12" fill="none" stroke="#f3b54a" strokeWidth="2.6" />
      <path d="M38 38 L49 49" stroke="#ff6b4a" strokeWidth="3.2" strokeLinecap="round" />
      <text x="29" y="34" textAnchor="middle" fill="#ffd27d" fontSize="13" fontWeight="900" fontFamily="monospace">
        {'}'}
      </text>
    </svg>
  );
}

export function ThumbRitmo() {
  return (
    <svg viewBox="0 0 64 64" className="h-12 w-12 shrink-0" aria-hidden="true">
      <defs>
        <radialGradient id="tr-g" cx="80%" cy="20%" r="80%">
          <stop offset="0%" stopColor="#8fd65b" />
          <stop offset="45%" stopColor="#4fd1c5" />
          <stop offset="100%" stopColor="#17171f" />
        </radialGradient>
      </defs>
      <rect width="64" height="64" rx="6" fill="url(#tr-g)" />
      <circle cx="28" cy="36" r="24" fill="#16161e" opacity="0.85" />
      <path d="M24 42V22l16-4v20" fill="none" stroke="#b8b6ff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="20" cy="42" r="4.5" fill="none" stroke="#b8b6ff" strokeWidth="2.8" />
      <circle cx="36" cy="38" r="4.5" fill="none" stroke="#b8b6ff" strokeWidth="2.8" />
    </svg>
  );
}

export function ThumbVoice() {
  return (
    <svg viewBox="0 0 64 64" className="h-12 w-12 shrink-0" aria-hidden="true">
      <defs>
        <radialGradient id="tv-g" cx="25%" cy="75%" r="80%">
          <stop offset="0%" stopColor="#ff6b4a" />
          <stop offset="48%" stopColor="#8fd65b" />
          <stop offset="100%" stopColor="#181820" />
        </radialGradient>
      </defs>
      <rect width="64" height="64" rx="6" fill="url(#tv-g)" />
      <circle cx="32" cy="30" r="22" fill="#181820" opacity="0.72" />
      <path d="M22 30a10 10 0 0 1 20 0M26 30a6 6 0 0 1 12 0" fill="none" stroke="#ff7d5e" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="32" cy="31" r="3" fill="#ff7d5e" />
      <path d="M32 34v11" stroke="#ff7d5e" strokeWidth="2.8" strokeLinecap="round" />
    </svg>
  );
}

export function ThumbRepo() {
  return (
    <svg viewBox="0 0 64 64" className="h-12 w-12 shrink-0" aria-hidden="true">
      <defs>
        <radialGradient id="tgb-g" cx="80%" cy="20%" r="85%">
          <stop offset="0%" stopColor="#8fd65b" />
          <stop offset="55%" stopColor="#3b5224" />
          <stop offset="100%" stopColor="#16161c" />
        </radialGradient>
      </defs>
      <rect width="64" height="64" rx="6" fill="url(#tgb-g)" />
      <path d="M16 20h14a4 4 0 0 1 4 4v24a3 3 0 0 0-3-3H16zM48 20H34a4 4 0 0 0-4 4v24a3 3 0 0 1 3-3h15z" fill="none" stroke="#9be564" strokeWidth="2.5" strokeLinejoin="round" />
    </svg>
  );
}

export function ThumbGlobal() {
  return (
    <svg viewBox="0 0 64 64" className="h-12 w-12 shrink-0" aria-hidden="true">
      <defs>
        <linearGradient id="tgl-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#4fd1c5" />
          <stop offset="50%" stopColor="#6246ea" />
          <stop offset="100%" stopColor="#141418" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="6" fill="#141418" />
      <path d="M0 30 Q20 18 42 28 T64 22 L64 42 Q40 34 0 44 Z" fill="url(#tgl-g)" opacity="0.55" />
      <text x="6" y="16" fill="#b8b6ff" fontSize="8" fontWeight="900">Top Builders</text>
      <text x="6" y="25" fill="#b8b6ff" fontSize="8" fontWeight="900">Global</text>
      <text x="32" y="57" textAnchor="middle" fill="#c5c4ff" fontSize="21" fontWeight="900" fontStyle="italic" letterSpacing="-1.5">
        2026
      </text>
    </svg>
  );
}

export function HeroWavesBackdrop() {
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 680 260" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <radialGradient id="hw-top" cx="50%" cy="0%" r="65%">
          <stop offset="0%" stopColor="#8fd65b" stopOpacity="0.72" />
          <stop offset="28%" stopColor="#6246ea" stopOpacity="0.62" />
          <stop offset="56%" stopColor="#9be564" stopOpacity="0.32" />
          <stop offset="82%" stopColor="#3b2d98" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#15151a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="hw-bot" cx="50%" cy="100%" r="65%">
          <stop offset="0%" stopColor="#9be564" stopOpacity="0.78" />
          <stop offset="30%" stopColor="#7c5cff" stopOpacity="0.65" />
          <stop offset="58%" stopColor="#4fd1c5" stopOpacity="0.34" />
          <stop offset="85%" stopColor="#3b2d98" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#15151a" stopOpacity="0" />
        </radialGradient>
        <filter id="hw-blur"><feGaussianBlur stdDeviation="8" /></filter>
      </defs>
      <g filter="url(#hw-blur)">
        <ellipse cx="340" cy="-10" rx="220" ry="118" fill="url(#hw-top)" />
        <ellipse cx="340" cy="-6" rx="155" ry="80" fill="none" stroke="#8fd65b" strokeOpacity="0.48" strokeWidth="14" />
        <ellipse cx="340" cy="-6" rx="95" ry="48" fill="none" stroke="#b8b6ff" strokeOpacity="0.55" strokeWidth="12" />
        <ellipse cx="340" cy="272" rx="260" ry="132" fill="url(#hw-bot)" />
        <ellipse cx="340" cy="268" rx="195" ry="96" fill="none" stroke="#8fd65b" strokeOpacity="0.5" strokeWidth="16" />
        <ellipse cx="340" cy="268" rx="135" ry="64" fill="none" stroke="#b8b6ff" strokeOpacity="0.6" strokeWidth="14" />
      </g>
    </svg>
  );
}
