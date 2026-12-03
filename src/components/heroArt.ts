/**
 * 主人公の絵（横向き・関節つき SVG）と歩行の姿勢計算。React やビルド設定に依存しない。
 * 細いペン線・写実寄りの 8 頭身・奥の手足は斜線ハッチングで奥行きを出す。
 */

export type Outfit = 'uniform' | 'hoodie' | 'shadow';
export const SPRITE_FRAMES = 6;

const INK = '#0b0b0d';

// 頭の外へ散る細い毛（決定的に生成）
const HAIR = (() => {
  let d = '';
  for (let i = 0; i < 16; i++) {
    const a = Math.PI * (0.62 + (i / 15) * 1.15);
    const r0 = 11 + ((i * 7) % 2), len = 2 + ((i * 13) % 4);
    const cx = 64, cy = 22;
    const x0 = cx + Math.cos(a) * r0, y0 = cy - Math.abs(Math.sin(a)) * r0 * 1.05;
    const x1 = cx + Math.cos(a + 0.18) * (r0 + len), y1 = cy - Math.abs(Math.sin(a + 0.18)) * (r0 + len) * 1.05;
    d += `M${x0.toFixed(1)} ${y0.toFixed(1)} L${x1.toFixed(1)} ${y1.toFixed(1)} `;
  }
  return d;
})();
const PAPER = '#f3efe6';

export function heroMarkup(outfit: Outfit = 'uniform', accent = PAPER): string {
  const shadow = outfit === 'shadow';
  const top = shadow ? INK : outfit === 'hoodie' ? accent : PAPER; // シャツ／パーカー
  const pants = INK;
  const skin = shadow ? INK : PAPER;
  const line = shadow ? INK : INK;
  const back = shadow ? INK : 'url(#hh)'; // 奥の手足はハッチング
  const sw = 2.4;
  const limb = (fill: string) => `fill="${fill}" stroke="${line}" stroke-width="${sw}" stroke-linejoin="round"`;
  const arm = (side: 'B' | 'F') => `
<g data-part="arm${side}">
  <path d="M52 63 Q60 57 68 63 L66 107 L54 107 Z" ${limb(side === 'B' ? (shadow ? INK : back) : top)}/>
  <g data-part="fore${side}">
    <path d="M54 104 L66 104 L64.5 144 L55.5 144 Z" ${limb(side === 'B' ? (shadow ? INK : back) : top)}/>
    <path d="M56 142 Q55 154 60 156 Q66 154 64 142 Z" ${limb(skin)}/>
  </g>
</g>`;
  const leg = (side: 'B' | 'F') => `
<g data-part="leg${side}">
  <path d="M48 146 L70 146 L66.5 219 L51.5 219 Z" ${limb(side === 'B' && !shadow ? back : pants)}/>
  <g data-part="shin${side}">
    <path d="M51.5 216 L66.5 216 L64 279 L54 279 Z" ${limb(side === 'B' && !shadow ? back : pants)}/>
    <path d="M52 277 L65 277 Q76 281 78 287 L52 289 Z" ${limb(INK)}/>
  </g>
</g>`;
  const hood = outfit === 'hoodie'
    ? `<path d="M45 52 Q40 40 50 34 L52 58 Z" ${limb(top)}/>` : '';
  const collar = outfit === 'uniform'
    ? `<path d="M55 58 L61 68 L67 58" fill="none" stroke="${line}" stroke-width="1.8"/>` : '';
  const folds = shadow ? '' : `
  <path d="M56 80 Q60 96 54 118 M66 84 Q63 104 68 126 M52 140 L70 141" fill="none" stroke="${line}" stroke-width="1.1"/>
  <path d="M64 92 l6 4 M64 98 l6 4 M64 104 l6 4" stroke="${line}" stroke-width="0.9"/>`;
  const face = shadow ? '' : `
    <path d="M70 26 Q75 23 78 24" fill="none" stroke="${line}" stroke-width="2.2"/>
    <path d="M70 29.5 L76 29" stroke="${line}" stroke-width="1.6"/>
    <circle cx="74.6" cy="30.2" r="1.25" fill="${line}"/>
    <path d="M71 35 l4 1 M68 40 q3 1 5 0" fill="none" stroke="${line}" stroke-width="0.9"/>
    <path d="M57 31 q-4 2 -1 7 q2 2 4 0" fill="none" stroke="${line}" stroke-width="1.3"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="280" height="600" viewBox="0 0 140 300" overflow="visible">
<defs><pattern id="hh" width="3.2" height="3.2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3.2" height="3.2" fill="${PAPER}"/><line x1="0" y1="0" x2="0" y2="3.2" stroke="${INK}" stroke-width="1.5"/></pattern></defs>
<g data-part="body">
  ${arm('B')}
  ${leg('B')}
  <path d="M45 61 Q60 51 75 61 Q77 104 73 150 L46 150 Q43 104 45 61 Z" ${limb(top)}/>
  ${folds}
  ${collar}
  ${leg('F')}
  <g data-part="head">
    <path d="M56 46 L56 58 L65 58 L64 46 Z" ${limb(skin)}/>
    ${hood}
    <path d="M52 30 Q50 14 63 10 Q76 9 78 20 Q79 25 77 27 L81 33 L77.5 34.5 Q79 37.5 76.5 38.5 Q77.5 43 73 45 Q64 49 56 45 Q49 40 52 30 Z" ${limb(skin)}/>
    ${face}
    <path d="M50 37 Q44 22 52 12 Q62 3 74 8 Q81 12 80 20 L76 17 L75 23 L71 16 L69 22 L66 15 L63 21 L60 15 L57 26 L55 21 L53 33 Z" fill="${INK}" stroke="${INK}" stroke-width="1" stroke-linejoin="round"/>
    <path d="${HAIR}" fill="none" stroke="${INK}" stroke-width="1.1" stroke-linecap="round"/>
    ${shadow ? '' : `<path d="M55 10 Q60 14 59 20 M66 7 Q70 12 68 18" fill="none" stroke="${PAPER}" stroke-width="0.8"/>`}
  </g>
  ${arm('F')}
</g></svg>`;
}

type Parts = Record<'body' | 'head' | 'armB' | 'armF' | 'foreB' | 'foreF' | 'legB' | 'legF' | 'shinB' | 'shinF', SVGGElement | null>;
const partsCache = new WeakMap<Element, Parts>();
const PIVOT = { arm: '60 64', fore: '60 105', leg: '59 148', shin: '59 217', head: '60 50' };

function parts(root: Element): Parts {
  let p = partsCache.get(root);
  if (!p) {
    const q = (n: string) => root.querySelector<SVGGElement>(`[data-part="${n}"]`);
    p = { body: q('body'), head: q('head'), armB: q('armB'), armF: q('armF'), foreB: q('foreB'), foreF: q('foreF'), legB: q('legB'), legF: q('legF'), shinB: q('shinB'), shinF: q('shinF') };
    partsCache.set(root, p);
  }
  return p;
}

/** 歩行の姿勢。phase は歩数（1.0 で一歩×2）、amp は 0=直立 1=歩行 */
export function walkAngles(phase: number, amp = 1) {
  const t = phase * Math.PI * 2;
  const s = Math.sin(t), c = Math.cos(t);
  return {
    legF: -26 * s * amp, legB: 26 * s * amp,
    shinF: 42 * Math.max(0, c) ** 1.5 * amp, shinB: 42 * Math.max(0, -c) ** 1.5 * amp,
    armF: 20 * s * amp, armB: -20 * s * amp,
    foreF: (-10 - 12 * Math.max(0, -s)) * amp, foreB: (-10 - 12 * Math.max(0, s)) * amp,
    bob: -3 * Math.abs(c) * amp, head: 3 * amp,
  };
}

/** DOM の主人公（SVG かスプライト）に姿勢を当てる */
export function poseHero(root: Element | null, phase: number, amp = 1) {
  if (!root) return;
  const sprite = root.querySelector<HTMLElement>('[data-sprite]');
  if (sprite) {
    const f = amp < 0.05 ? 0 : Math.floor(((phase % 1) + 1) % 1 * SPRITE_FRAMES);
    sprite.style.backgroundPositionX = `${(f / (SPRITE_FRAMES - 1)) * 100}%`;
    return;
  }
  const p = parts(root), a = walkAngles(phase, amp);
  p.body?.setAttribute('transform', `translate(0 ${a.bob})`);
  p.head?.setAttribute('transform', `rotate(${a.head} ${PIVOT.head})`);
  p.legF?.setAttribute('transform', `rotate(${a.legF} ${PIVOT.leg})`);
  p.legB?.setAttribute('transform', `rotate(${a.legB} ${PIVOT.leg})`);
  p.shinF?.setAttribute('transform', `rotate(${a.shinF} ${PIVOT.shin})`);
  p.shinB?.setAttribute('transform', `rotate(${a.shinB} ${PIVOT.shin})`);
  p.armF?.setAttribute('transform', `rotate(${a.armF} ${PIVOT.arm})`);
  p.armB?.setAttribute('transform', `rotate(${a.armB} ${PIVOT.arm})`);
  p.foreF?.setAttribute('transform', `rotate(${a.foreF} ${PIVOT.fore})`);
  p.foreB?.setAttribute('transform', `rotate(${a.foreB} ${PIVOT.fore})`);
}

/** 3D 板ポリ用：[直立, 歩行 n コマ…] を SVG の data URL にする */
export function heroFrameUrls(outfit: Outfit, accent?: string, n = SPRITE_FRAMES): string[] {
  const doc = new DOMParser().parseFromString(heroMarkup(outfit, accent), 'image/svg+xml');
  const svg = doc.documentElement;
  const shot = (phase: number, amp: number) => {
    partsCache.delete(svg);
    poseHero(svg, phase, amp);
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`;
  };
  return [shot(0, 0), ...Array.from({ length: n }, (_, i) => shot(i / n, 1))];
}
