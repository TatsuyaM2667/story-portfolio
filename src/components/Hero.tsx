import { forwardRef, useEffect, useState, type CSSProperties } from 'react';
import { probeSlot, slotUrl } from '../assets/manifest';
import { heroMarkup, poseHero, SPRITE_FRAMES, type Outfit } from './heroArt';

export { heroMarkup, poseHero, heroFrameUrls, SPRITE_FRAMES, type Outfit } from './heroArt';

/* public/assets/hero/walk.png（横に 6 コマ並べたスプライトシート）を置くと、SVG の代わりにその絵で歩く */

/**
 * 主人公。位置や移動は親のタイムライン（addWalk）が動かす。
 * height は CSS の長さ。flip で左向き。
 */
export const Hero = forwardRef<HTMLDivElement, {
  outfit?: Outfit; accent?: string; height?: string; flip?: boolean; className?: string; style?: CSSProperties; label?: string;
}>(({ outfit = 'uniform', accent, height = '40vh', flip, className, style, label = '主人公のタツヤ' }, ref) => {
  const [sprite, setSprite] = useState<string | null>(null);
  useEffect(() => { probeSlot('hero/walk').then((u) => setSprite(u ? slotUrl('hero/walk') : null)); }, []);
  return (
    <div ref={ref} className={className} role="img" aria-label={label}
      style={{ position: 'absolute', height, aspectRatio: '140 / 300', transform: flip ? 'scaleX(-1)' : undefined, ...style }}>
      {sprite
        ? <div data-sprite style={{ width: '100%', height: '100%', backgroundImage: `url(${sprite})`, backgroundSize: `${SPRITE_FRAMES * 100}% 100%`, backgroundRepeat: 'no-repeat' }} />
        : <div style={{ width: '100%', height: '100%' }} dangerouslySetInnerHTML={{ __html: heroMarkup(outfit, accent).replace('width="280" height="600"', 'width="100%" height="100%"') }} />}
    </div>
  );
});

/**
 * タイムラインに「歩く」を足す。left は % / vw などの CSS 値。
 * 歩き始めと止まり際は直立に近づける。
 */
export function addWalk(tl: gsap.core.Timeline, el: HTMLElement | null, opts: {
  from: string; to: string; at: gsap.Position; duration: number; steps: number; top?: [string, string];
}) {
  if (!el) return;
  const proxy = { p: 0 };
  const { from, to, at, duration, steps, top } = opts;
  tl.fromTo(el, { left: from, ...(top ? { top: top[0] } : {}) }, { left: to, ...(top ? { top: top[1] } : {}), duration, ease: 'none' }, at)
    .fromTo(proxy, { p: 0 }, {
      p: steps, duration, ease: 'none',
      onUpdate: () => poseHero(el, proxy.p, Math.min(1, proxy.p * 2, (steps - proxy.p) * 2)),
    }, at);
}
