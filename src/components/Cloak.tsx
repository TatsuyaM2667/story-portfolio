import type { CSSProperties } from 'react';

const INK = '#0b0b0d';

/** フード付きマントの旅人。1つのSVG文字列を DOM 表示と 3D テクスチャの両方で使う */
export function cloakSvg(cloak: string, ink = INK, staff = true) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="640" viewBox="0 0 200 320">
<defs><filter id="r" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="7"/><feDisplacementMap in="SourceGraphic" scale="4.5"/></filter></defs>
<g filter="url(#r)" stroke="${ink}" stroke-linecap="round" stroke-linejoin="round">
${staff ? `<path d="M158 64 L178 316" stroke-width="6" fill="none"/><circle cx="157" cy="58" r="7" fill="${ink}"/>` : ''}
<path d="M90 296 L86 316 M112 296 L116 316" stroke-width="7"/>
<path d="M100 16 C76 16 64 38 64 62 C64 76 58 88 50 98 C40 150 30 220 22 290 Q60 302 100 297 Q140 302 178 290 C170 220 160 150 150 98 C142 88 136 76 136 62 C136 38 124 16 100 16 Z" fill="${cloak}" stroke-width="5"/>
<path d="M82 60 Q100 42 118 60 Q120 84 100 92 Q80 84 82 60 Z" fill="${ink}" stroke-width="3"/>
<path d="M78 118 L58 288 M122 118 L144 288 M100 106 L100 294 M64 104 Q100 124 136 104" stroke-width="3" fill="none"/>
<path d="M40 240 L50 250 M36 258 L48 270 M150 236 L162 246 M154 256 L166 268" stroke-width="2.5" fill="none"/>
</g></svg>`;
}

export const cloakDataUrl = (cloak: string, ink = INK, staff = true) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(cloakSvg(cloak, ink, staff))}`;

export function Cloak({ color, label = 'フード付きマントの旅人', className, style, staff = true }: {
  color: string; label?: string; className?: string; style?: CSSProperties; staff?: boolean;
}) {
  return <img src={cloakDataUrl(color, INK, staff)} alt={label} className={className} style={style} draggable={false} />;
}
