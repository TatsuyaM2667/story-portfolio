/** 雨の法政二高（ペン画風の SVG）。public/assets/art/school_hosei.png が無いときの代わり */

const INK = '#0b0b0d', PAPER = '#f3efe6';
const full = { width: '100%', height: '100%', display: 'block' } as const;

function rainLines(w: number, h: number, n: number, seed = 1, slant = -8) {
  let d = '';
  let s = seed;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < n; i++) {
    const x = r() * (w + 40), y = r() * h, l = 18 + r() * 30;
    d += `M${x.toFixed(0)} ${y.toFixed(0)} l${slant} ${l.toFixed(0)} `;
  }
  return d;
}

/** 雨の法政二高。校舎・時計塔・校門の銘板 */
export function SchoolArt() {
  const windows: string[] = [];
  for (let c = 0; c < 16; c++) for (let r = 0; r < 3; r++) windows.push(`M${200 + c * 38} ${112 + r * 62} h24 v38 h-24 Z`);
  return (
    <svg viewBox="0 0 960 405" preserveAspectRatio="xMidYMid slice" style={full} role="img" aria-label="雨の日の法政二高の校舎と校門">
      <rect width="960" height="405" fill="#c8c6c0" />
      <g stroke={INK} strokeLinejoin="round">
        <rect x="440" y="38" width="120" height="66" fill={PAPER} strokeWidth="4" />
        <circle cx="500" cy="70" r="20" fill={PAPER} strokeWidth="3" />
        <path d="M500 70 L500 56 M500 70 L510 76" strokeWidth="2.5" />
        <rect x="180" y="96" width="640" height="214" fill={PAPER} strokeWidth="4" />
        <path d="M180 166 H820 M180 228 H820 M176 96 H824" strokeWidth="2" />
        <path d={windows.join(' ')} fill={INK} strokeWidth="1" />
        <path d={windows.map((w) => w.replace(/M(\d+) (\d+).*/, (_m, x, y) => `M${+x + 5} ${+y + 6} l6 26`)).join(' ')} stroke={PAPER} strokeWidth="1.5" />
        <path d="M470 310 v-50 h60 v50" fill={INK} strokeWidth="3" />
        <path d="M0 312 H960" strokeWidth="4" />
        <path d="M0 330 H960 M0 352 H960 M0 378 H960" stroke={INK} strokeWidth="1" strokeDasharray="30 14" opacity=".6" />
        {/* 木 */}
        <path d="M40 300 q-30 -40 0 -80 q10 -40 50 -30 q40 -10 50 30 q30 40 -10 80 Z M860 300 q-30 -40 0 -80 q10 -40 50 -30 q40 -10 50 30 q30 40 -10 80 Z" fill={INK} strokeWidth="2" />
        {/* 校門 */}
        <rect x="110" y="214" width="40" height="160" fill={PAPER} strokeWidth="4" />
        <rect x="806" y="214" width="40" height="160" fill={PAPER} strokeWidth="4" />
        <rect x="116" y="224" width="28" height="140" fill={PAPER} strokeWidth="2" />
        <path d="M150 364 H806" strokeWidth="3" strokeDasharray="10 8" />
      </g>
      <text x="130" y="232" writingMode="vertical-rl" fill={INK} style={{ font: '800 15px var(--font-head)', letterSpacing: '1px' }}>法政大学第二高等学校</text>
      <path d={rainLines(960, 405, 260, 3)} stroke={INK} strokeWidth="1.3" opacity=".55" />
    </svg>
  );
}
