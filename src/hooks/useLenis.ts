import { useEffect } from "react";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { reducedMotion } from "./useReducedMotion";

gsap.registerPlugin(ScrollTrigger);
if (import.meta.env.DEV)
  (window as unknown as { ST: typeof ScrollTrigger }).ST = ScrollTrigger; // 開発時のデバッグ用

let instance: Lenis | null = null;

export function scrollToEl(el: HTMLElement) {
  if (instance) instance.scrollTo(el, { duration: 1.6 });
  else el.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
}

/** 自動スクロール用: Lenis の補間を通さず、その位置へ即座に動かす */
export function scrollToY(y: number) {
  if (instance) instance.scrollTo(y, { immediate: true, force: true });
  else window.scrollTo(0, y);
}

export function useLenis() {
  useEffect(() => {
    if (reducedMotion) return;
    const lenis = new Lenis({ lerp: 0.09 });
    instance = lenis;
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    // 見出しフォントの読み込みで高さが変わるので、ピン位置を測り直す
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      instance = null;
    };
  }, []);
}
