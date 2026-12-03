import { lazy, Suspense, useLayoutEffect, useMemo, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { S, COLORS } from './world/state';
import { ProjectCard } from './components/ProjectCard';
import { projects, GITHUB_PROFILE, type Project } from './data/projects';
import { reducedMotion } from './hooks/useReducedMotion';
import s from './Experience.module.css';

const World = lazy(() => import('./world/World'));

const SCENES = 18; // タイムラインの長さ（単位）
const VH_PER_UNIT = 170;

const P = Object.fromEntries(projects.map((p) => [p.id, p]));

/** 上の黒帯に出す場面名（タイムラインの時刻 → 名前） */
const CHAPTERS: [number, string][] = [
  [0, '00 BOOT'], [1.2, '01 CORE'], [3.6, '— INDEX'], [4.4, '02 HARDWARE'], [6.0, '03 RADIO'], [7.8, '04 KERNEL'],
  [9.4, '05 SOURCE'], [11.0, '06 LANGUAGE'], [12.4, '07 DISTRIBUTION'], [14.0, '08 COMPOSITOR'], [15.6, '09 NEXT'], [17.0, '— CREDITS'],
];

const INTRO = [
  'tatsuya@ame ~ $ ./build --from-scratch',
  '[ ok ] hardware   ESP32 / LoRa / CanSat',
  '[ ok ] kernel     linux 6.x (clang, BORE)',
  '[ ok ] userland   zig / odin / rust',
  '[ .. ] compositor wonderland',
];

/* ---------- 形（決定的に生成） ---------- */

function rng(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
}

/** 中心から放射するくさび（参考映像の、色の三角が広がる背景） */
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

/** 飛び散る丸（DOM） */
function confetti(n = 26) {
  const r = rng(4);
  const cols = [COLORS.red, COLORS.yellow, COLORS.ame, COLORS.paper, COLORS.ink];
  return Array.from({ length: n }, (_, i) => ({ x: r() * 100, y: r() * 100, s: 1.5 + r() * 9, c: cols[i % cols.length] }));
}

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
      const cam = (t: number, d: number, v: Partial<typeof S.cam>, ease = 'power2.inOut') => tl.to(S.cam, { ...v, duration: d, ease }, t);
      const cut = (t: number, v: Partial<typeof S.cam>) => tl.set(S.cam, v, t);
      const fog = (t: number, near: number, far: number) => tl.set(S.fog, { near, far }, t);
      const val = (t: number, d: number, v: Partial<typeof S>, ease = 'none') => tl.to(S, { ...v, duration: d, ease }, t);
      const set = (t: number, v: Partial<typeof S>) => tl.set(S, v, t);
      const under = (t: number, hex: string, d = 0.04) => tl.to(q('[data-under]'), { backgroundColor: hex, duration: d, ease: 'none' }, t);
      const flash = (t: number, hex: string) => tl.fromTo(q('[data-flash]'), { autoAlpha: 1, backgroundColor: hex }, { autoAlpha: 0, duration: 0.12, ease: 'power2.out', immediateRender: false }, t); // 同じ要素に何度も使うので、作った時点では描かない
      const show = (sel: string, t: number, d = 0.2, from: gsap.TweenVars = {}) =>
        tl.fromTo(q(sel), { autoAlpha: 0, ...from }, { autoAlpha: 1, x: 0, y: 0, xPercent: 0, yPercent: 0, scale: 1, rotate: 0, duration: d, ease: 'power3.out' }, t);
      const hide = (sel: string, t: number, d = 0.1, to: gsap.TweenVars = {}) => tl.to(q(sel), { autoAlpha: 0, duration: d, ease: 'power2.in', ...to }, t);
      /** 大きな一文字ずつの見せ方（参考映像の「全」「部」） */
      const slam = (sel: string, t: number, gap = 0.08) => {
        tl.fromTo(q(`${sel} > *`), { autoAlpha: 0, scale: 2.2 }, { autoAlpha: 1, scale: 1, duration: 0.06, stagger: gap, ease: 'expo.out' }, t);
      };

      // 初期状態
      Object.assign(S.cam, { x: 0, y: 3, z: 17, tx: 0, ty: 3, tz: 0, fov: 40, roll: 0 });
      Object.assign(S.fog, { near: 30, far: 60 });
      Object.assign(S, { style: 1, floor: 0, spin: 0, pop: 0, reach: 0, speed: 0, boot: 0, tile: 0, gather: 0 });

      /* 00 BOOT — 黒地にロゴ。割れて、白く光る */
      tl.fromTo(q('[data-intro] li'), { autoAlpha: 0 }, { autoAlpha: 1, stagger: 0.07, duration: 0.01 }, 0.02);
      tl.to(q('[data-logo-a]'), { xPercent: -14, duration: 0.6, ease: 'power2.in' }, 0.5);
      tl.to(q('[data-logo-b]'), { xPercent: 14, duration: 0.6, ease: 'power2.in' }, 0.5);
      tl.to(q('[data-logo]'), { scale: 1.6, autoAlpha: 0, duration: 0.5, ease: 'power3.in' }, 0.7);
      hide('[data-intro]', 0.9);
      hide('[data-hint]', 0.05);
      flash(1.15, COLORS.paper);
      under(1.15, COLORS.paper);

      /* 01 CORE — 回る黒い球、くさび、飛び散る粒 */
      cam(1.15, 2.4, { x: 4.5, y: 4.5, z: 10, tx: 0, ty: 3, tz: 0 });
      val(1.15, 2.4, { spin: Math.PI * 2 });
      show('[data-burst]', 1.15, 0.2, { scale: 0.4 });
      tl.fromTo(q('[data-burst] svg'), { rotate: 0 }, { rotate: 160, duration: 2.4, ease: 'none' }, 1.15);
      show('[data-core-v]', 1.35, 0.25, { y: 40 });
      show('[data-core-en]', 1.45, 0.25, { y: 20 });
      hide('[data-core-v]', 2.25);
      hide('[data-core-en]', 2.25);
      val(2.3, 0.9, { pop: 1 }, 'power2.out');
      slam('[data-slam-1]', 2.4, 0.12);
      hide('[data-slam-1]', 2.95, 0.06);
      slam('[data-slam-2]', 3.0, 0.1);
      hide('[data-slam-2]', 3.5, 0.06);
      hide('[data-burst]', 3.55);

      /* — INDEX — 水色の地に、図形で章を並べる */
      show('[data-menu]', 3.6, 0.05);
      (['ring', 'minus', 'plus', 'diamond'] as const).forEach((k, i) => {
        tl.fromTo(q(`[data-shape="${k}"]`), { autoAlpha: 0, scale: 0.2, rotate: -90 }, { autoAlpha: 1, scale: 1, rotate: 0, duration: 0.1, ease: 'back.out(2)' }, 3.62 + i * 0.18);
        if (i < 3) tl.to(q(`[data-shape="${k}"]`), { autoAlpha: 0, scale: 1.6, duration: 0.05 }, 3.62 + i * 0.18 + 0.16);
      });
      tl.fromTo(q('[data-menu]'), { clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.18, ease: 'power3.in' }, 4.32);

      /* 02 HARDWARE — 浮かぶ CanSat を見上げる */
      under(4.3, COLORS.paper);
      set(4.3, { pop: 0 });
      cut(4.35, { x: 3.5, y: 1.8, z: -59.5, tx: -0.4, ty: 2.4, tz: -70, fov: 40 });
      fog(4.35, 14, 34);
      cam(4.35, 1.6, { x: 1.2, y: 1.1, z: -61.8, tx: -0.2, ty: 2.6 }, 'none');
      show('[data-target]', 4.5, 0.15, { scale: 2 });
      show('[data-hw-v]', 4.55, 0.25, { y: 40 });
      show('[data-hw]', 4.75, 0.2, { y: 30 });
      hide('[data-target]', 5.85);
      hide('[data-hw-v]', 5.85);
      hide('[data-hw]', 5.85);

      /* 03 RADIO — 赤い地で、手が ESP32 へ伸びる → 画面が三つに割れる */
      flash(5.95, COLORS.red);
      under(5.95, COLORS.red);
      set(5.97, { style: 0 });
      cut(6.0, { x: 0.2, y: 2.7, z: -132.5, tx: 0.5, ty: 1.3, tz: -140, fov: 38 });
      fog(6.0, 7, 16);
      cam(6.0, 1.7, { x: -0.6, y: 2.2, z: -134 }, 'none');
      val(6.05, 0.75, { reach: 1 }, 'power2.out');
      show('[data-waves]', 6.6, 0.2, { scale: 0.3 });
      show('[data-radio]', 6.3, 0.2, { y: 30 });
      show('[data-split]', 6.98, 0.02);
      hide('[data-split]', 7.6, 0.02);
      tl.fromTo(q('[data-split] > div'), { yPercent: (i) => (i % 2 ? -100 : 100) }, { yPercent: 0, duration: 0.12, stagger: 0.05, ease: 'expo.out' }, 7.0);
      tl.to(q('[data-split] > div'), { yPercent: (i) => (i % 2 ? 100 : -100), duration: 0.1, stagger: 0.04, ease: 'expo.in' }, 7.42);
      hide('[data-waves]', 7.65);
      hide('[data-radio]', 7.65);

      /* 04 KERNEL — 黒 → 赤。七芒星の前で、膝をつく影 */
      flash(7.75, COLORS.ink);
      under(7.75, COLORS.red);
      set(7.77, { style: 1 });
      cut(7.8, { x: 0, y: 1.6, z: -199, tx: 0, ty: 3.4, tz: -215, fov: 42 });
      fog(7.8, 20, 40);
      cam(7.8, 1.6, { y: 2.2, z: -202.5 }, 'none');
      show('[data-star]', 7.82, 0.2, { scale: 0.3, rotate: -60 });
      tl.fromTo(q('[data-star] svg'), { rotate: 0 }, { rotate: -50, duration: 1.6, ease: 'none' }, 7.8);
      slam('[data-slam-3]', 8.05, 0.12);
      hide('[data-slam-3]', 8.5, 0.06);
      show('[data-kernel]', 8.6, 0.2, { y: 30 });
      hide('[data-kernel]', 9.25);
      hide('[data-star]', 9.3);

      /* 05 SOURCE — 光の線が流れるトンネル（LFS） */
      flash(9.35, COLORS.paper);
      under(9.35, COLORS.ink);
      cut(9.4, { x: 0, y: 3, z: -292, tx: 0, ty: 3, tz: -340, fov: 55, roll: 0 });
      fog(9.4, 20, 70);
      cam(9.4, 1.6, { z: -298, roll: 0.25 }, 'none');
      val(9.4, 0.6, { speed: 1 }, 'power2.in');
      show('[data-src-title]', 9.55, 0.15, { scale: 1.4 });
      const counter = one('[data-counter]');
      const pkg = { n: 0 };
      tl.to(pkg, { n: 94, duration: 1.3, ease: 'none', onUpdate: () => { if (counter) counter.textContent = String(Math.round(pkg.n)).padStart(3, '0'); } }, 9.5);
      show('[data-src]', 9.9, 0.2, { y: 30 });
      hide('[data-src-title]', 10.85);
      hide('[data-src]', 10.85);

      /* 06 LANGUAGE — 一語ずつ、色ごと切り替える */
      ([['zig', COLORS.yellow], ['odin', COLORS.paper], ['rust', COLORS.red]] as const).forEach(([k, c], i) => {
        const t0 = 11.0 + i * 0.32;
        under(t0, c, 0.01);
        tl.fromTo(q(`[data-lang="${k}"]`), { autoAlpha: 0, scale: 1.8 }, { autoAlpha: 1, scale: 1, duration: 0.08, ease: 'expo.out' }, t0);
        tl.to(q(`[data-lang="${k}"]`), { autoAlpha: 0, duration: 0.04 }, t0 + 0.28);
      });
      val(11.0, 1.3, { speed: 0.3 });
      under(11.96, COLORS.ink, 0.01);
      show('[data-lang-box]', 12.0, 0.15, { y: 30 });
      hide('[data-lang-box]', 12.32);

      /* 07 DISTRIBUTION — CRT が起動する → Ame. */
      flash(12.38, COLORS.red);
      under(12.38, COLORS.red);
      set(12.4, { style: 0 });
      cut(12.4, { x: 1.2, y: 3.1, z: -373, tx: 0, ty: 2.4, tz: -380, fov: 36, roll: 0 });
      fog(12.4, 14, 30);
      cam(12.4, 1.0, { x: -0.3, y: 2.6, z: -374.2 }, 'none');
      val(12.45, 0.75, { boot: 1 });
      show('[data-crt-label]', 12.5, 0.15, { y: 20 });
      hide('[data-crt-label]', 13.3);
      flash(13.4, COLORS.ame);
      show('[data-ame]', 13.42, 0.05);
      tl.fromTo(q('[data-ame-dots] i'), { scale: 0 }, { scale: 1, duration: 0.15, stagger: 0.008, ease: 'back.out(3)' }, 13.45);
      show('[data-ame-title]', 13.45, 0.15, { scale: 1.5 });
      show('[data-ame-box]', 13.55, 0.15, { y: 30 });
      tl.fromTo(q('[data-ame]'), { clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 100%)', duration: 0.15, ease: 'power3.in' }, 13.92);

      /* 08 COMPOSITOR — 散らばった窓が並び直す */
      under(13.95, COLORS.paper);
      set(13.95, { style: 1 });
      cut(14.0, { x: 0, y: 3.8, z: -436, tx: 0, ty: 3.4, tz: -450, fov: 46 });
      fog(14.0, 20, 40);
      cam(14.0, 1.5, { y: 3.4, z: -438 }, 'none');
      val(14.05, 0.9, { tile: 1 }, 'power2.inOut');
      show('[data-wl-title]', 14.1, 0.12, { scale: 1.3 });
      show('[data-wl]', 14.7, 0.2, { y: 30 });
      hide('[data-wl-title]', 15.45);
      hide('[data-wl]', 15.45);

      /* 09 NEXT — 黒地を、人が歩いて集まってくる */
      flash(15.55, COLORS.paper);
      under(15.55, COLORS.ink);
      cut(15.6, { x: 2.6, y: 2.4, z: -500, tx: 0, ty: 3, tz: -525, fov: 44 });
      fog(15.6, 25, 50);
      cam(15.6, 1.3, { x: 0, y: 3.2, z: -503 }, 'none');
      val(15.62, 1.2, { gather: 1 });
      slam('[data-slam-4]', 15.75, 0.1);
      hide('[data-slam-4]', 16.25, 0.06);
      show('[data-next]', 16.3, 0.2, { y: 30 });
      hide('[data-next]', 16.9);

      /* — CREDITS — 黒地にスタッフロール */
      show('[data-credits]', 16.95, 0.08);
      tl.fromTo(q('[data-roll]'), { yPercent: 30 }, { yPercent: -100, duration: 1.0, ease: 'none' }, 17.0);
      tl.set({}, {}, SCENES);

      // 黒帯の場面名・タイムコード・進み具合
      const label = one('[data-chapter]');
      const tc = one('[data-tc]');
      const bar = one('[data-progress]');
      tl.eventCallback('onUpdate', () => {
        const time = tl.time();
        const ch = CHAPTERS.filter(([t0]) => t0 <= time + 0.001).pop();
        if (label && ch && label.textContent !== ch[1]) label.textContent = ch[1];
        const sec = time * 10;
        if (tc) tc.textContent = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(Math.floor(sec % 60)).padStart(2, '0')}:${String(Math.floor((sec % 1) * 24)).padStart(2, '0')}`;
        if (bar) bar.style.transform = `scaleX(${time / SCENES})`;
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={root} className={s.root}>
      <div className={s.under} data-under aria-hidden="true">
        <div className={s.burst} data-burst>
          <svg viewBox="0 0 1000 1000"><path d={burst} fill={COLORS.red} /><circle cx="500" cy="500" r="300" fill={COLORS.ame} opacity=".85" /></svg>
        </div>
        <div className={s.star} data-star>
          <svg viewBox="0 0 1000 1000" fill="none" stroke={COLORS.ink}>
            <circle cx="500" cy="500" r="455" strokeWidth="3" strokeDasharray="2 12" />
            <path d={star} strokeWidth="4" /><path d={star2} strokeWidth="2" />
            <circle cx="500" cy="500" r="120" fill={COLORS.ink} opacity=".25" />
          </svg>
        </div>
        {(['zig', 'odin', 'rust'] as const).map((k) => <p key={k} className={`${s.lang} ${s[k]}`} data-lang={k}>{k}</p>)}
      </div>

      <div className={s.canvas} aria-hidden="true">
        <Suspense fallback={null}><World /></Suspense>
      </div>

      <div className={s.overlay}>
        {/* 00 BOOT */}
        <ol className={s.intro} data-intro aria-hidden="true">{INTRO.map((l) => <li key={l}>{l}</li>)}</ol>
        <h1 className={s.logo} data-logo>
          <span className={s.glitch} data-text="TATSU" data-logo-a>TATSU</span><span className={s.glitch} data-text="YA" data-logo-b>YA</span>
          <small>BUILD FROM SCRATCH — 作って、理解する。</small>
        </h1>
        <p className={s.hint} data-hint>SCROLL ↓</p>

        {/* 01 CORE */}
        <p className={s.vertical} data-core-v>金属から、<br />窓まで。</p>
        <p className={s.en} data-core-en>from metal to the window — every layer, by hand.</p>
        <p className={s.slam} data-slam-1 aria-label="作る"><span>作</span><span>る</span></p>
        <p className={`${s.slam} ${s.slamRed}`} data-slam-2 aria-label="理解する"><span>理</span><span>解</span><span>す</span><span>る</span></p>

        {/* INDEX */}
        <div className={s.menu} data-menu aria-hidden="true">
          <Shape k="ring" n="02" label="HARDWARE" />
          <Shape k="minus" n="03" label="RADIO" />
          <Shape k="plus" n="04" label="KERNEL" />
          <Shape k="diamond" n="05+" label="SOURCE → NEXT" />
        </div>

        {/* 02 HARDWARE */}
        <div className={s.target} data-target aria-hidden="true"><i /><span>TARGET / CANSAT<br />ALT 0312m  VEL -5.2m/s</span></div>
        <p className={s.vertical} data-hw-v>空き缶の、<br />衛星。</p>
        <Box data="hw" k="02 / HARDWARE" title="空から落とす、手のひらの衛星。" right>
          最初につくったのは CanSat。マイコンとセンサーと電池を缶に詰め、自分で降りてくる衛星。<br />
          <b>宇宙甲子園 CanSat 部門 全国準優勝。</b>
        </Box>

        {/* 03 RADIO */}
        <div className={s.waves} data-waves aria-hidden="true"><i /><i /><i /><i /></div>
        <Box data="radio" k="03 / RADIO" title="電波に、手を伸ばす。">
          小さな基板どうしをつないで、考えさせる。
          <Chips ids={['esp32-ai-server', 'lora-rc-car', 'ttgo-rf-toolkit']} />
        </Box>
        <div className={s.split} data-split aria-hidden="true">
          <div><b>LoRa</b><span>920MHz / long range</span></div>
          <div><b>WiFi</b><span>2.4GHz / ESP32</span></div>
          <div><b>BLE</b><span>scan / advertise</span></div>
        </div>

        {/* 04 KERNEL */}
        <p className={`${s.slam} ${s.slamInk}`} data-slam-3 aria-label="中身"><span>中</span><span>身</span></p>
        <Box data="kernel" k="04 / KERNEL" title="動かしているものの、中身。" dark>
          スケジューラ、メモリ、割り込み。全部、Linux の中で動いていた。使う側から、つくる側へ。
        </Box>

        {/* 05 SOURCE */}
        <h2 className={`${s.srcTitle} ${s.glitch}`} data-src-title data-text="LINUX FROM SCRATCH">LINUX FROM SCRATCH</h2>
        <Box data="src" k="05 / SOURCE" title="ソースから、一つずつ。" dark>
          ツールチェーンも、カーネルも、自分で積み上げて起動まで。<span className={s.counter}>PKG <b data-counter>000</b> / 094</span>
          <Chips ids={['lfs']} />
        </Box>

        {/* 06 LANGUAGE */}
        <Box data="lang-box" k="06 / LANGUAGE" title="言葉そのものも、つくる。" right dark>
          <Chips ids={['nagiscript', 'terminal-pixel-animation']} />
        </Box>

        {/* 07 DISTRIBUTION */}
        <p className={s.crtLabel} data-crt-label>BOOTING …</p>
        <section className={s.ame} data-ame aria-label="Ame Linux">
          <div className={s.ameDots} data-ame-dots aria-hidden="true">
            {dots.map((d, i) => <i key={i} style={{ left: `${d.x}%`, top: `${d.y}%`, width: `${d.s}vmin`, height: `${d.s}vmin`, background: d.c }} />)}
          </div>
          <h2 className={s.ameTitle} data-ame-title><small>07 / DISTRIBUTION — 全部を組んだ OS に、名前をつけた。</small>Ame.</h2>
          <Box data="ame-box" k="AME LINUX" title="Zig の PID1 で起動する。" right><Chips ids={['ame-build']} /></Box>
        </section>

        {/* 08 COMPOSITOR */}
        <h2 className={`${s.wlTitle} ${s.glitch}`} data-wl-title data-text="WONDERLAND">WONDERLAND</h2>
        <Box data="wl" k="08 / COMPOSITOR" title="窓を、並べ直す。">
          自作の Wayland コンポジタと、壁紙デーモン。
          <Chips ids={['wonderland', 'wonderland-bg']} />
        </Box>

        {/* 09 NEXT */}
        <p className={`${s.slam} ${s.slamPaper}`} data-slam-4 aria-label="次へ"><span>次</span><span>へ</span></p>
        <Box data="next" k="09 / NEXT" title="集う場所を、つくる。" right dark>
          次の層は、ブラウザ。記憶し、所有し、改造できる。
          <Chips ids={['kasumi']} />
        </Box>

        {/* CREDITS */}
        <section className={s.credits} data-credits aria-label="クレジット">
          <div className={s.roll} data-roll>
            <p className={s.rollHead}>TATSUYA — BUILD FROM SCRATCH</p>
            {projects.map((p) => <p key={p.id}><span>{p.tags.slice(0, 2).join(' / ')}</span>{p.title}</p>)}
            <p><span>models</span>Blender（cloth simulation）</p>
            <p><span>engine</span>three.js / GSAP / Lenis</p>
            <p className={s.rollHead}>THANK YOU FOR WATCHING ↓</p>
          </div>
        </section>

        <div className={s.flash} data-flash aria-hidden="true" />
      </div>

      {/* 黒帯と計器表示 */}
      <header className={`${s.bar} ${s.top}`}>
        <span className={s.mark}>TATSUYA.SYS</span>
        <span data-chapter>00 BOOT</span>
        <a href={GITHUB_PROFILE} target="_blank" rel="noopener noreferrer">GITHUB ↗</a>
      </header>
      <div className={`${s.bar} ${s.bottom}`} aria-hidden="true">
        <span data-tc>00:00:00</span>
        <span className={s.progress}><i data-progress /></span>
        <span>REC ●</span>
      </div>

      <div ref={track} style={{ height: `${SCENES * VH_PER_UNIT}vh` }} aria-hidden="true" />

      {/* 作品一覧は固定画面の外。普通のページとして最後まで読める */}
      <section className={s.works} aria-label="作品一覧">
        <h2 className={s.worksHead}><span>BUILD FROM SCRATCH.</span><span>UNDERSTAND DEEPER.</span></h2>
        <div className={s.worksGrid}>
          {projects.map((p) => <ProjectCard key={p.id} project={p} />)}
          <a className={s.github} href={GITHUB_PROFILE} target="_blank" rel="noopener noreferrer">GITHUB で全部を見る →</a>
        </div>
      </section>
    </div>
  );
}

function Shape({ k, n, label }: { k: 'ring' | 'minus' | 'plus' | 'diamond'; n: string; label: string }) {
  return (
    <div className={s.shape} data-shape={k}>
      <svg viewBox="0 0 200 200">
        {k === 'ring' && <><circle cx="100" cy="100" r="62" fill="none" stroke={COLORS.red} strokeWidth="14" />{[0, 90, 180, 270].map((a) => <circle key={a} cx={100 + Math.cos((a * Math.PI) / 180) * 62} cy={100 + Math.sin((a * Math.PI) / 180) * 62} r="13" fill={COLORS.yellow} stroke={COLORS.paper} strokeWidth="4" />)}</>}
        {k === 'minus' && <><circle cx="100" cy="100" r="86" fill={COLORS.paper} /><rect x="64" y="94" width="72" height="12" fill={COLORS.red} /><circle cx="100" cy="34" r="9" fill={COLORS.ame} /></>}
        {k === 'plus' && <><rect x="92" y="30" width="16" height="140" rx="8" fill={COLORS.paper} /><rect x="30" y="92" width="140" height="16" rx="8" fill={COLORS.paper} />{[[55, 55], [145, 55], [55, 145], [145, 145]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="9" fill={COLORS.red} />)}</>}
        {k === 'diamond' && <><rect x="55" y="55" width="90" height="90" transform="rotate(45 100 100)" fill={COLORS.yellow} /><rect x="78" y="78" width="44" height="44" transform="rotate(45 100 100)" fill={COLORS.ame} /></>}
      </svg>
      <p><b>{n}</b>{label}</p>
    </div>
  );
}

/** 注釈ボックス。中身が多くても画面からはみ出さない（中でスクロール） */
function Box({ data, k, title, children, right, dark }: { data: string; k: string; title: string; children: React.ReactNode; right?: boolean; dark?: boolean }) {
  return (
    <aside className={`${s.box} ${right ? s.right : ''} ${dark ? s.dark : ''}`} {...{ [`data-${data}`]: '' }}>
      <span className={s.boxNo}>{k}</span>
      <h2 className={s.boxTitle}>{title}</h2>
      <div className={s.boxBody}>{children}</div>
    </aside>
  );
}

const STATUS: Record<Project['status'], string> = { released: '完成', wip: '制作中', planned: '構想' };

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
              ? <a href={p.repo} target="_blank" rel="noopener noreferrer" aria-label={`${p.title} の GitHub リポジトリ（新しいタブ）`}>GITHUB ↗</a>
              : <span className={s.chipOff}>COMING SOON</span>}
          </li>
        );
      })}
    </ul>
  );
}

ScrollTrigger.config({ ignoreMobileResize: true });
