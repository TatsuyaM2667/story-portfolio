import { lazy, Suspense, useLayoutEffect, useMemo, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { S, COLORS, STAGE } from './world/state';
import { ProjectCard } from './components/ProjectCard';
import { projects, GITHUB_PROFILE, type Project } from './data/projects';
import { reducedMotion } from './hooks/useReducedMotion';
import { Logo, Circuit, Scope, Telemetry, Chirp, Packet, Gantt, Syscalls, Packages, Code, Pipeline, Stack, Sequence, HexDump, Ticker } from './Diagrams';
import s from './Experience.module.css';

const World = lazy(() => import('./world/World'));

const SCENES = 34; // タイムラインの長さ（単位）
const VH_PER_UNIT = 160;

const P = Object.fromEntries(projects.map((p) => [p.id, p]));
const C = COLORS;

/** カメラの立ち位置（場面と、最後の総集編の両方で使う） */
type Shot = typeof S.cam & { fog: [number, number] };
const SHOT: Record<string, Shot> = {
  core: { x: 4.5, y: 4.5, z: 10, tx: 0, ty: 3, tz: 0, fov: 40, roll: 0, fog: [30, 60] },
  pcb: { x: 0, y: 1.1, z: STAGE.pcb + 13, tx: 0, ty: 0, tz: STAGE.pcb, fov: 50, roll: 0, fog: [14, 40] },
  cansat: { x: 3.5, y: 1.8, z: -59.5, tx: -0.4, ty: 2.4, tz: -70, fov: 40, roll: 0, fog: [14, 34] },
  esp32: { x: 0.2, y: 2.7, z: -132.5, tx: 0.5, ty: 1.3, tz: -140, fov: 38, roll: 0, fog: [7, 16] },
  kernel: { x: 0, y: 1.6, z: -199, tx: 0, ty: 3.4, tz: -215, fov: 42, roll: 0, fog: [20, 40] },
  stream: { x: 0, y: 3, z: -292, tx: 0, ty: 3, tz: -340, fov: 55, roll: 0, fog: [20, 70] },
  crt: { x: 1.2, y: 3.1, z: -373, tx: 0, ty: 2.4, tz: -380, fov: 36, roll: 0, fog: [14, 30] },
  windows: { x: 0, y: 3.8, z: -436, tx: 0, ty: 3.4, tz: -450, fov: 46, roll: 0, fog: [20, 40] },
  gather: { x: 2.6, y: 2.4, z: -500, tx: 0, ty: 3, tz: -525, fov: 44, roll: 0, fog: [25, 50] },
  void: { x: 0, y: 3, z: 300, tx: 0, ty: 3, tz: 400, fov: 40, roll: 0, fog: [1, 2] },
};

/** 上の黒帯に出す場面名（タイムラインの時刻 → 名前） */
const CHAPTERS: [number, string][] = [
  [0, '00 POST'], [1.45, '01 CORE'], [4.4, '— INDEX'], [5.5, '02 CIRCUIT'], [8.2, '03 HARDWARE'], [10.95, '04 RADIO'],
  [13.55, '05 KERNEL'], [16.3, '06 SOURCE'], [18.9, '07 LANGUAGE'], [22.6, '08 DISTRIBUTION'], [25.7, '09 COMPOSITOR'],
  [28.3, '10 NEXT'], [30.8, '— RECAP'], [32.7, '— CREDITS'],
];

const POST = [
  'AME-BIOS v0.9  (C) TATSUYA',
  'CPU   : 1 core, curious',
  'MEMORY TEST : ',
  'DETECTING DEVICES ... ESP32 / LoRa / CanSat',
  'LOADING KERNEL ... linux 6.x (clang, BORE)',
  'USERLAND ... zig / odin / rust',
  'COMPOSITOR ... wonderland',
  'SCROLL TO BOOT',
];

const LANGS = [
  { k: 'zig', name: 'Zig', tag: 'No hidden control flow. comptime instead of macros.', bg: C.yellow },
  { k: 'odin', name: 'Odin', tag: 'Data-oriented. The joy of programming, kept simple.', bg: C.ame },
  { k: 'rust', name: 'Rust', tag: 'Memory safety without a garbage collector.', bg: C.red },
] as const;

const BUILT_WITH: [string, string][] = [
  ['c', 'C'], ['arduino', 'Arduino'], ['espressif', 'Espressif'], ['linux', 'Linux'], ['zig', 'Zig'], ['odin', 'Odin'],
  ['rust', 'Rust'], ['llvm', 'LLVM'], ['webassembly', 'WebAssembly'], ['wayland', 'Wayland'], ['firefoxbrowser', 'Firefox'],
];

const RECAP: [keyof typeof SHOT, string, number, string][] = [
  ['core', C.paper, 1, 'CORE'], ['pcb', C.ink, 1, 'CIRCUIT'], ['cansat', C.paper, 1, 'HARDWARE'], ['esp32', C.red, 0, 'RADIO'],
  ['kernel', C.red, 1, 'KERNEL'], ['stream', C.ink, 1, 'SOURCE'], ['crt', C.red, 0, 'DISTRIBUTION'], ['windows', C.paper, 1, 'COMPOSITOR'], ['gather', C.ink, 1, 'NEXT'],
];

/* ---------- 形（決定的に生成） ---------- */

function rng(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
}

/** 中心から放射するくさび */
function burstPath(n = 14) {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2, a1 = a0 + (Math.PI / n) * (0.35 + (i % 3) * 0.2);
    d += `M500 500 L${500 + Math.cos(a0) * 900} ${500 + Math.sin(a0) * 900} L${500 + Math.cos(a1) * 900} ${500 + Math.sin(a1) * 900} Z `;
  }
  return d;
}

/** {n/k} の星形多角形 */
function starPath(n: number, k: number, r = 420) {
  const pts = Array.from({ length: n }, (_, i) => {
    const a = -Math.PI / 2 + (((i * k) % n) / n) * Math.PI * 2;
    return `${(500 + Math.cos(a) * r).toFixed(1)} ${(500 + Math.sin(a) * r).toFixed(1)}`;
  });
  return `M${pts.join(' L')} Z`;
}

function confetti(n = 26) {
  const r = rng(4);
  const cols = [C.red, C.yellow, C.ame, C.paper, C.ink];
  return Array.from({ length: n }, (_, i) => ({ x: r() * 100, y: r() * 100, s: 1.5 + r() * 9, c: cols[i % cols.length] }));
}

const GLYPHS = '01#%&$@<>/=+*ABCDEF';
const $ = (k: string) => `[data-slot="${k}"]`;

export function Experience() {
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const burst = useMemo(() => burstPath(), []);
  const star = useMemo(() => starPath(7, 3), []);
  const star2 = useMemo(() => starPath(7, 2, 330), []);
  const dots = useMemo(() => confetti(), []);

  useLayoutEffect(() => {
    const q = gsap.utils.selector(root);
    const one = (sel: string) => q(sel)[0] as HTMLElement | undefined;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { ease: 'power2.inOut' },
        scrollTrigger: { trigger: track.current, start: 'top top', end: 'bottom bottom', scrub: reducedMotion ? true : 1 },
      });

      /* ---- 道具 ---- */
      const cam = (t: number, d: number, v: Partial<typeof S.cam>, ease = 'none') => tl.to(S.cam, { ...v, duration: d, ease }, t);
      const shot = (t: number, k: keyof typeof SHOT) => {
        const { fog: [near, far], ...c } = SHOT[k];
        tl.set(S.cam, c, t);
        tl.set(S.fog, { near, far }, t);
      };
      const val = (t: number, d: number, v: Partial<typeof S>, ease = 'none') => tl.to(S, { ...v, duration: d, ease }, t);
      const set = (t: number, v: Partial<typeof S>) => tl.set(S, v, t);
      const under = (t: number, hex: string, d = 0.02) => tl.to(q('[data-under]'), { backgroundColor: hex, duration: d, ease: 'none' }, t);
      const flash = (t: number, hex: string) => tl.fromTo(q('[data-flash]'), { autoAlpha: 1, backgroundColor: hex }, { autoAlpha: 0, duration: 0.12, ease: 'power2.out', immediateRender: false }, t);
      const show = (sel: string, t: number, d = 0.15, from: gsap.TweenVars = {}) =>
        tl.fromTo(q(sel), { autoAlpha: 0, ...from }, { autoAlpha: 1, x: 0, y: 0, xPercent: 0, yPercent: 0, scale: 1, rotate: 0, duration: d, ease: 'power3.out' }, t);
      const hide = (sel: string, t: number, d = 0.08, to: gsap.TweenVars = {}) => tl.to(q(sel), { autoAlpha: 0, duration: d, ease: 'power2.in', ...to }, t);
      /** 一文字ずつ叩きつける */
      const slam = (k: string, t: number, gap: number, until: number) => {
        show($(k), t, 0.01);
        tl.fromTo(q(`${$(k)} > *`), { autoAlpha: 0, scale: 2.4 }, { autoAlpha: 1, scale: 1, duration: 0.05, stagger: gap, ease: 'expo.out' }, t);
        hide($(k), until, 0.04);
      };
      /** 行ごとに下から覗かせる見出し（マスク） */
      const head = (k: string, t: number, until: number) => {
        show($(k), t, 0.01);
        tl.fromTo(q(`${$(k)} i`), { yPercent: 110 }, { yPercent: 0, duration: 0.16, stagger: 0.07, ease: 'expo.out' }, t);
        tl.to(q(`${$(k)} i`), { yPercent: -110, duration: 0.1, stagger: 0.04, ease: 'expo.in' }, until - 0.12);
        hide($(k), until, 0.01);
      };
      /** 白黒反転の明滅 */
      const strobe = (t: number, n: number, gap = 0.03) => {
        for (let i = 0; i < n; i++) tl.set(q('[data-inv]'), { autoAlpha: i % 2 ? 0 : 1 }, t + i * gap);
        tl.set(q('[data-inv]'), { autoAlpha: 0 }, t + n * gap);
      };
      /** 画面全体の後処理を一瞬だけ強くする */
      const fx = (t: number, key: 'glitch' | 'rgb' | 'pixel' | 'shake', peak: number, d = 0.2) =>
        tl.fromTo(S, { [key]: peak }, { [key]: key === 'pixel' ? 1 : 0, duration: d, ease: 'power2.out', immediateRender: false }, t);
      /** 画角を一瞬狭めて戻す（ズームパンチ） */
      const punch = (t: number, fov: number) => tl.fromTo(S.cam, { fov: fov * 0.7 }, { fov, duration: 0.14, ease: 'expo.out', immediateRender: false }, t);
      /** 上下から黒い扉が閉じて開く */
      const shutter = (t: number) => {
        tl.fromTo(q('[data-shut]'), { scaleY: 0 }, { scaleY: 1, duration: 0.06, ease: 'power3.in', immediateRender: false }, t);
        tl.to(q('[data-shut]'), { scaleY: 0, duration: 0.07, ease: 'power3.out' }, t + 0.1);
      };
      /** 斜めの帯が横切る */
      const wipe = (t: number, hex: string) => {
        tl.set(q('[data-wipe] i'), { backgroundColor: hex }, t);
        tl.fromTo(q('[data-wipe] i'), { xPercent: -130 }, { xPercent: 0, duration: 0.06, stagger: 0.012, ease: 'power2.in', immediateRender: false }, t);
        tl.to(q('[data-wipe] i'), { xPercent: 130, duration: 0.07, stagger: 0.012, ease: 'power2.out' }, t + 0.12);
      };
      /** 円が広がって画面を覆う */
      const iris = (t: number, hex: string) => {
        tl.fromTo(q('[data-iris]'), { autoAlpha: 1, backgroundColor: hex, clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(75% at 50% 50%)', duration: 0.1, ease: 'power2.in', immediateRender: false }, t);
        tl.set(q('[data-iris]'), { autoAlpha: 0 }, t + 0.12);
      };
      /** 被写界深度（ピント送り） */
      const focus = (t: number, d: number, px: number) => tl.to(q('[data-canvas]'), { filter: `blur(${px}px)`, duration: d, ease: 'power2.inOut' }, t);
      const draw = (sel: string, t: number, d: number, stagger = 0) => tl.fromTo(q(sel), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: d, stagger, ease: 'power1.inOut' }, t);
      const pop = (sel: string, t: number, stagger: gsap.StaggerVars | number = 0.05) => tl.fromTo(q(sel), { autoAlpha: 0, scale: 0.6 }, { autoAlpha: 1, scale: 1, duration: 0.06, stagger, ease: 'back.out(2)' }, t);
      /** タイプライター */
      const type = (sel: string, t: number, d: number, gap = 0) => {
        q(sel).forEach((el: HTMLElement, i: number) => {
          const full = (el.dataset.full ??= el.textContent ?? '');
          el.textContent = '';
          const p = { n: 0 };
          tl.to(p, { n: 1, duration: d, ease: 'none', onUpdate: () => {
            const k = Math.round(p.n * full.length);
            el.textContent = full.slice(0, k) + (k > 0 && k < full.length ? '▌' : '');
          } }, t + i * gap);
        });
      };
      /** でたらめな記号から正しい文字に落ち着く */
      const scramble = (sel: string, t: number, d: number) => {
        q(sel).forEach((el: HTMLElement) => {
          const full = (el.dataset.full ??= el.textContent ?? '');
          const p = { n: 0 };
          tl.fromTo(p, { n: 0 }, { n: 1, duration: d, ease: 'none', immediateRender: false, onUpdate: () => {
            const k = p.n * full.length;
            el.textContent = [...full].map((ch, i) => (i < k || ch === ' ' ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0])).join('');
          } }, t);
        });
      };
      const count = (sel: string, t: number, d: number, from: number, to: number, fmt: (v: number) => string) => {
        const el = one(sel);
        const p = { v: from };
        tl.fromTo(p, { v: from }, { v: to, duration: d, ease: 'none', onUpdate: () => { if (el) el.textContent = fmt(p.v); } }, t);
      };

      // 初期状態
      gsap.set(q('[data-wipe] i'), { xPercent: -130 });
      Object.assign(S.cam, { x: 0, y: 3, z: 17, tx: 0, ty: 3, tz: 0, fov: 40, roll: 0 });
      Object.assign(S.fog, { near: 30, far: 60 });
      Object.assign(S, { style: 1, floor: 0, spin: 0, pop: 0, reach: 0, speed: 0, boot: 0, tile: 0, gather: 0, wire: 0, pulse: 0, shake: 0, glitch: 0, rgb: 0, pixel: 1 });

      /* ===== 00 POST — 黒地。起動の自己診断が流れ、名前が割れる ===== */
      tl.fromTo(q('[data-post] li'), { autoAlpha: 0 }, { autoAlpha: 1, stagger: 0.06, duration: 0.01 }, 0.02);
      count('[data-mem]', 0.1, 0.35, 0, 16384, (v) => `${Math.round(v)}K${v >= 16383 ? ' OK' : ''}`);
      hide('[data-hint]', 0.05);
      fx(0.55, 'glitch', 1, 0.3);
      tl.to(q('[data-logo-a]'), { xPercent: -16, duration: 0.6, ease: 'power2.in' }, 0.6);
      tl.to(q('[data-logo-b]'), { xPercent: 16, duration: 0.6, ease: 'power2.in' }, 0.6);
      tl.to(q('[data-logo]'), { scale: 1.7, autoAlpha: 0, duration: 0.45, ease: 'power3.in' }, 0.85);
      strobe(1.2, 6, 0.035);
      hide('[data-post]', 1.3);
      hide('[data-hex]', 1.3);
      flash(1.45, C.paper);
      under(1.45, C.paper);

      /* ===== 01 CORE — 回る黒い球、くさび、飛び散る粒 ===== */
      cam(1.45, 2.9, { x: 4.5, y: 4.5, z: 10, tx: 0, ty: 3, tz: 0 }, 'power2.inOut');
      val(1.45, 2.9, { spin: Math.PI * 2 });
      show($('burst'), 1.45, 0.2, { scale: 0.4 });
      tl.fromTo(q(`${$('burst')} svg`), { rotate: 0 }, { rotate: 170, duration: 2.9, ease: 'none' }, 1.45);
      head('core-h', 1.6, 2.6);
      show($('core-sub'), 1.7, 0.05);
      type(`${$('core-sub')} span`, 1.72, 0.5);
      hide($('core-sub'), 2.6);
      val(2.6, 0.9, { pop: 1 }, 'power2.out');
      punch(2.6, 40);
      fx(2.6, 'shake', 1, 0.3);
      slam('slam-build', 2.75, 0.07, 3.2);
      strobe(3.2, 4);
      slam('slam-under', 3.32, 0.04, 3.78);
      show($('tickers'), 3.8, 0.05);
      tl.fromTo(q(`${$('tickers')} > *`), { xPercent: (i) => (i ? 60 : -60) }, { xPercent: 0, duration: 0.5, ease: 'none' }, 3.8);
      hide($('tickers'), 4.3, 0.04);
      wipe(4.28, C.ame);
      under(4.36, C.ame);
      hide($('burst'), 4.36, 0.01);

      /* ===== INDEX — 水色の地に、図形と目次 ===== */
      show($('menu'), 4.4, 0.02);
      (['ring', 'minus', 'plus', 'diamond'] as const).forEach((k, i) => {
        tl.fromTo(q(`[data-shape="${k}"]`), { autoAlpha: 0, scale: 0.2, rotate: -90 }, { autoAlpha: 1, scale: 1, rotate: 0, duration: 0.1, ease: 'back.out(2)' }, 4.45 + i * 0.22);
        if (i < 3) tl.to(q(`[data-shape="${k}"]`), { autoAlpha: 0, scale: 1.6, duration: 0.05 }, 4.45 + i * 0.22 + 0.18);
      });
      type(`${$('menu')} li`, 4.45, 0.06, 0.07);
      iris(5.38, C.ink);
      hide($('menu'), 5.48, 0.01);
      under(5.48, C.ink);

      /* ===== 02 CIRCUIT — 基板の上を低く飛ぶ。配線が伸び、信号が走る ===== */
      shot(5.5, 'pcb');
      cam(5.5, 1.4, { x: 2.5, y: 2.2, z: STAGE.pcb + 5, tx: 0, ty: 0, tz: STAGE.pcb });
      val(5.55, 1.2, { wire: 1 }, 'power1.inOut');
      val(6.2, 1.0, { pulse: 1 });
      head('pcb-h', 5.62, 6.65);
      pop(`${$('pins')} > *`, 6.0, 0.06);
      show($('pins'), 6.0, 0.01);
      hide($('pins'), 6.9);
      show($('scope'), 6.25, 0.12, { x: 40 });
      draw(`${$('scope')} [data-draw]`, 6.3, 0.6);
      show($('pcb-box'), 6.7, 0.15, { y: 30 });
      fx(6.9, 'rgb', 1, 0.25);
      cam(6.9, 0.7, { x: 0, y: 24, z: STAGE.pcb + 0.5, roll: 0.6, fov: 46 }, 'power2.inOut');
      show($('circuit'), 7.25, 0.02);
      draw(`${$('circuit')} [data-draw]`, 7.25, 0.4, 0.006);
      pop(`${$('circuit')} [data-pop]`, 7.55, 0.004);
      pop(`${$('tools')} > *`, 7.5, 0.08);
      show($('tools'), 7.5, 0.01);
      hide($('scope'), 7.9);
      hide($('pcb-box'), 7.95);
      hide($('tools'), 8.0);
      hide($('circuit'), 8.05);
      shutter(8.05);

      /* ===== COUNTDOWN → 03 HARDWARE ===== */
      under(8.12, C.ink);
      shot(8.12, 'void');
      show($('count'), 8.15, 0.01);
      q(`${$('count')} > *`).forEach((_: Element, i: number) => {
        tl.fromTo(q(`${$('count')} > *:nth-child(${i + 1})`), { autoAlpha: 0, scale: 2 }, { autoAlpha: 1, scale: 1, duration: 0.04, ease: 'expo.out' }, 8.18 + i * 0.1);
        if (i < 3) tl.set(q(`${$('count')} > *:nth-child(${i + 1})`), { autoAlpha: 0 }, 8.27 + i * 0.1);
      });
      fx(8.48, 'shake', 1.5, 0.2);
      hide($('count'), 8.58, 0.02);
      flash(8.6, C.paper);
      under(8.6, C.paper);
      shot(8.6, 'cansat');
      punch(8.6, 40);
      cam(8.6, 2.3, { x: 1.2, y: 1.1, z: -61.8, tx: -0.2, ty: 2.6 });
      show($('target'), 8.7, 0.15, { scale: 2 });
      head('hw-h', 8.75, 9.7);
      show($('telemetry'), 8.8, 0.12, { x: 40 });
      count('[data-alt]', 8.85, 1.8, 400, 0, (v) => String(Math.round(v)).padStart(4, '0'));
      count('[data-vel]', 8.85, 0.3, 0, -5.2, (v) => v.toFixed(1));
      draw(`${$('telemetry')} [data-draw]`, 8.85, 1.8);
      show($('hw-box'), 9.75, 0.15, { y: 30 });
      focus(9.75, 0.2, 5);
      focus(10.6, 0.15, 0);
      hide($('hw-box'), 10.8);
      hide($('target'), 10.8);
      hide($('telemetry'), 10.8);
      fx(10.85, 'glitch', 1, 0.15);

      /* ===== 04 RADIO — 赤。手が ESP32 へ伸びる。電波と、パケットの中身 ===== */
      flash(10.95, C.red);
      under(10.95, C.red);
      set(10.95, { style: 0 });
      shot(10.95, 'esp32');
      cam(10.95, 2.5, { x: -0.6, y: 2.2, z: -134 });
      val(11.0, 0.8, { reach: 1 }, 'power2.out');
      head('radio-h', 11.05, 11.8);
      show($('waves'), 11.5, 0.2, { scale: 0.3 });
      show($('chirp'), 11.6, 0.12, { x: 40 });
      draw(`${$('chirp')} [data-draw]`, 11.65, 0.08, 0.03);
      show($('packet'), 12.0, 0.05);
      pop(`${$('packet')} [data-pop]`, 12.0, 0.05);
      type(`${$('packet')} [data-type]`, 12.15, 0.4);
      show($('radio-box'), 12.3, 0.15, { y: 30 });
      hide($('chirp'), 12.95);
      hide($('packet'), 12.95);
      hide($('radio-box'), 12.95);
      fx(13.0, 'rgb', 1.2, 0.3);
      show($('split'), 13.0, 0.01);
      tl.fromTo(q(`${$('split')} > div`), { yPercent: (i) => (i % 2 ? -100 : 100) }, { yPercent: 0, duration: 0.1, stagger: 0.05, ease: 'expo.out' }, 13.02);
      tl.to(q(`${$('split')} > div`), { yPercent: (i) => (i % 2 ? 100 : -100), duration: 0.08, stagger: 0.04, ease: 'expo.in' }, 13.38);
      hide($('split'), 13.52, 0.01);
      hide($('waves'), 13.5);

      /* ===== 05 KERNEL — 赤。七芒星の前で膝をつく影。中身を覗く ===== */
      flash(13.55, C.ink);
      set(13.57, { style: 1 });
      shot(13.57, 'kernel');
      cam(13.57, 2.6, { y: 2.2, z: -202.5 });
      show($('star'), 13.6, 0.2, { scale: 0.3, rotate: -60 });
      tl.fromTo(q(`${$('star')} svg`), { rotate: 0 }, { rotate: -70, duration: 2.6, ease: 'none' }, 13.57);
      slam('slam-inside', 13.7, 0.06, 14.2);
      show($('tux'), 14.22, 0.01);
      punch(14.22, 42);
      strobe(14.24, 5, 0.04);
      hide($('tux'), 14.5, 0.02);
      show($('gantt'), 14.5, 0.12, { x: -40 });
      tl.fromTo(q('[data-bar]'), { scaleX: 0 }, { scaleX: 1, duration: 0.08, stagger: 0.012, ease: 'power2.out' }, 14.55);
      show($('syscalls'), 14.7, 0.12, { x: 40 });
      type(`${$('syscalls')} [data-type]`, 14.75, 0.1, 0.12);
      show($('kernel-box'), 15.2, 0.15, { y: 30 });
      hide($('gantt'), 15.9);
      hide($('syscalls'), 15.9);
      hide($('kernel-box'), 16.0);
      hide($('star'), 16.1);
      shutter(16.15);

      /* ===== 06 SOURCE — 光の線のトンネル。ソースから一つずつ ===== */
      under(16.22, C.ink);
      shot(16.25, 'stream');
      cam(16.25, 2.2, { z: -298, roll: 0.3 });
      val(16.25, 0.6, { speed: 1 }, 'power2.in');
      show($('src-title'), 16.35, 0.05);
      scramble(`${$('src-title')} [data-scr]`, 16.35, 0.45);
      hide($('src-title'), 17.3);
      show($('pkgs'), 16.55, 0.12, { x: 40 });
      tl.fromTo(q('[data-pkgs]'), { yPercent: 0 }, { yPercent: -50, duration: 1.8, ease: 'none' }, 16.6);
      tl.fromTo(q('[data-pbar]'), { scaleX: 0 }, { scaleX: 1, duration: 1.8, ease: 'none' }, 16.6);
      count('[data-pct]', 16.6, 1.8, 0, 100, (v) => `${Math.round(v)}%`);
      count('[data-counter]', 16.6, 1.8, 0, 94, (v) => String(Math.round(v)).padStart(3, '0'));
      fx(17.32, 'pixel', 28, 0.3);
      show($('src-box'), 17.4, 0.15, { y: 30 });
      hide($('src-box'), 18.45);
      hide($('pkgs'), 18.45);
      val(18.4, 0.45, { speed: 3 }, 'power3.in'); // スピードランプ
      cam(18.4, 0.45, { fov: 85 }, 'power3.in');
      fx(18.7, 'rgb', 1.5, 0.15);
      flash(18.86, C.paper);

      /* ===== 07 LANGUAGE — 言葉ごとに色が変わる ===== */
      cam(18.9, 0.01, { fov: 55, roll: 0 });
      val(18.9, 0.5, { speed: 0.3 });
      LANGS.forEach((l, i) => {
        const t0 = 18.9 + i * 0.75;
        under(t0, l.bg, 0.01);
        strobe(t0, 2, 0.02);
        show($(`lang-${l.k}`), t0, 0.01);
        tl.fromTo(q(`${$(`lang-${l.k}`)} [data-mark]`), { scale: 2.6, rotate: -12 }, { scale: 1, rotate: 0, duration: 0.12, ease: 'expo.out' }, t0);
        tl.fromTo(q(`${$(`lang-${l.k}`)} [data-ltext] > *`), { autoAlpha: 0, x: 60 }, { autoAlpha: 1, x: 0, duration: 0.1, stagger: 0.04, ease: 'power3.out' }, t0 + 0.08);
        type(`${$(`lang-${l.k}`)} [data-type]`, t0 + 0.16, 0.42);
        hide($(`lang-${l.k}`), t0 + 0.72, 0.02);
      });
      under(21.15, C.ink, 0.01);
      show($('kaleido'), 21.15, 0.01);
      tl.fromTo(q(`${$('kaleido')} > *`), { autoAlpha: 0, scale: 0 }, { autoAlpha: 1, scale: 1, duration: 0.05, stagger: { each: 0.02, grid: [3, 3], from: 'center' }, ease: 'back.out(2)' }, 21.15);
      strobe(21.35, 4, 0.03);
      hide($('kaleido'), 21.52, 0.02);
      show($('nagi-title'), 21.55, 0.02);
      scramble(`${$('nagi-title')} [data-scr]`, 21.55, 0.3);
      show($('pipeline'), 21.6, 0.02);
      pop(`${$('pipeline')} [data-pop]`, 21.6, 0.05);
      draw(`${$('pipeline')} [data-draw]`, 21.6, 0.4);
      show($('lang-box'), 21.95, 0.15, { y: 30 });
      hide($('nagi-title'), 22.5);
      hide($('pipeline'), 22.5);
      hide($('lang-box'), 22.5);

      /* ===== 08 DISTRIBUTION — CRT が起動する → Ame. と、積み上げた層 ===== */
      flash(22.58, C.red);
      under(22.6, C.red);
      set(22.6, { style: 0 });
      shot(22.6, 'crt');
      cam(22.6, 1.0, { x: -0.3, y: 2.6, z: -374.2 });
      val(22.65, 0.85, { boot: 1 });
      show($('crt-label'), 22.65, 0.02);
      type(`${$('crt-label')} span`, 22.66, 0.3);
      hide($('crt-label'), 23.5);
      fx(23.5, 'glitch', 1.2, 0.12);
      flash(23.6, C.ame);
      show($('ame'), 23.62, 0.02);
      tl.fromTo(q('[data-ame-dots] i'), { scale: 0 }, { scale: 1, duration: 0.15, stagger: 0.008, ease: 'back.out(3)' }, 23.65);
      show($('ame-title'), 23.65, 0.15, { scale: 1.5 });
      show($('stack'), 24.1, 0.01);
      tl.fromTo(q('[data-layer]'), { autoAlpha: 0, yPercent: 80 }, { autoAlpha: 1, yPercent: 0, duration: 0.08, stagger: { each: 0.08, from: 'end' }, ease: 'expo.out' }, 24.1);
      show($('ame-box'), 24.75, 0.15, { y: 30 });
      tl.fromTo(q($('ame')), { clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 100%)', duration: 0.12, ease: 'power3.in' }, 25.6);

      /* ===== 09 COMPOSITOR — 散らばった窓が並び直す ===== */
      under(25.7, C.paper);
      set(25.7, { style: 1 });
      shot(25.7, 'windows');
      cam(25.7, 2.3, { y: 3.4, z: -438 });
      val(25.75, 0.9, { tile: 1 }, 'power2.inOut');
      show($('wl-title'), 25.75, 0.02);
      scramble(`${$('wl-title')} [data-scr]`, 25.75, 0.35);
      show($('seq'), 26.4, 0.1, { x: 40 });
      pop(`${$('seq')} [data-pop]`, 26.45, 0.1);
      show($('wl-box'), 26.9, 0.15, { y: 30 });
      hide($('wl-title'), 27.95);
      hide($('seq'), 27.95);
      hide($('wl-box'), 27.95);
      // ホイップパン（素早く横に振ってぼかす）
      cam(28.0, 0.2, { tx: 14 }, 'power4.in');
      focus(28.0, 0.2, 10);
      fx(28.05, 'rgb', 1.5, 0.15);
      flash(28.22, C.paper);
      focus(28.24, 0.02, 0);

      /* ===== 10 NEXT — 黒地を、人が歩いて集まってくる ===== */
      under(28.25, C.ink);
      shot(28.25, 'gather');
      cam(28.25, 2.4, { x: 0, y: 3.2, z: -503 });
      val(28.3, 1.9, { gather: 1 });
      slam('slam-next', 28.4, 0.07, 28.95);
      show($('ff'), 29.0, 0.12, { scale: 0.5, rotate: -30 });
      head('next-h', 29.0, 29.9);
      hide($('ff'), 29.9);
      show($('next-box'), 29.75, 0.15, { y: 30 });
      hide($('next-box'), 30.6);

      /* ===== RECAP — 全場面を素早く切り返す ===== */
      show($('recap'), 30.8, 0.01);
      RECAP.forEach(([k, bg, style], i) => {
        const t0 = 30.8 + i * 0.13;
        shot(t0, k);
        under(t0, bg, 0.005);
        set(t0, { style });
        tl.set(q(`${$('recap')} > *`), { autoAlpha: 0 }, t0);
        tl.set(q(`${$('recap')} > *:nth-child(${i + 1})`), { autoAlpha: 1 }, t0);
        punch(t0, SHOT[k].fov);
        if (i % 3 === 2) strobe(t0 + 0.06, 2, 0.02);
      });
      fx(30.8, 'glitch', 0.6, 1.2);
      hide($('recap'), 32.0, 0.01);
      shot(32.0, 'void');
      under(32.0, C.ink, 0.005);
      head('final-h', 32.05, 32.65);

      /* ===== CREDITS ===== */
      show($('credits'), 32.7, 0.05);
      tl.fromTo(q('[data-roll]'), { yPercent: 25 }, { yPercent: -100, duration: 1.25, ease: 'none' }, 32.72);
      tl.set({}, {}, SCENES);

      // 黒帯の計器表示（場面名・番地・タイムコード・進み具合）
      const label = one('[data-chapter]');
      const addr = one('[data-addr]');
      const tc = one('[data-tc]');
      const bar = one('[data-progress]');
      tl.eventCallback('onUpdate', () => {
        const time = tl.time();
        const ch = CHAPTERS.filter(([t0]) => t0 <= time + 0.001).pop();
        if (label && ch && label.textContent !== ch[1]) label.textContent = ch[1];
        if (addr) addr.textContent = `0x${(0x7f3a0000 + Math.floor(time * 40960)).toString(16).toUpperCase()}`;
        const sec = time * 10;
        if (tc) tc.textContent = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(Math.floor(sec % 60)).padStart(2, '0')}:${String(Math.floor((sec % 1) * 24)).padStart(2, '0')}`;
        if (bar) bar.style.transform = `scaleX(${time / SCENES})`;
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={root} className={s.root}>
      {/* 下の層: 地の色と図形 */}
      <div className={s.under} data-under aria-hidden="true">
        <div className={s.hexWrap} data-hex><HexDump /></div>
        <div className={s.burst} data-slot="burst">
          <svg viewBox="0 0 1000 1000"><path d={burst} fill={C.red} /><circle cx="500" cy="500" r="300" fill={C.ame} opacity=".85" /></svg>
        </div>
        <div className={s.star} data-slot="star">
          <svg viewBox="0 0 1000 1000" fill="none" stroke={C.ink}>
            <circle cx="500" cy="500" r="455" strokeWidth="3" strokeDasharray="2 12" />
            <path d={star} strokeWidth="4" /><path d={star2} strokeWidth="2" />
            <circle cx="500" cy="500" r="120" fill={C.ink} opacity=".25" />
          </svg>
        </div>
      </div>

      <div className={s.canvas} data-canvas aria-hidden="true">
        <Suspense fallback={null}><World /></Suspense>
      </div>

      <div className={s.overlay}>
        {/* 00 POST */}
        <ol className={s.post} data-post aria-hidden="true">
          {POST.map((l, i) => <li key={l}>{l}{i === 2 && <b data-mem>0K</b>}</li>)}
        </ol>
        <h1 className={s.logo} data-logo>
          <span className={s.glitch} data-text="TATSU" data-logo-a>TATSU</span><span className={s.glitch} data-text="YA" data-logo-b>YA</span>
          <small>BUILD FROM SCRATCH — UNDERSTAND DEEPER</small>
        </h1>
        <p className={s.hint} data-hint>SCROLL ↓</p>

        {/* 01 CORE */}
        <Head k="core-h" lines={['From metal', 'to the', 'window.']} />
        <p className={s.sub} data-slot="core-sub"><span>Every layer, built by hand — then taken apart to see why it works.</span></p>
        <p className={s.slam} data-slot="slam-build" aria-label="Build">{[...'BUILD'].map((c, i) => <span key={i}>{c}</span>)}</p>
        <p className={`${s.slam} ${s.slamRed} ${s.slamSmall}`} data-slot="slam-under" aria-label="Understand">{[...'UNDERSTAND'].map((c, i) => <span key={i}>{c}</span>)}</p>
        <div className={s.tickers} data-slot="tickers">
          <Ticker text="Build from scratch" className={s.tickA} />
          <Ticker text="Understand deeper" className={s.tickB} reverse />
        </div>

        {/* INDEX */}
        <div className={s.menu} data-slot="menu" aria-hidden="true">
          <ol className={s.toc}>
            {['02 CIRCUIT', '03 HARDWARE', '04 RADIO', '05 KERNEL', '06 SOURCE', '07 LANGUAGE', '08 DISTRIBUTION', '09 COMPOSITOR', '10 NEXT'].map((l) => <li key={l}>{l}</li>)}
          </ol>
          <Shape k="ring" n="02" label="CIRCUIT" />
          <Shape k="minus" n="04" label="RADIO" />
          <Shape k="plus" n="05" label="KERNEL" />
          <Shape k="diamond" n="06+" label="SOURCE → NEXT" />
        </div>

        {/* 02 CIRCUIT */}
        <Head k="pcb-h" lines={['Every program', 'ends as current', 'on copper.']} paper />
        <div className={s.pins} data-slot="pins" aria-hidden="true">
          <span style={{ left: '18%', top: '30%' }}>VCC 3V3</span><span style={{ left: '70%', top: '26%' }}>GND</span>
          <span style={{ left: '24%', top: '62%' }}>GPIO21 · SDA</span><span style={{ left: '66%', top: '58%' }}>GPIO22 · SCL</span>
        </div>
        <div className={`${s.pTR}`} data-slot="scope"><Scope /></div>
        <div className={s.circuitWrap} data-slot="circuit"><Circuit /></div>
        <div className={s.tools} data-slot="tools" aria-label="Toolchain">
          <span><Logo name="c" label="C" />C</span><span><Logo name="arduino" label="Arduino" />Arduino</span><span><Logo name="espressif" label="Espressif" />ESP-IDF</span>
        </div>
        <Box slot="pcb-box" k="02 / CIRCUIT" title="Learned from the pins up." dark>
          Microcontrollers, sensors and buses. Before any OS, there is a clock line and a data line — and someone has to read them.
        </Box>

        {/* COUNTDOWN */}
        <div className={s.count} data-slot="count" aria-hidden="true"><b>3</b><b>2</b><b>1</b><b className={s.deploy}>DEPLOY</b></div>

        {/* 03 HARDWARE */}
        <div className={s.target} data-slot="target" aria-hidden="true"><i /><span>TARGET / CANSAT<br />DESCENT · PARACHUTE</span></div>
        <Head k="hw-h" lines={['A satellite', 'the size of', 'a soda can.']} />
        <div className={s.pTR} data-slot="telemetry"><Telemetry /></div>
        <Box slot="hw-box" k="03 / HARDWARE" title="Dropped from the sky. Lands on its own." right>
          My first build: a microcontroller, sensors and a battery packed into a can, released from altitude to come down and report back.<br />
          <b>National runner-up — Space Koshien, CanSat division.</b>
        </Box>

        {/* 04 RADIO */}
        <div className={s.waves} data-slot="waves" aria-hidden="true"><i /><i /><i /><i /></div>
        <Head k="radio-h" lines={['Reaching', 'for the air.']} paper />
        <div className={s.pTR} data-slot="chirp"><Chirp /></div>
        <div className={s.pMid} data-slot="packet"><Packet /></div>
        <Box slot="radio-box" k="04 / RADIO" title="Small boards, talking.">
          Wiring tiny computers together over radio — and making them think.
          <Chips ids={['esp32-ai-server', 'lora-rc-car', 'ttgo-rf-toolkit']} />
        </Box>
        <div className={s.split} data-slot="split" aria-hidden="true">
          <div><b>LoRa</b><span>920 MHz · long range</span></div>
          <div><Logo name="espressif" label="" className={s.splitLogo} /><b>WiFi</b><span>2.4 GHz · ESP32</span></div>
          <div><b>BLE</b><span>scan · advertise</span></div>
        </div>

        {/* 05 KERNEL */}
        <p className={`${s.slam} ${s.slamInk}`} data-slot="slam-inside" aria-label="Inside">{[...'INSIDE'].map((c, i) => <span key={i}>{c}</span>)}</p>
        <div className={s.tux} data-slot="tux"><Logo name="linux" label="Linux" /></div>
        <div className={s.pTL} data-slot="gantt"><Gantt /></div>
        <div className={s.pTR} data-slot="syscalls"><Syscalls /></div>
        <Box slot="kernel-box" k="05 / KERNEL" title="The insides of what runs everything." dark>
          Schedulers, memory, interrupts — it was all happening inside Linux. I moved from using it to rebuilding it: clang, the BORE scheduler, my own config.
        </Box>

        {/* 06 SOURCE */}
        <h2 className={`${s.srcTitle} ${s.glitch}`} data-slot="src-title" data-text="LINUX FROM SCRATCH"><span data-scr>LINUX FROM SCRATCH</span></h2>
        <div className={s.pTR} data-slot="pkgs"><Packages /></div>
        <Box slot="src-box" k="06 / SOURCE" title="From source, one package at a time." dark>
          The toolchain, the libraries, the kernel — stacked by hand until it booted.
          <span className={s.counter}>PKG <b data-counter>000</b> / 094</span>
          <Chips ids={['lfs']} />
        </Box>

        {/* 07 LANGUAGE */}
        {LANGS.map((l) => (
          <section key={l.k} className={`${s.lang} ${s[`lang_${l.k}`]}`} data-slot={`lang-${l.k}`} aria-label={l.name}>
            <div className={s.langMark} data-mark><Logo name={l.k} label={`${l.name} logo`} className={s.langLogo} /></div>
            <div className={s.langText} data-ltext>
              <h3>{l.name}</h3>
              <p>{l.tag}</p>
              <Code lang={l.k} />
            </div>
          </section>
        ))}
        <div className={s.kaleido} data-slot="kaleido" aria-hidden="true">
          {Array.from({ length: 9 }, (_, i) => {
            const l = LANGS[i % 3];
            return <div key={i} style={{ background: [C.yellow, C.ink, C.ame, C.red, C.paper][i % 5] }}><Logo name={l.k} label="" /></div>;
          })}
        </div>
        <h2 className={`${s.nagiTitle} ${s.glitch}`} data-slot="nagi-title" data-text="NAGISCRIPT"><span data-scr>NAGISCRIPT</span></h2>
        <div className={s.pPipe} data-slot="pipeline"><Pipeline /></div>
        <Box slot="lang-box" k="07 / LANGUAGE" title="Then, the language itself." right dark>
          After learning Zig, Odin and Rust, I started writing my own — on LLVM, built to talk to all of them.
          <Chips ids={['nagiscript', 'terminal-pixel-animation']} />
        </Box>

        {/* 08 DISTRIBUTION */}
        <p className={s.crtLabel} data-slot="crt-label"><span>BOOTING ame-linux …</span></p>
        <section className={s.ame} data-slot="ame" aria-label="Ame Linux">
          <div className={s.ameDots} data-ame-dots aria-hidden="true">
            {dots.map((d, i) => <i key={i} style={{ left: `${d.x}%`, top: `${d.y}%`, width: `${d.s}vmin`, height: `${d.s}vmin`, background: d.c }} />)}
          </div>
          <h2 className={s.ameTitle} data-slot="ame-title"><small>08 / DISTRIBUTION — every layer, given one name.</small>Ame.</h2>
          <div className={s.stackWrap} data-slot="stack"><Stack /></div>
          <Box slot="ame-box" k="AME LINUX" title="Boots into a Zig PID 1."><Chips ids={['ame-build']} /></Box>
        </section>

        {/* 09 COMPOSITOR */}
        <h2 className={`${s.wlTitle} ${s.glitch}`} data-slot="wl-title" data-text="WONDERLAND"><Logo name="wayland" label="Wayland" className={s.wlLogo} /><span data-scr>WONDERLAND</span></h2>
        <div className={s.pTR} data-slot="seq"><Sequence /></div>
        <Box slot="wl-box" k="09 / COMPOSITOR" title="Rearranging the windows.">
          A Wayland compositor of my own, and the wallpaper daemon that sits behind it.
          <Chips ids={['wonderland', 'wonderland-bg']} />
        </Box>

        {/* 10 NEXT */}
        <p className={`${s.slam} ${s.slamPaper}`} data-slot="slam-next" aria-label="Next">{[...'NEXT.'].map((c, i) => <span key={i}>{c}</span>)}</p>
        <div className={s.ff} data-slot="ff"><Logo name="firefoxbrowser" label="Firefox" /></div>
        <Head k="next-h" lines={['A browser', 'that remembers.']} paper right />
        <Box slot="next-box" k="10 / NEXT" title="A place to gather." right dark>
          The next layer is the browser — one that remembers, belongs to you, and bends to you.
          <Chips ids={['kasumi']} />
        </Box>

        {/* RECAP */}
        <div className={s.recap} data-slot="recap" aria-hidden="true">
          {RECAP.map(([, , , n], i) => <p key={n}><b>{String(i + 1).padStart(2, '0')}</b>{n}</p>)}
        </div>
        <Head k="final-h" lines={['Build from scratch.', 'Understand deeper.']} paper center />

        {/* CREDITS */}
        <section className={s.credits} data-slot="credits" aria-label="Credits">
          <div className={s.roll} data-roll>
            <p className={s.rollHead}>TATSUYA — BUILD FROM SCRATCH</p>
            {projects.map((p) => <p key={p.id}><span>{p.tags.slice(0, 2).join(' / ')}</span>{p.title}</p>)}
            <p><span>models</span>Blender (cloth simulation)</p>
            <p><span>engine</span>three.js / GSAP / Lenis</p>
            <div className={s.builtWith}>{BUILT_WITH.map(([k, n]) => <Logo key={k} name={k} label={n} />)}</div>
            <p><span>logos are trademarks of their respective owners</span></p>
            <p className={s.rollHead}>THANK YOU FOR WATCHING ↓</p>
          </div>
        </section>

        {/* 転換用の層 */}
        <div className={s.wipe} data-wipe aria-hidden="true">{Array.from({ length: 6 }, (_, i) => <i key={i} />)}</div>
        <div className={s.iris} data-iris aria-hidden="true" />
        <div className={s.shutTop} data-shut aria-hidden="true" />
        <div className={s.shutBottom} data-shut aria-hidden="true" />
        <div className={s.flash} data-flash aria-hidden="true" />
        <div className={s.invert} data-inv aria-hidden="true" />
      </div>

      {/* 黒帯と計器表示 */}
      <header className={`${s.bar} ${s.top}`}>
        <span className={s.mark}>TATSUYA.SYS</span>
        <span data-chapter>00 POST</span>
        <a href={GITHUB_PROFILE} target="_blank" rel="noopener noreferrer">GITHUB ↗</a>
      </header>
      <div className={`${s.bar} ${s.bottom}`} aria-hidden="true">
        <span data-tc>00:00:00</span>
        <span className={s.progress}><i data-progress /></span>
        <span className={s.addr} data-addr>0x7F3A0000</span>
        <span>REC ●</span>
      </div>

      <div ref={track} style={{ height: `${SCENES * VH_PER_UNIT}vh` }} aria-hidden="true" />

      {/* 作品一覧は固定画面の外。普通のページとして最後まで読める */}
      <section className={s.works} aria-label="Projects">
        <h2 className={s.worksHead}><span>Build from scratch.</span><span>Understand deeper.</span></h2>
        <div className={s.worksGrid}>
          {projects.map((p) => <ProjectCard key={p.id} project={p} />)}
          <a className={s.github} href={GITHUB_PROFILE} target="_blank" rel="noopener noreferrer">EVERYTHING ON GITHUB →</a>
        </div>
      </section>
    </div>
  );
}

/** 行ごとにマスクで出る見出し */
function Head({ k, lines, paper, right, center }: { k: string; lines: string[]; paper?: boolean; right?: boolean; center?: boolean }) {
  return (
    <h2 className={`${s.head} ${paper ? s.headPaper : ''} ${right ? s.headR : ''} ${center ? s.headC : ''}`} data-slot={k}>
      {lines.map((l) => <span key={l}><i>{l}</i></span>)}
    </h2>
  );
}

function Shape({ k, n, label }: { k: 'ring' | 'minus' | 'plus' | 'diamond'; n: string; label: string }) {
  return (
    <div className={s.shape} data-shape={k}>
      <svg viewBox="0 0 200 200">
        {k === 'ring' && <><circle cx="100" cy="100" r="62" fill="none" stroke={C.red} strokeWidth="14" />{[0, 90, 180, 270].map((a) => <circle key={a} cx={100 + Math.cos((a * Math.PI) / 180) * 62} cy={100 + Math.sin((a * Math.PI) / 180) * 62} r="13" fill={C.yellow} stroke={C.paper} strokeWidth="4" />)}</>}
        {k === 'minus' && <><circle cx="100" cy="100" r="86" fill={C.paper} /><rect x="64" y="94" width="72" height="12" fill={C.red} /><circle cx="100" cy="34" r="9" fill={C.ame} /></>}
        {k === 'plus' && <><rect x="92" y="30" width="16" height="140" rx="8" fill={C.paper} /><rect x="30" y="92" width="140" height="16" rx="8" fill={C.paper} />{[[55, 55], [145, 55], [55, 145], [145, 145]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="9" fill={C.red} />)}</>}
        {k === 'diamond' && <><rect x="55" y="55" width="90" height="90" transform="rotate(45 100 100)" fill={C.yellow} /><rect x="78" y="78" width="44" height="44" transform="rotate(45 100 100)" fill={C.ame} /></>}
      </svg>
      <p><b>{n}</b>{label}</p>
    </div>
  );
}

/** 注釈ボックス。中身が多くても画面からはみ出さない（中でスクロール） */
function Box({ slot, k, title, children, right, dark }: { slot: string; k: string; title: string; children: React.ReactNode; right?: boolean; dark?: boolean }) {
  return (
    <aside className={`${s.box} ${right ? s.right : ''} ${dark ? s.dark : ''}`} data-slot={slot}>
      <span className={s.boxNo}>{k}</span>
      <h2 className={s.boxTitle}>{title}</h2>
      <div className={s.boxBody}>{children}</div>
    </aside>
  );
}

const STATUS: Record<Project['status'], string> = { released: 'RELEASED', wip: 'IN PROGRESS', planned: 'PLANNED' };

/** 場面の中で見せる小さな作品タグ。詳しいカードは最後の一覧に出す */
function Chips({ ids }: { ids: string[] }) {
  return (
    <ul className={s.chips}>
      {ids.map((id) => {
        const p = P[id];
        if (!p) return null;
        return (
          <li key={id}>
            <span className={s.chipStatus}>{STATUS[p.status]}</span>
            <b>{p.title}</b>
            <em>{p.summary}</em>
            {p.repo
              ? <a href={p.repo} target="_blank" rel="noopener noreferrer" aria-label={`${p.title} on GitHub (new tab)`}>GITHUB ↗</a>
              : <span className={s.chipOff}>COMING SOON</span>}
          </li>
        );
      })}
    </ul>
  );
}

ScrollTrigger.config({ ignoreMobileResize: true });
