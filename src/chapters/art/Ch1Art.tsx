/** 第1章のコマ絵（ペン画風の SVG）。素材スロットに画像を置けば差し替わる */

const INK = '#0b0b0d', PAPER = '#f3efe6', RED = '#d4121e';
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

/** 放課後の廊下（一点透視） */
export function CorridorArt() {
  const vx = 300, vy = 160;
  const rays = [0, 60, 120, 180, 240, 300, 360].map((y) => `M0 ${y} L${vx} ${vy}`).join(' ');
  return (
    <svg viewBox="0 0 400 360" preserveAspectRatio="xMidYMid slice" style={full} aria-hidden="true">
      <rect width="400" height="360" fill={PAPER} />
      <path d={`M0 300 L${vx} ${vy + 30} L400 300 L400 360 L0 360 Z`} fill="url(#ch)" />
      <defs><pattern id="ch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-30)"><line y2="5" stroke={INK} strokeWidth="1.4" /></pattern></defs>
      <g stroke={INK} fill="none">
        <path d={`M0 20 L${vx} ${vy - 40} M0 300 L${vx} ${vy + 30} M400 40 L${vx} ${vy - 40} M400 300 L${vx} ${vy + 30}`} strokeWidth="3" />
        <path d={rays} strokeWidth=".6" opacity=".35" />
        {[30, 110, 180].map((x, i) => <path key={x} d={`M${x} ${40 + i * 30} L${x + 50 - i * 12} ${60 + i * 30} L${x + 50 - i * 12} ${180 - i * 8} L${x} ${200 - i * 10} Z`} fill={PAPER} strokeWidth="2.5" />)}
        {[330, 360].map((x) => <path key={x} d={`M${x} ${vy - 30} V${vy + 25}`} strokeWidth="2.5" />)}
        <rect x={vx - 14} y={vy - 30} width="28" height="56" fill={INK} />
      </g>
    </svg>
  );
}

/** 部室の机：Arduino・ESP32・LoRa・CanSat */
export function DeskArt() {
  return (
    <svg viewBox="0 0 540 360" preserveAspectRatio="xMidYMid slice" style={full} aria-hidden="true">
      <rect width="540" height="360" fill={PAPER} />
      <g stroke={INK} strokeLinejoin="round" strokeLinecap="round">
        <path d="M0 250 H540" strokeWidth="4" />
        <path d="M0 250 H540 V360 H0 Z" fill="url(#dk)" />
        <defs><pattern id="dk" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 6 L6 0" stroke={INK} strokeWidth="1.1" /></pattern></defs>
        {/* ランプ */}
        <path d="M70 250 L90 120 L150 90" fill="none" strokeWidth="4" />
        <path d="M130 70 L190 100 L170 130 Z" fill={INK} strokeWidth="3" />
        {/* ブレッドボードと配線 */}
        <rect x="200" y="214" width="150" height="36" fill={PAPER} strokeWidth="3" />
        <path d="M210 226 H340 M210 238 H340" strokeWidth="1" strokeDasharray="2 4" />
        <path d="M230 214 Q250 170 300 200 M260 214 Q300 150 330 214" fill="none" stroke={RED} strokeWidth="2.5" />
        {/* ESP32 */}
        <rect x="240" y="180" width="60" height="30" fill={INK} strokeWidth="2" />
        <path d="M246 186 h14 v6 h6 v-6 h6" fill="none" stroke={PAPER} strokeWidth="1.6" />
        {/* LoRa とアンテナ */}
        <rect x="370" y="210" width="56" height="40" fill={INK} strokeWidth="2" />
        <path d="M410 210 v-14 c10 -4 -10 -8 0 -12 c10 -4 -10 -8 0 -12 c10 -4 -10 -8 0 -12" fill="none" strokeWidth="2.5" />
        {/* CanSat */}
        <rect x="455" y="160" width="46" height="90" rx="8" fill={INK} strokeWidth="3" />
        <rect x="461" y="178" width="34" height="8" fill={RED} stroke="none" />
        <ellipse cx="478" cy="160" rx="23" ry="6" fill={PAPER} strokeWidth="3" />
      </g>
      <g style={{ font: '700 13px ui-monospace, monospace' }} fill={INK}>
        <text x="240" y="172">ESP32</text><text x="372" y="270">LoRa</text><text x="452" y="276">CanSat</text><text x="206" y="268">Arduino</text>
      </g>
    </svg>
  );
}

/** 本番の日：雨のグラウンド */
export function FieldArt() {
  return (
    <svg viewBox="0 0 580 315" preserveAspectRatio="xMidYMid slice" style={full} aria-hidden="true">
      <rect width="580" height="315" fill="#c8c6c0" />
      <path d="M0 240 Q290 228 580 240 V315 H0 Z" fill={INK} />
      <path d="M0 260 H580 M0 284 H580" stroke={PAPER} strokeWidth="1" strokeDasharray="20 16" opacity=".5" />
      <path d={rainLines(580, 315, 320, 9, -10)} stroke={INK} strokeWidth="1.6" opacity=".7" />
    </svg>
  );
}

export function CanSatArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 260" className={className} role="img" aria-label="パラシュートで落ちていくCanSat">
      <g stroke={INK} strokeLinecap="round" strokeLinejoin="round">
        <path d="M24 86 Q100 -14 176 86 Q138 70 100 86 Q62 70 24 86 Z" fill={PAPER} strokeWidth="5" />
        <path d="M62 30 Q78 56 74 80 M138 30 Q122 56 126 80 M100 14 L100 84" fill="none" strokeWidth="3" />
        <path d="M26 88 L86 168 M174 88 L114 168 M100 86 L100 166" fill="none" strokeWidth="2.5" />
        <rect x="80" y="166" width="40" height="70" rx="7" fill={INK} strokeWidth="4" />
        <rect x="86" y="180" width="28" height="7" fill={RED} stroke="none" />
      </g>
    </svg>
  );
}
