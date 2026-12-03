import { forwardRef, type CSSProperties, type ReactNode } from 'react';
import s from './MangaPage.module.css';

export type Koma = {
  id: string;
  /** ページ内の位置と大きさ（%） */
  x: number; y: number; w: number; h: number;
  tone?: 'paper' | 'ink' | 'grey' | 'red' | 'speed';
  tilt?: number;
  label?: string;
  children?: ReactNode;
};

/**
 * 漫画の1ページ。コマは % 指定、中の文字は cqw（ページ幅基準）なので、カメラで拡大してもレイアウトが崩れない。
 * children はページ座標に置く要素（コマをまたいで歩く主人公など）。
 */
export const MangaPage = forwardRef<HTMLDivElement, { aspect: number; komas: Koma[]; children?: ReactNode; style?: CSSProperties }>(
  ({ aspect, komas, children, style }, ref) => (
    <div className={s.viewport}>
      <div ref={ref} className={s.page} style={{ '--aspect': aspect, ...style } as CSSProperties}>
        {komas.map((k) => (
          <div key={k.id} data-koma={k.id} data-rect={`${k.x},${k.y},${k.w},${k.h}`} aria-label={k.label}
            className={`${s.koma} ${s[k.tone ?? 'paper']}`}
            style={{ left: `${k.x}%`, top: `${k.y}%`, width: `${k.w}%`, height: `${k.h}%`, rotate: k.tilt ? `${k.tilt}deg` : undefined }}>
            {k.children}
          </div>
        ))}
        {children}
      </div>
    </div>
  ),
);

type Rect = { x: number; y: number; w: number; h: number };

function rectOf(page: HTMLElement, ids: string[] | 'all'): Rect {
  const W = page.offsetWidth, H = page.offsetHeight;
  if (ids === 'all') return { x: 0, y: 0, w: W, h: H };
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const id of ids) {
    const el = page.querySelector<HTMLElement>(`[data-koma="${id}"]`);
    if (!el) continue;
    const [x, y, w, h] = el.dataset.rect!.split(',').map(Number);
    x0 = Math.min(x0, (x / 100) * W); y0 = Math.min(y0, (y / 100) * H);
    x1 = Math.max(x1, ((x + w) / 100) * W); y1 = Math.max(y1, ((y + h) / 100) * H);
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

/** そのコマ（複数ならまとめた範囲）が画面に収まるカメラ位置 */
export function frameOf(page: HTMLElement, ids: string[] | 'all', pad = 0.92) {
  const r = rectOf(page, ids), vw = window.innerWidth, vh = window.innerHeight;
  const scale = Math.min(vw / r.w, vh / r.h) * pad;
  return { x: vw / 2 - (r.x + r.w / 2) * scale, y: vh / 2 - (r.y + r.h / 2) * scale, scale };
}

export type Shot = { ids: string[] | 'all'; at: number; duration?: number; pad?: number };

/**
 * カメラワーク：shots の順にコマからコマへ移動する。
 * 値は関数で渡すので、画面サイズが変わっても（invalidateOnRefresh で）測り直される。
 */
export function addCameraPath(tl: gsap.core.Timeline, page: HTMLElement | null, shots: Shot[]) {
  if (!page) return;
  const first = shots[0];
  tl.set(page, { x: () => frameOf(page, first.ids, first.pad).x, y: () => frameOf(page, first.ids, first.pad).y, scale: () => frameOf(page, first.ids, first.pad).scale, transformOrigin: '0 0' }, 0);
  for (let i = 1; i < shots.length; i++) {
    const a = shots[i - 1], b = shots[i];
    tl.fromTo(page,
      { x: () => frameOf(page, a.ids, a.pad).x, y: () => frameOf(page, a.ids, a.pad).y, scale: () => frameOf(page, a.ids, a.pad).scale },
      { x: () => frameOf(page, b.ids, b.pad).x, y: () => frameOf(page, b.ids, b.pad).y, scale: () => frameOf(page, b.ids, b.pad).scale, duration: b.duration ?? 0.07, ease: 'power2.inOut', immediateRender: false },
      b.at);
  }
}
