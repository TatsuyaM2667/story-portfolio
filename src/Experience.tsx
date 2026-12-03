import { lazy, Suspense, useLayoutEffect, useMemo, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { S, COLORS } from './world/state';
import { ProjectCard } from './components/ProjectCard';
import { projects, GITHUB_PROFILE } from './data/projects';
import { reducedMotion } from './hooks/useReducedMotion';
import s from './Experience.module.css';

const World = lazy(() => import('./world/World'));

const SCENES = 12; // 1 場面 = タイムラインの 1 単位
const VH_PER_SCENE = 130;

const P = Object.fromEntries(projects.map((p) => [p.id, p]));

/* ---------- 墨・雲・破れ紙の形（決定的に生成） ---------- */

function rng(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
}

/** 下から湧く雲。丸の列を 4 段重ね、下は白で埋める */
function cloudPath() {
  const r = rng(11);
  let d = '';
  for (let row = 0; row < 4; row++) {
    const y = 120 + row * 70;
    for (let x = -60; x < 1080; x += 40 + r() * 70) {
      const rad = 40 + r() * 70 - row * 6;
      d += `M${x - rad} ${y} a${rad} ${rad} 0 1 1 ${rad * 2} 0 a${rad} ${rad} 0 1 1 ${-rad * 2} 0 `;
    }
  }
  return d + 'M-100 260 H1100 V1400 H-100 Z';
}

/** 上から垂れる墨。ベタの下端に長短のしずく */
function dripPath() {
  const r = rng(5);
  let d = 'M0 0 H1000 V560 ';
  for (let x = 1000; x > 0;) {
    const w = 18 + r() * 60, len = r() < 0.35 ? 120 + r() * 380 : 10 + r() * 50;
    d += `L${x} 560 C${x} ${560 + len * 0.6} ${x - w * 0.1} ${560 + len} ${x - w / 2} ${560 + len} C${x - w * 0.9} ${560 + len} ${x - w} ${560 + len * 0.6} ${x - w} 560 `;
    x -= w + r() * 40;
  }
  return d + 'L0 560 Z';
}

/** 墨しぶき。中心から放射状のとげと飛沫 */
function splashPath() {
  const r = rng(23);
  let d = '';
  const n = 46;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rad = 240 + (i % 3 === 0 ? 150 + r() * 260 : r() * 80);
    d += `${i ? 'L' : 'M'}${(500 + Math.cos(a) * rad).toFixed(0)} ${(500 + Math.sin(a) * rad).toFixed(0)} `;
  }
  d += 'Z ';
  for (let i = 0; i < 40; i++) {
    const a = r() * Math.PI * 2, dist = 330 + r() * 170, rad = 4 + r() * 16;
    const x = 500 + Math.cos(a) * dist, y = 500 + Math.sin(a) * dist;
    d += `M${x - rad} ${y} a${rad} ${rad} 0 1 1 ${rad * 2} 0 a${rad} ${rad} 0 1 1 ${-rad * 2} 0 `;
  }
  return d;
}

/** 破れ紙の上端（clip-path 用） */
function tornClip() {
  const r = rng(9);
  const pts = ['0% 100%'];
  for (let x = 0; x <= 100; x += 2 + r() * 3) pts.push(`${x.toFixed(1)}% ${(3 + r() * 5).toFixed(1)}%`);
  pts.push('100% 4%', '100% 100%');
  return `polygon(${pts.join(',')})`;
}

const BOOT = [
  '[    0.000000] Linux version 6.x-ame (clang) #1 SMP PREEMPT_DYNAMIC',
  '[    0.412071] sched: BORE scheduler enabled',
  '[    1.096233] Run /sbin/init as init process',
  '[  OK  ] ame-init (PID 1, written in Zig)',
  '[  OK  ] Mounted Alpine rootfs',
  '[  OK  ] Started ame-setup (TUI installer)',
  'ame login: _',
];

const rgb = (hex: string) => {
  const c = parseInt(hex.slice(1), 16);
  return { r: ((c >> 16) & 255) / 255, g: ((c >> 8) & 255) / 255, b: (c & 255) / 255 };
};

export function Experience() {
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const clouds = useMemo(cloudPath, []);
  const drips = useMemo(dripPath, []);
  const splash = useMemo(splashPath, []);
  const torn = useMemo(tornClip, []);

  useLayoutEffect(() => {
    const q = gsap.utils.selector(root);
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { ease: 'power2.inOut' },
        scrollTrigger: { trigger: track.current, start: 'top top', end: 'bottom bottom', scrub: reducedMotion ? true : 1.1 },
      });
      const cam = (t: number, d: number, v: Partial<typeof S.cam>, ease = 'power2.inOut') => tl.to(S.cam, { ...v, duration: d, ease }, t);
      const cut = (t: number, v: Partial<typeof S.cam>) => tl.set(S.cam, v, t);
      const bg = (t: number, d: number, hex: string) => tl.to(S.bg, { ...rgb(hex), duration: d }, t);
      const fog = (t: number, near: number, far: number) => tl.set(S.fog, { near, far }, t);
      const val = (t: number, d: number, v: Partial<typeof S>, ease = 'none') => tl.to(S, { ...v, duration: d, ease }, t);
      const show = (sel: string, t: number, d = 0.25, from: gsap.TweenVars = {}) =>
        tl.fromTo(q(sel), { autoAlpha: 0, ...from }, { autoAlpha: 1, x: 0, y: 0, xPercent: 0, yPercent: 0, scale: 1, rotate: 0, duration: d, ease: 'power3.out' }, t);
      const hide = (sel: string, t: number, d = 0.15, to: gsap.TweenVars = {}) => tl.to(q(sel), { autoAlpha: 0, duration: d, ease: 'power2.in', ...to }, t);

      // 初期状態
      Object.assign(S.cam, { x: 3.5, y: 1.8, z: 10.5, tx: -0.4, ty: 2.4, tz: 0, fov: 40, roll: 0 });
      Object.assign(S.bg, rgb(COLORS.paper));
      Object.assign(S.fog, { near: 14, far: 34 });
      Object.assign(S, { spin: 0, reach: 0, walk: 0, boot: 0, collapse: 0, door: 0, gather: 0 });

      /* 0 タイトル → 雲が湧いて白へ */
      tl.to(q('[data-title]'), { scale: 1.12, yPercent: -18, duration: 0.9, ease: 'none' }, 0);
      tl.fromTo(q('[data-clouds]'), { yPercent: 62 }, { yPercent: -48, duration: 1, ease: 'power1.in' }, 0.05);
      hide('[data-scroll-hint]', 0.02, 0.1);
      tl.set(q('[data-cover]'), { autoAlpha: 0 }, 1);

      /* 1 HARDWARE — 浮かぶ CanSat を見上げる */
      cam(0.9, 1.05, { x: 1.2, y: 1.1, z: 8.2, tx: -0.2, ty: 2.6 });
      val(0.9, 1.05, { spin: Math.PI * 1.2 });
      show('[data-s1]', 1.2, 0.2, { y: 30 });
      hide('[data-s1]', 1.85);

      /* 2 赤い地で、手が ESP32 へ伸びる */
      bg(1.95, 0.05, COLORS.red);
      cut(2.0, { x: 0.2, y: 2.7, z: -112.5, tx: 0.5, ty: 1.3, tz: -120, fov: 38 });
      fog(2.0, 7, 16);
      cam(2.0, 1, { x: -0.6, y: 2.2, z: -114 }, 'none');
      val(2.05, 0.65, { reach: 1 }, 'power2.out');
      show('[data-waves]', 2.55, 0.25, { scale: 0.3 });
      show('[data-s2]', 2.3, 0.2, { y: 30 });
      hide('[data-s2]', 2.86, 0.1);
      hide('[data-waves]', 2.86, 0.1);

      /* 3 DEEPER — 階段を上る */
      bg(2.95, 0.05, COLORS.paper);
      cut(3.0, { x: 8.5, y: 1.8, z: -45, tx: 0, ty: 3.2, tz: -70, fov: 42 });
      fog(3.0, 70, 160);
      cam(3.0, 0.95, { x: 4, y: 5.2, z: -56, tx: 0, ty: 5.5, tz: -80 }, 'none');
      val(3.02, 0.9, { walk: 0.999 });
      show('[data-s3]', 3.2, 0.2, { y: 30 });
      hide('[data-s3]', 3.85);

      /* 4 KERNEL — 赤い太陽の前で膝をつく */
      val(3.97, 0.02, { walk: 1 });
      cam(3.95, 0.8, { x: 0.9, y: 5.6, z: -64.5, tx: 0, ty: 9.6, tz: -102, fov: 30 });
      show('[data-s4-word]', 4.3, 0.15, { scale: 1.6 });
      show('[data-s4]', 4.45, 0.2, { y: 30 });
      hide('[data-s4-word]', 4.88, 0.1);
      hide('[data-s4]', 4.88, 0.1);

      /* 5 LINUX — アーチの回廊、赤い円盤の前の影 */
      cut(5.0, { x: 0, y: 2.4, z: -168, tx: 0, ty: 3, tz: -220, fov: 44 });
      fog(5.0, 14, 50);
      cam(5.0, 0.95, { z: -195, y: 2.1 }, 'none');
      show('[data-s5]', 5.35, 0.2, { y: 30 });
      hide('[data-s5]', 5.82);

      /* 6 墨が垂れて、赤い柱の広間へ（LFS） */
      tl.fromTo(q('[data-drip]'), { yPercent: -110 }, { yPercent: 0, duration: 0.35, ease: 'power2.in' }, 5.85);
      bg(6.15, 0.01, COLORS.ink);
      cut(6.2, { x: 0, y: 1.2, z: -244, tx: 0, ty: 3.2, tz: -290, fov: 46, roll: 0.03 });
      fog(6.2, 6, 30);
      cam(6.2, 0.8, { x: 1.2, y: 1.7, z: -263, roll: -0.02 }, 'none');
      tl.to(q('[data-drip]'), { yPercent: 110, duration: 0.35, ease: 'power2.in' }, 6.22);
      show('[data-s6]', 6.45, 0.2, { y: 30 });
      hide('[data-s6]', 6.9, 0.08);

      /* 7 LANGUAGE — 祭壇と三本の碑 */
      bg(6.95, 0.05, COLORS.red);
      cut(7.0, { x: 0, y: 3.4, z: -306, tx: 0, ty: 2.2, tz: -326, fov: 40, roll: 0 });
      fog(7.0, 12, 30);
      cam(7.0, 1, { y: 2.8, z: -312 }, 'none');
      show('[data-langs] span', 7.15, 0.2, { y: 60 });
      tl.to(q('[data-langs] span'), { stagger: 0.08, color: COLORS.paper, duration: 0.1 }, 7.35);
      show('[data-s7]', 7.4, 0.2, { y: 40 });
      hide('[data-s7]', 7.88, 0.1);
      hide('[data-langs]', 7.88, 0.1);

      /* 8 AME — 中央の碑が起動する */
      cam(7.95, 0.5, { x: 0, y: 2.8, z: -317.5, tx: 0, ty: 2.4, tz: -326 });
      val(8.1, 0.08, { boot: 1 }, 'power3.out');
      show('[data-boot]', 8.1, 0.08);
      tl.fromTo(q('[data-boot] li'), { autoAlpha: 0 }, { autoAlpha: 1, stagger: 0.04, duration: 0.02 }, 8.12);
      hide('[data-boot]', 8.45, 0.08);
      show('[data-ame]', 8.48, 0.08);
      tl.fromTo(q('[data-splash]'), { scale: 0.2, rotate: -20 }, { scale: 1, rotate: 0, duration: 0.25, ease: 'expo.out' }, 8.5);
      show('[data-ame-title]', 8.55, 0.2, { y: 60 });
      show('[data-ame-card]', 8.65, 0.2, { y: 40 });
      tl.to(q('[data-ame]'), { yPercent: -100, duration: 0.22, ease: 'power3.in' }, 8.9);

      /* 9 WONDERLAND — 柱が崩れる */
      cut(8.95, { x: 0, y: 3, z: -426, tx: 0, ty: 3.4, tz: -452, fov: 44 });
      fog(8.95, 16, 40);
      cam(8.95, 1, { y: 2.2, z: -431 }, 'none');
      val(9.1, 0.7, { collapse: 1 });
      show('[data-wl-title]', 9.1, 0.2, { scale: 1.3 });
      show('[data-s9]', 9.35, 0.2, { y: 40 });
      hide('[data-wl-title]', 9.88, 0.1);
      hide('[data-s9]', 9.88, 0.1);

      /* 10 GATHER — 神殿の扉が開き、人が集まる */
      bg(9.95, 0.05, COLORS.paper);
      cut(10.0, { x: 2.5, y: 2.2, z: -497, tx: 0, ty: 3.2, tz: -520, fov: 46 });
      fog(10.0, 20, 55);
      cam(10.0, 1, { x: 0, y: 3.4, z: -500 }, 'none');
      val(10.05, 0.8, { gather: 1 });
      val(10.3, 0.5, { door: 1 }, 'power2.inOut');
      show('[data-s10]', 10.4, 0.2, { y: 30 });
      hide('[data-s10]', 10.92, 0.08);

      /* 11 破れた赤い紙に大見出し、作品一覧 */
      tl.fromTo(q('[data-end]'), { yPercent: 100 }, { yPercent: 0, duration: 0.4, ease: 'power3.out' }, 10.9);
      show('[data-end-head] span', 11.15, 0.2, { yPercent: 100 });
      show('[data-end-list]', 11.35, 0.2, { y: 40 });
      tl.set({}, {}, SCENES); // 最後の場面を読む余白
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={root} className={s.root}>
      <div className={s.canvas} aria-hidden="true">
        <Suspense fallback={null}><World /></Suspense>
      </div>

      <div className={s.overlay}>
        {/* 0 タイトル */}
        <section className={s.cover} data-cover aria-label="タイトル">
          <h1 className={s.title} data-title>
            TATSUYA<small className={s.titleAfter}>BUILD FROM SCRATCH</small>
            <span className={s.titleSub}>金属から、窓まで。全部の層を、自分の手で。</span>
          </h1>
          <p className={s.scrollHint} data-scroll-hint>SCROLL ↓</p>
          <svg className={s.clouds} data-clouds viewBox="0 0 1000 1400" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
            <path d={clouds} fill={COLORS.ink} stroke={COLORS.ink} strokeWidth="7" />
            <path d={clouds} fill={COLORS.paper} />
          </svg>
        </section>

        <Box data="s1" k="01 / HARDWARE" title="空き缶サイズの衛星から。" right>
          最初につくったのは、空から落として自分で降りてくる CanSat。<br />宇宙甲子園 CanSat 部門、全国準優勝。
        </Box>

        <div className={s.waves} data-waves aria-hidden="true"><i /><i /><i /><i /></div>
        <Box data="s2" k="02 / RADIO" title="電波に、手を伸ばす。">
          ESP32、LoRa、WiFi、BLE。小さな基板どうしをつないで、考えさせる。
          <Cards ids={['esp32-ai-server', 'lora-rc-car', 'ttgo-rf-toolkit']} />
        </Box>

        <Box data="s3" k="03 / DEEPER" title="もっと、下の層へ。" right>動かしているものの中身を、知りたくなった。</Box>

        <p className={s.bigWord} data-s4-word>KERNEL.</p>
        <Box data="s4" k="04 / KERNEL" title="全部、ここで動いていた。">スケジューラ、メモリ、割り込み。読むほど、組みたくなる。</Box>

        <Box data="s5" k="05 / LINUX" title="Linux を、知った。" right>使う側から、つくる側へ。</Box>

        <svg className={s.drip} data-drip viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">
          <path d={drips} fill={COLORS.ink} />
        </svg>
        <Box data="s6" k="06 / FROM SCRATCH" title="ソースから、一つずつ。" dark>
          Linux From Scratch。ツールチェーンもカーネルも、自分で積み上げて起動まで。
          <Cards ids={['lfs']} />
        </Box>

        <p className={s.langs} data-langs aria-label="使っている言語"><span>Zig</span><span>Odin</span><span>Rust</span></p>
        <div className={s.cardsRow} data-s7>
          <p className={s.lead}>07 / LANGUAGE — 言葉そのものも、つくる。</p>
          <Cards ids={['nagiscript', 'terminal-pixel-animation']} />
        </div>

        <ol className={s.boot} data-boot aria-label="Ame Linux の起動ログ">
          {BOOT.map((l) => <li key={l}>{l}</li>)}
        </ol>
        <section className={s.ame} data-ame aria-label="Ame Linux">
          <svg className={s.splash} data-splash viewBox="0 0 1000 1000" aria-hidden="true"><path d={splash} fill={COLORS.ink} /></svg>
          <h2 className={s.ameTitle} data-ame-title><small>08 / DISTRIBUTION — 全部を組んだ OS に、名前をつけた。</small>Ame.</h2>
          <div className={s.ameCard} data-ame-card><Cards ids={['ame-build']} /></div>
        </section>

        <h2 className={s.wlTitle} data-wl-title>WONDER<br />LAND</h2>
        <div className={s.cardsRow} data-s9>
          <p className={s.lead}>09 / COMPOSITOR — 壊して、窓を並べ直す。</p>
          <Cards ids={['wonderland', 'wonderland-bg']} />
        </div>

        <Box data="s10" k="10 / NEXT" title="集う場所を、つくる。" right>
          次の扉は、ブラウザ。記憶し、所有し、改造できる。
          <Cards ids={['kasumi']} />
        </Box>

        <section className={s.end} data-end style={{ clipPath: torn }} aria-label="作品一覧">
          <h2 className={s.endHead} data-end-head>
            <span>BUILD FROM SCRATCH.</span><span>UNDERSTAND DEEPER.</span>
          </h2>
          <div className={s.endList} data-end-list>
            {projects.map((p) => <ProjectCard key={p.id} project={p} />)}
            <a className={s.github} href={GITHUB_PROFILE} target="_blank" rel="noopener noreferrer">GITHUB で全部を見る →</a>
          </div>
        </section>
      </div>

      <header className={s.bar}>
        <span className={s.mark} aria-hidden="true">T</span>
        <a href={GITHUB_PROFILE} target="_blank" rel="noopener noreferrer">GITHUB</a>
      </header>

      <div ref={track} style={{ height: `${SCENES * VH_PER_SCENE}vh` }} aria-hidden="true" />
    </div>
  );
}

/** 参考の「説明の小箱」にあたる注釈ボックス */
function Box({ data, k, title, children, right, dark }: { data: string; k: string; title: string; children: React.ReactNode; right?: boolean; dark?: boolean }) {
  return (
    <aside className={`${s.box} ${right ? s.right : ''} ${dark ? s.dark : ''}`} {...{ [`data-${data}`]: '' }}>
      <span className={s.boxNo}>{k}</span>
      <h2 className={s.boxTitle}>{title}</h2>
      <div className={s.boxBody}>{children}</div>
    </aside>
  );
}

function Cards({ ids }: { ids: string[] }) {
  return <div className={s.cards}>{ids.map((id) => P[id] && <ProjectCard key={id} project={P[id]} />)}</div>;
}

ScrollTrigger.config({ ignoreMobileResize: true });
