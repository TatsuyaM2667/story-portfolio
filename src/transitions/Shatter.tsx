import { forwardRef, useMemo } from 'react';
import { gsap } from 'gsap';

type Piece = { poly: string; ox: number; oy: number; pts: [number, number][] };

function makePieces(cols = 6, rows = 4): Piece[] {
  let seed = 5;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const P: [number, number][][] = [];
  for (let r = 0; r <= rows; r++) {
    P.push([]);
    for (let c = 0; c <= cols; c++) {
      const edgeX = c === 0 || c === cols, edgeY = r === 0 || r === rows;
      P[r].push([(c / cols) * 100 + (edgeX ? 0 : (rnd() - 0.5) * 9), (r / rows) * 100 + (edgeY ? 0 : (rnd() - 0.5) * 12)]);
    }
  }
  const out: Piece[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const a = P[r][c], b = P[r][c + 1], d = P[r + 1][c], e = P[r + 1][c + 1];
      const tris: [number, number][][] = (r + c) % 2 ? [[a, b, e], [a, e, d]] : [[a, b, d], [b, e, d]];
      for (const t of tris) {
        out.push({
          pts: t,
          poly: `polygon(${t.map(([x, y]) => `${x}% ${y}%`).join(',')})`,
          ox: (t[0][0] + t[1][0] + t[2][0]) / 3,
          oy: (t[0][1] + t[1][1] + t[2][1]) / 3,
        });
      }
    }
  return out;
}

/** 画面が破片に割れて落ちる。color の面がヒビ割れ → 落下して下の面を見せる */
export const Shatter = forwardRef<HTMLDivElement, { color: string; crack: string }>(({ color, crack }, ref) => {
  const pieces = useMemo(() => makePieces(), []);
  return (
    <div ref={ref} aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 5 }}>
      {pieces.map((p, i) => (
        <div key={i} data-shard style={{ position: 'absolute', inset: 0, background: color, clipPath: p.poly, transformOrigin: `${p.ox}% ${p.oy}%` }} />
      ))}
      <svg data-cracks viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
        {pieces.map((p, i) => (
          <polygon key={i} points={p.pts.map((q) => q.join(',')).join(' ')} fill="none" stroke={crack} strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
        ))}
      </svg>
    </div>
  );
});

/** タイムライン上で d の長さを使う。前半 4 割で面が現れてヒビが入り、後半で破片が落ちる */
export function addShatter(tl: gsap.core.Timeline, root: HTMLElement | null, position?: gsap.Position, d = 0.3) {
  if (!root) return;
  const shards = root.querySelectorAll('[data-shard]');
  const cracks = root.querySelector('[data-cracks]');
  tl.addLabel('shatter', position)
    .fromTo(shards, { autoAlpha: 0 }, { autoAlpha: 1, duration: d * 0.12, stagger: (d * 0.08) / shards.length }, 'shatter')
    .fromTo(cracks, { autoAlpha: 0 }, { autoAlpha: 1, duration: d * 0.1 }, `shatter+=${d * 0.2}`)
    .to(cracks, { autoAlpha: 0, duration: d * 0.05 }, `shatter+=${d * 0.4}`)
    .to(shards, {
      yPercent: () => gsap.utils.random(70, 150),
      xPercent: () => gsap.utils.random(-25, 25),
      rotation: () => gsap.utils.random(-70, 70),
      autoAlpha: 0, ease: 'power2.in', duration: d * 0.4,
      stagger: { amount: d * 0.2, from: 'random' },
    }, `shatter+=${d * 0.4}`);
}
