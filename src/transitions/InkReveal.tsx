import { forwardRef, useId } from 'react';

// 画面を覆い尽くす雲の配置（viewBox 100x100 基準）。ここを変えれば形が変わる
const CLOUDS: [number, number, number][] = [
  [50, 50, 22], [30, 40, 18], [70, 38, 19], [38, 66, 20], [64, 66, 21], [18, 20, 20], [50, 18, 20],
  [84, 18, 21], [12, 52, 20], [90, 54, 20], [16, 86, 22], [50, 88, 22], [86, 88, 22], [30, 10, 14],
  [70, 10, 14], [4, 4, 14], [96, 4, 14], [4, 96, 14], [96, 96, 14],
];

/** 墨（または紙）の雲が広がって画面を塗り替えるマスク。親のタイムラインで addInkReveal する */
export const InkReveal = forwardRef<SVGSVGElement, { color: string; className?: string }>(({ color, className }, ref) => {
  const fid = useId().replace(/:/g, '');
  return (
    <svg ref={ref} className={className} viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
      <defs>
        <filter id={fid} x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="3" seed="3" />
          <feDisplacementMap in="SourceGraphic" scale="7" />
        </filter>
      </defs>
      <g filter={`url(#${fid})`}>
        {CLOUDS.map(([x, y, r], i) => <circle key={i} data-cloud cx={x} cy={y} r={r} fill={color} />)}
      </g>
    </svg>
  );
});

export function addInkReveal(tl: gsap.core.Timeline, svg: SVGSVGElement | null, position?: gsap.Position, duration = 1) {
  if (!svg) return;
  tl.fromTo(svg.querySelectorAll('[data-cloud]'),
    { scale: 0, transformOrigin: '50% 50%' },
    { scale: 1.25, duration, ease: 'power2.out', stagger: { each: duration / 40, from: 'center' } },
    position);
}
