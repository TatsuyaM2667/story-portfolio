import { forwardRef, type CSSProperties, type ReactNode } from 'react';

// 破れ縁：上端だけギザギザの多角形（決定的に生成）
const EDGE = (() => {
  const pts: string[] = [];
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let x = 0; x <= 100; x += 2.5) pts.push(`${x}% ${(rnd() * 3.2 + (x % 10 === 0 ? 1.5 : 0)).toFixed(2)}%`);
  return `polygon(${pts.join(',')}, 100% 100%, 0 100%)`;
})();

/** 破れた紙の縁をもつ面。せり上げは使う側で yPercent をアニメーションする */
export const TornPaper = forwardRef<HTMLDivElement, { color: string; children?: ReactNode; className?: string; style?: CSSProperties }>(
  ({ color, children, className, style }, ref) => (
    <div ref={ref} className={className} style={{ background: color, clipPath: EDGE, paddingTop: '6vh', ...style }}>
      {children}
    </div>
  ),
);

