import { useId } from 'react';

export type Expression = 'calm' | 'intense' | 'shock' | 'smile';

/**
 * 主人公の顔の大ゴマ。細いペン線、小さな黒目の鋭い目、斜線ハッチングの陰影。
 * markup だけを返す関数（点字アートの元絵にも使う）と、React 部品の両方を持つ。
 */
// 前髪と外はねを細い毛束で描く（決定的に生成）
const HAIR_FACE = (() => {
  const INK = '#0b0b0d';
  let fringe = '', outer = '';
  for (let i = 0; i < 22; i++) {
    const x = 92 + i * 6.2, j = (i * 37) % 23, k = (i % 3) - 1;
    fringe += `M${x} 100 Q${x + 3} ${126 + j * 0.4} ${x + k * 11} ${136 + j * 1.3}`;
  }
  // 髪の塊の縁から少しだけはみ出す毛先
  for (let i = 0; i < 30; i++) {
    const a = Math.PI * (1.12 + (i / 29) * 0.76), cx = 154, cy = 112;
    const r = 66 + ((i * 11) % 7), r2 = r + 7 + ((i * 7) % 9);
    const sx = 1.22, sy = 0.95;
    outer += `M${(cx + Math.cos(a) * r * sx).toFixed(1)} ${(cy + Math.sin(a) * r * sy).toFixed(1)} Q${(cx + Math.cos(a + 0.05) * (r + 4) * sx).toFixed(1)} ${(cy + Math.sin(a + 0.05) * (r + 4) * sy).toFixed(1)} ${(cx + Math.cos(a + 0.12) * r2 * sx).toFixed(1)} ${(cy + Math.sin(a + 0.12) * r2 * sy).toFixed(1)} `;
  }
  return `<path d="M74 168 Q58 96 104 52 Q156 16 210 50 Q246 82 232 168 Q224 132 210 112 Q182 92 154 96 Q118 96 98 118 Q84 136 74 168 Z" fill="${INK}"/>
<path d="${fringe}" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
<path d="${outer}" fill="none" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>
<path d="M112 60 Q122 76 120 96 M150 44 Q158 62 154 90 M188 56 Q190 72 184 94" fill="none" stroke="#f3efe6" stroke-width="1.6" stroke-linecap="round"/>`;
})();

export function heroFaceMarkup(expr: Expression = 'calm', id = 'f'): string {
  const INK = '#0b0b0d', PAPER = '#f3efe6';
  const brows = {
    calm: 'M102 150 Q124 142 148 146 M168 146 Q190 142 212 150',
    intense: 'M100 140 L150 156 M166 156 L214 140',
    shock: 'M102 138 Q124 128 148 136 M168 136 Q190 128 212 138',
    smile: 'M102 148 Q124 140 148 145 M168 145 Q190 140 212 148',
  }[expr];
  const lidY = expr === 'shock' ? 160 : expr === 'smile' ? 170 : 166;
  const irisR = expr === 'shock' ? 3.2 : expr === 'intense' ? 4.2 : 5.5;
  const irisY = expr === 'smile' ? 175 : 173;
  const mouth = {
    calm: 'M138 246 Q160 249 182 244',
    intense: 'M136 248 L184 245 M146 256 Q160 259 174 256',
    shock: 'M146 246 Q160 238 176 246 Q170 262 160 262 Q150 262 146 246 Z',
    smile: 'M134 240 Q160 258 186 238',
  }[expr];
  const eye = (x0: number, x1: number, ix: number) => `
    <path d="M${x0} ${lidY + 6} Q${(x0 + x1) / 2} ${lidY - 8} ${x1} ${lidY + 4}" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M${x0 + 6} ${lidY + 14} Q${(x0 + x1) / 2} ${lidY + 19} ${x1 - 4} ${lidY + 12}" fill="none" stroke="${INK}" stroke-width="1.4"/>
    <path d="M${x0 + 4} ${lidY - 4} Q${(x0 + x1) / 2} ${lidY - 15} ${x1 - 2} ${lidY - 3}" fill="none" stroke="${INK}" stroke-width="1.2"/>
    <circle cx="${ix}" cy="${irisY}" r="${irisR + 3.5}" fill="none" stroke="${INK}" stroke-width="1.2"/>
    <circle cx="${ix}" cy="${irisY}" r="${irisR}" fill="${INK}"/>
    <circle cx="${ix + 1.6}" cy="${irisY - 1.6}" r="1.2" fill="${PAPER}"/>`;
  const hatch = Array.from({ length: 22 }, (_, i) => `<line x1="${70 + i * 5}" y1="100" x2="${30 + i * 5}" y2="300"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 340" width="600" height="680">
<defs><clipPath id="${id}c"><path d="M88 118 Q84 200 112 250 Q140 286 160 288 Q190 284 208 242 Q226 196 218 118 Z"/></clipPath></defs>
<rect width="300" height="340" fill="${PAPER}" fill-opacity="0"/>
<path d="M118 268 L114 340 M184 266 L190 340" stroke="${INK}" stroke-width="3"/>
<path d="M96 340 L150 312 L206 340" fill="${PAPER}" stroke="${INK}" stroke-width="3"/>
<path d="M88 118 Q84 200 112 250 Q140 286 160 288 Q190 284 208 242 Q226 196 218 118 Z" fill="${PAPER}"/>
<g clip-path="url(#${id}c)" stroke="${INK}" stroke-width="1.2">${hatch}</g>
<rect x="118" y="100" width="120" height="200" fill="${PAPER}" clip-path="url(#${id}c)"/>
<path d="M88 118 Q84 200 112 250 Q140 286 160 288 Q190 284 208 242 Q226 196 218 118" fill="none" stroke="${INK}" stroke-width="3.2"/>
<path d="M216 158 q16 -6 15 22 q-2 18 -13 21" fill="${PAPER}" stroke="${INK}" stroke-width="2.6"/>
<path d="${brows}" fill="none" stroke="${INK}" stroke-width="${expr === 'intense' ? 6 : 4.5}" stroke-linecap="round"/>
${eye(104, 148, 128)}
${eye(168, 210, 188)}
<path d="M160 178 L155 214 Q160 220 170 216" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
<path d="M150 200 l-6 12 M146 198 l-6 12" stroke="${INK}" stroke-width="1"/>
<path d="M112 196 l12 3 M116 202 l9 2 M196 198 l10 -3" stroke="${INK}" stroke-width="1"/>
<path d="${mouth}" fill="${expr === 'shock' ? INK : 'none'}" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>
${expr === 'shock' ? `<path d="M226 120 q8 14 0 22 q-8 -8 0 -22 Z M238 150 q6 10 0 16 q-6 -6 0 -16 Z" fill="${PAPER}" stroke="${INK}" stroke-width="2"/>` : ''}
${HAIR_FACE}
</svg>`;
}

export const heroFaceDataUrl = (expr: Expression = 'calm') =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(heroFaceMarkup(expr))}`;

export function HeroFace({ expr = 'calm', className, label }: { expr?: Expression; className?: string; label?: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <div className={className} role="img" aria-label={label ?? `主人公の顔のアップ（${expr}）`}
      dangerouslySetInnerHTML={{ __html: heroFaceMarkup(expr, id).replace('width="600" height="680"', 'width="100%" height="100%"') }} />
  );
}
