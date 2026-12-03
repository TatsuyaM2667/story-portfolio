import { lazy, Suspense, useLayoutEffect, useMemo, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { S, COLORS } from './world/state';
import { Art, hasArt } from './components/Art';
import { SchoolArt } from './components/SchoolArt';
import { HeroFace } from './components/HeroFace';
import { heroFrameUrls } from './components/heroArt';
import { ProjectCard } from './components/ProjectCard';
import { projects, GITHUB_PROFILE } from './data/projects';
import { reducedMotion } from './hooks/useReducedMotion';
import s from './Experience.module.css';

const World = lazy(() => import('./world/World'));

const SCENES = 15; // 1 場面 = タイムラインの 1 単位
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
  '[  OK  ] Reached target: rain',
  'ame login: _',
];

const rgb = (hex: string) => {
  const c = parseInt(hex.slice(1), 16);
  return { r: ((c >> 16) & 255) / 255, g: ((c >> 8) & 255) / 255, b: (c & 255) / 255 };
};

export function Experience() {
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const hero = useMemo(() => ({
    stand: heroFrameUrls('hoodie', COLORS.yellow, 1)[0],
    walk: heroFrameUrls('hoodie', COLORS.yellow, 6)[2],
    shadow: heroFrameUrls('shadow', undefined, 6),
    blue: heroFrameUrls('hoodie', COLORS.ame, 1)[0],
  }), []);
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
      const fog = (t: number, near: number, far: number, d = 0) => (d ? tl.to(S.fog, { near, far, duration: d }, t) : tl.set(S.fog, { near, far }, t));
      const show = (sel: string, t: number, d = 0.25, from: gsap.TweenVars = {}) =>
        tl.fromTo(q(sel), { autoAlpha: 0, ...from }, { autoAlpha: 1, x: 0, y: 0, xPercent: 0, yPercent: 0, scale: 1, rotate: 0, duration: d, ease: 'power3.out' }, t);
      const hide = (sel: string, t: number, d = 0.2, to: gsap.TweenVars = {}) => tl.to(q(sel), { autoAlpha: 0, duration: d, ease: 'power2.in', ...to }, t);

      // 初期状態（タイトル）
      Object.assign(S.cam, { x: 0, y: 2.4, z: 11, tx: 0, ty: 2.2, tz: 0, fov: 40, roll: 0 });
      Object.assign(S.bg, rgb(COLORS.paper));
      Object.assign(S.fog, { near: 14, far: 30 });
      Object.assign(S, { rain: 0, collapse: 0, door: 0, pour: 0, spin: 0 });

      /* 0 タイトル → 雲が湧いて白へ */
      tl.to(q('[data-title]'), { scale: 1.12, yPercent: -18, duration: 0.9, ease: 'none' }, 0);
      tl.fromTo(q('[data-clouds]'), { yPercent: 62 }, { yPercent: -48, duration: 1, ease: 'power1.in' }, 0.05);
      hide('[data-scroll-hint]', 0.02, 0.1);
      tl.set(q('[data-cover]'), { autoAlpha: 0 }, 1);

      /* 1 雨の法政二高（紙のコラージュ） */
      show('[data-s1]', 0.92, 0.08);
      show('[data-school]', 0.98, 0.3, { xPercent: 18, rotate: 4 });
      show('[data-lookup]', 1.1, 0.3, { yPercent: 40 });
      show('[data-s1-box]', 1.25, 0.2, { y: 30 });
      show('[data-s1-sfx]', 1.18, 0.15, { scale: 1.6 });
      tl.to(q('[data-school]'), { scale: 1.06, duration: 0.8, ease: 'none' }, 1.1);

      /* 2 CanSat — 紙がめくれて 3D が現れる */
      tl.to(q('[data-s1]'), { yPercent: -105, rotate: -3, duration: 0.35, ease: 'power3.in' }, 1.85);
      show('[data-profile]', 2.05, 0.3, { xPercent: -30 });
      show('[data-s2-box]', 2.25, 0.2, { y: 30 });
      cam(1.9, 1.1, { x: 3.2, y: 2.8, z: 6.8, tx: 0, ty: 2.3, tz: 0 });
      tl.to(S, { spin: Math.PI * 1.2, duration: 1.1, ease: 'none' }, 1.9);
      hide('[data-profile]', 2.82, 0.15, { xPercent: -40 });
      hide('[data-s2-box]', 2.82, 0.15);

      /* 3 発射台の階段と赤い太陽 */
      cut(2.98, { x: 9, y: 1.6, z: -44, tx: 0, ty: 3.5, tz: -72, fov: 42 });
      fog(2.98, 40, 120);
      cam(2.98, 1, { x: 3.5, y: 3.4, z: -55, tx: 0, ty: 5, tz: -80 }, 'none');
      show('[data-walk]', 3.1, 0.2, { xPercent: -60 });
      tl.to(q('[data-walk]'), { x: '22vw', y: '-16vh', duration: 0.75, ease: 'none' }, 3.2);
      show('[data-s3-box]', 3.2, 0.2, { y: 30 });
      hide('[data-walk]', 3.85, 0.15);
      hide('[data-s3-box]', 3.85, 0.15);

      /* 4 本番の日の雨。太陽の前で膝をつく */
      cam(3.98, 0.8, { x: 0, y: 4.2, z: -57, tx: 0, ty: 9.5, tz: -102, fov: 30 });
      tl.to(S, { rain: 1, duration: 0.2 }, 4.05);
      bg(4.0, 0.5, '#c8c6c0');
      show('[data-kneel]', 4.15, 0.3, { yPercent: 30 });
      show('[data-s4-word]', 4.25, 0.15, { scale: 1.8 });
      show('[data-s4-box]', 4.45, 0.2, { y: 30 });
      show('[data-seal]', 4.6, 0.15, { scale: 2.4, rotate: -30 });
      hide('[data-s4]', 4.88, 0.12);

      /* 5 赤い地に ESP32。電波が広がる */
      tl.to(S, { rain: 0, duration: 0.05 }, 4.95);
      bg(4.92, 0.1, COLORS.red);
      cut(5.0, { x: 0, y: 2.6, z: -112, tx: 0, ty: 1.1, tz: -120, fov: 38 });
      fog(5.0, 7, 16);
      cam(5.0, 1, { x: -1.5, y: 2, z: -114.5 }, 'none');
      tl.to(S, { spin: Math.PI * 2.4, duration: 1, ease: 'none' }, 5);
      show('[data-waves]', 5.15, 0.25, { scale: 0.3 });
      show('[data-hand]', 5.1, 0.3, { xPercent: 40 });
      show('[data-s5-box]', 5.3, 0.2, { y: 30 });
      hide('[data-s5]', 5.86, 0.12);

      /* 6 アーチの回廊。赤い円の中の影 */
      bg(5.9, 0.1, COLORS.paper);
      cut(5.98, { x: 0, y: 2.4, z: -168, tx: 0, ty: 2.8, tz: -220, fov: 44 });
      fog(5.98, 12, 46);
      cam(5.98, 1, { z: -194, y: 2.2 }, 'none');
      show('[data-sunring]', 6.15, 0.3, { scale: 0.2 });
      show('[data-silhouette]', 6.3, 0.25, { yPercent: 20 });
      show('[data-s6-box]', 6.4, 0.2, { y: 30 });
      hide('[data-s6]', 6.88, 0.12);

      /* 7 墨が垂れて、赤い柱の広間へ（LFS） */
      tl.fromTo(q('[data-drip]'), { yPercent: -110 }, { yPercent: 0, duration: 0.35, ease: 'power2.in' }, 6.85);
      bg(7.15, 0.01, COLORS.ink);
      cut(7.2, { x: 0, y: 1.2, z: -244, tx: 0, ty: 3.2, tz: -290, fov: 46, roll: 0.03 });
      fog(7.2, 6, 30);
      cam(7.2, 1.8, { x: 1.2, y: 1.7, z: -266, roll: -0.02 }, 'none');
      tl.to(q('[data-drip]'), { yPercent: 110, duration: 0.35, ease: 'power2.in' }, 7.22);
      show('[data-s7-box]', 7.45, 0.2, { y: 30 });
      hide('[data-s7-box]', 7.92, 0.1);

      /* 8 目の帯 */
      tl.fromTo(q('[data-eyes]'), { autoAlpha: 0, scaleY: 0 }, { autoAlpha: 1, scaleY: 1, duration: 0.22, ease: 'power3.out' }, 8.05);
      tl.fromTo(q('[data-eyes-img]'), { xPercent: -6 }, { xPercent: 6, duration: 0.8, ease: 'none' }, 8.05);
      show('[data-s8-word]', 8.25, 0.2, { y: 40 });
      tl.to(q('[data-eyes]'), { autoAlpha: 0, scaleY: 0, duration: 0.15, ease: 'power2.in' }, 8.8);
      hide('[data-s8-word]', 8.8, 0.12);

      /* 9 祭壇と三本の碑（言語） */
      bg(8.95, 0.05, COLORS.red);
      cut(9.0, { x: 0, y: 3.4, z: -306, tx: 0, ty: 2.2, tz: -326, fov: 40, roll: 0 });
      fog(9.0, 12, 30);
      cam(9.0, 1, { y: 2.6, z: -313 }, 'none');
      show('[data-langs] span', 9.15, 0.2, { y: 60 });
      tl.to(q('[data-langs] span'), { stagger: 0.08, color: COLORS.paper, duration: 0.1 }, 9.35);
      show('[data-s9-cards]', 9.4, 0.2, { y: 40 });
      hide('[data-s9]', 9.88, 0.1);

      /* 10 缶から雨水を注ぐ → 起動ログ */
      cut(10.0, { x: 0.8, y: 3.6, z: -374, tx: -0.2, ty: 1.1, tz: -380, fov: 38 });
      fog(10.0, 8, 20);
      cam(10.0, 1, { x: -0.2, y: 3.2, z: -374.8 }, 'none');
      tl.to(S, { pour: 1, duration: 0.8, ease: 'none' }, 10.05);
      show('[data-pour-hand]', 10.05, 0.2, { xPercent: 30 });
      show('[data-boot]', 10.35, 0.1);
      tl.fromTo(q('[data-boot] li'), { autoAlpha: 0 }, { autoAlpha: 1, stagger: 0.07, duration: 0.02 }, 10.4);
      hide('[data-s10]', 10.92, 0.1);

      /* 11 水色の合羽、墨しぶき（Ame Linux） */
      show('[data-s11]', 10.95, 0.1);
      tl.fromTo(q('[data-splash]'), { scale: 0.2, rotate: -20 }, { scale: 1, rotate: 0, duration: 0.25, ease: 'expo.out' }, 11.0);
      show('[data-blue]', 11.05, 0.25, { xPercent: 30 });
      show('[data-ame-title]', 11.15, 0.2, { y: 60 });
      show('[data-s11-card]', 11.3, 0.2, { y: 40 });
      tl.to(q('[data-s11]'), { yPercent: -100, duration: 0.25, ease: 'power3.in' }, 11.85);

      /* 12 柱が崩れる（WonderLand） */
      bg(11.9, 0.05, COLORS.red);
      cut(11.95, { x: 0, y: 3, z: -426, tx: 0, ty: 3.4, tz: -452, fov: 44 });
      fog(11.95, 16, 40);
      cam(11.95, 1, { y: 2.2, z: -431 }, 'none');
      tl.to(S, { collapse: 1, duration: 0.7, ease: 'none' }, 12.1);
      show('[data-wl-title]', 12.05, 0.2, { scale: 1.3 });
      show('[data-s12-cards]', 12.35, 0.2, { y: 40 });
      hide('[data-s12]', 12.88, 0.1);

      /* 13 神殿の扉が開き、人が集まる（Kasumi） */
      bg(12.95, 0.05, COLORS.paper);
      cut(13.0, { x: 0, y: 4.2, z: -494, tx: 0, ty: 3.8, tz: -520, fov: 46 });
      fog(13.0, 20, 50);
      cam(13.0, 1, { y: 3, z: -506 }, 'none');
      tl.to(S, { door: 1, duration: 0.5 }, 13.15);
      tl.fromTo(q('[data-people] img'), { autoAlpha: 0, y: 80 }, { autoAlpha: 1, y: 0, stagger: 0.06, duration: 0.2 }, 13.3);
      show('[data-s13-box]', 13.4, 0.2, { y: 30 });
      hide('[data-s13]', 13.92, 0.08);

      /* 14 破れた赤い紙に大見出し、作品一覧 */
      tl.fromTo(q('[data-end]'), { yPercent: 100 }, { yPercent: 0, duration: 0.4, ease: 'power3.out' }, 13.9);
      show('[data-end-head] span', 14.15, 0.2, { yPercent: 100 });
      show('[data-end-list]', 14.35, 0.2, { y: 40 });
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
            TATSUYA<small className={s.titleAfter}>BUILT FROM RAIN</small>
            <span className={s.titleSub}>雨から始まった、作りながら理解する物語</span>
          </h1>
          <p className={s.scrollHint} data-scroll-hint>SCROLL ↓</p>
          <svg className={s.clouds} data-clouds viewBox="0 0 1000 1400" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
            <path d={clouds} fill={COLORS.ink} stroke={COLORS.ink} strokeWidth="7" />
            <path d={clouds} fill={COLORS.paper} />
          </svg>
        </section>

        {/* 1 雨の法政二高 */}
        <section className={s.sheet} data-s1 aria-label="雨の法政二高">
          <div className={s.school} data-school>
            <Art name="school_hosei" alt="雨の法政二高" fallback={<SchoolArt />} />
          </div>
          <div className={s.lookup} data-lookup>
            <Art name="hero_lookup" alt="雨の中で空を見上げる黄色い合羽の少年" fallback={<img src={hero.stand} alt="" />} />
          </div>
          <p className={s.sfx} data-s1-sfx>ザァァァ…</p>
          <Box data="s1-box" k="01" title="川崎。法政二高。">
            放課後の部室で、空き缶サイズの人工衛星をつくっていた。<br />Arduino、ESP32、LoRa。全部ここで覚えた。
          </Box>
        </section>

        {/* 2 CanSat */}
        <div className={s.profile} data-profile>
          <Art name="hero_profile" alt="フードをかぶった少年の横顔" fallback={<HeroFace expr="intense" />} />
        </div>
        <Box data="s2-box" k="02" title="宇宙甲子園 CanSat 部門" right>
          缶の中に、マイコンと電池とセンサー。<br />空から落として、自分で降りてくる衛星。
        </Box>

        {/* 3 階段 */}
        <div className={s.walk} data-walk>
          <Art name="hero_walk" alt="発射台の階段を上る少年" fallback={<img src={hero.walk} alt="" />} />
        </div>
        <Box data="s3-box" k="03" title="本番の日。" right>発射台へ続く階段を、一段ずつ上る。</Box>

        {/* 4 雨と太陽 */}
        <div data-s4>
          <div className={s.kneel} data-kneel>
            <Art name="hero_kneel" alt="赤い太陽の前で膝をつく少年" fallback={<img src={hero.stand} alt="" />} />
          </div>
          <p className={s.bigWord} data-s4-word>雨。</p>
          <Box data="s4-box" k="04" title="負けたのは、雨にだ。">通信が雨に消えた。それでも、結果は全国準優勝。</Box>
          <p className={s.seal} data-seal>全国<br />準優勝</p>
        </div>

        {/* 5 ESP32 */}
        <div data-s5>
          <div className={s.waves} data-waves aria-hidden="true"><i /><i /><i /><i /></div>
          <div className={s.hand} data-hand><Art name="hand_reach" alt="ESP32 をつまもうとする手" /></div>
          <Box data="s5-box" k="05" title="電波は、雨より遠くへ。">
            雨に負けない通信を探して、ESP32 と LoRa を手放さなかった。
            <Cards ids={['esp32-ai-server', 'lora-rc-car', 'ttgo-rf-toolkit']} />
          </Box>
        </div>

        {/* 6 アーチ */}
        <div data-s6>
          <div className={s.sunring} data-sunring aria-hidden="true" />
          <div className={s.silhouette} data-silhouette>
            <Art name="hero_silhouette" alt="風に合羽をはためかせる少年の影" fallback={<img src={hero.shadow[0]} alt="" />} />
          </div>
          <Box data="s6-box" k="06" title="Linux を、知った。" right>
            電波の向こうで動いていたのは、全部 Linux だった。<br />中身を知りたくなった。
          </Box>
        </div>

        {/* 7 墨 → 柱の広間 */}
        <svg className={s.drip} data-drip viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">
          <path d={drips} fill={COLORS.ink} />
        </svg>
        <Box data="s7-box" k="07" title="OS の内側へ、降りていく。" dark>
          Linux From Scratch。カーネルもツールチェーンも、ソースから一つずつ。
          <Cards ids={['lfs']} />
        </Box>

        {/* 8 目の帯 */}
        <div className={s.eyes} data-eyes aria-hidden="true">
          <div className={s.eyesImg} data-eyes-img>
            <Art name="eyes_strip" alt="" fallback={<HeroFace expr="intense" className={s.eyesFace} />} />
          </div>
        </div>
        <p className={s.eyesWord} data-s8-word>全部を、<br />自分の手で組む。</p>

        {/* 9 祭壇と言語 */}
        <div data-s9>
          <p className={s.langs} data-langs aria-label="使っている言語"><span>Zig</span><span>Odin</span><span>Rust</span></p>
          <div className={s.cardsRow} data-s9-cards>
            <p className={s.lead}>言葉そのものも、つくる。</p>
            <Cards ids={['nagiscript', 'terminal-pixel-animation']} />
          </div>
        </div>

        {/* 10 注ぐ */}
        <div data-s10>
          <div className={s.pourHand} data-pour-hand><Art name="hand_pour" alt="缶を傾けて雨水を注ぐ手" /></div>
          <ol className={s.boot} data-boot aria-label="Ame Linux の起動ログ">
            {BOOT.map((l) => <li key={l}>{l}</li>)}
          </ol>
        </div>

        {/* 11 Ame */}
        <section className={s.ame} data-s11 aria-label="Ame Linux">
          <svg className={s.splash} data-splash viewBox="0 0 1000 1000" aria-hidden="true"><path d={splash} fill={COLORS.ink} /></svg>
          <div className={s.blue} data-blue>
            <Art name="hero_blue_splash" alt="水色の合羽で振り返る少年" fallback={<img src={hero.blue} alt="" />} />
          </div>
          <h2 className={s.ameTitle} data-ame-title><small>あの日の雨に、名前をつけた。</small>Ame.</h2>
          <div className={s.ameCard} data-s11-card><Cards ids={['ame-build']} /></div>
        </section>

        {/* 12 崩れる柱 */}
        <div data-s12>
          <h2 className={s.wlTitle} data-wl-title>WONDER<br />LAND</h2>
          <div className={s.cardsRow} data-s12-cards>
            <p className={s.lead}>壊して、窓を並べ直す。自作の Wayland コンポジタ。</p>
            <Cards ids={['wonderland', 'wonderland-bg']} />
          </div>
        </div>

        {/* 13 神殿 */}
        <div data-s13>
          <div className={s.people} data-people aria-hidden="true">
            {hasArt('people')
              ? <img src="/assets/art/people.png" alt="" />
              : [0, 2, 4, 1, 3].map((f, i) => <img key={i} src={hero.shadow[f]} alt="" style={{ height: `${70 + (i % 3) * 12}%` }} />)}
          </div>
          <Box data="s13-box" k="13" title="集う場所を、つくる。" right>
            次の扉は、ブラウザ。記憶し、所有し、改造できる。
            <Cards ids={['kasumi']} />
          </Box>
        </div>

        {/* 14 エンド */}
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
