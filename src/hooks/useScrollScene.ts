import { useLayoutEffect, type RefObject } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { reducedMotion } from './useReducedMotion';

gsap.registerPlugin(ScrollTrigger);

/**
 * 章の [data-stage] を pin し、スクロールに同期するタイムラインを作る。
 * build 内は from / fromTo で書く（動きを減らす設定では build が呼ばれず、CSS の最終状態がそのまま見える）
 * length = ピンしている間にスクロールする画面数
 */
export function useScrollScene(
  root: RefObject<HTMLElement>,
  build: (tl: gsap.core.Timeline, q: (sel: string) => HTMLElement[]) => void,
  length = 3,
) {
  useLayoutEffect(() => {
    if (reducedMotion || !root.current) return;
    const ctx = gsap.context(() => {
      const stage = root.current!.querySelector<HTMLElement>('[data-stage]');
      if (!stage) return;
      const tl = gsap.timeline({
        defaults: { ease: 'none', duration: 0.1 },
        scrollTrigger: { trigger: stage, start: 'top top', end: `+=${length * 100}%`, pin: true, scrub: 0.7, anticipatePin: 1, invalidateOnRefresh: true },
      });
      build(tl, gsap.utils.selector(root.current) as (sel: string) => HTMLElement[]);
    }, root);
    return () => ctx.revert();
    // build は各章で固定の関数なので依存に入れない
  }, [root, length]);
}
