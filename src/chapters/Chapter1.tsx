import { useEffect, useRef } from 'react';
import { useScrollScene } from '../hooks/useScrollScene';
import { useInView } from '../hooks/useInView';
import { reducedMotion } from '../hooks/useReducedMotion';
import { Panel } from '../components/Panel';
import { SpeechBox } from '../components/SpeechBox';
import { Slot } from '../components/Slot';
import c from './chapter.module.css';
import s from './Chapter1.module.css';

/** 縦線パーティクルの雨。数本だけ水色（後の「Ame」への伏線） */
function RainCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);
  const inView = useInView(ref);
  useEffect(() => {
    const cv = ref.current;
    if (!cv || !inView) return;
    const ctx = cv.getContext('2d')!;
    const dpr = Math.min(devicePixelRatio, 1.5);
    const resize = () => { cv.width = cv.clientWidth * dpr; cv.height = cv.clientHeight * dpr; };
    resize();
    addEventListener('resize', resize);
    const drops = Array.from({ length: 170 }, (_, i) => ({
      x: Math.random(), y: Math.random(), len: 0.04 + Math.random() * 0.07, v: 0.6 + Math.random() * 0.8, ame: i < 2,
    }));
    let raf = 0, last = performance.now();
    const draw = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      ctx.clearRect(0, 0, cv.width, cv.height);
      for (const d of drops) {
        if (!reducedMotion) { d.y += d.v * dt; if (d.y > 1.1) { d.y = -0.1; d.x = Math.random(); } }
        ctx.strokeStyle = d.ame ? '#3aa7e8' : 'rgba(11,11,13,.55)';
        ctx.lineWidth = (d.ame ? 3 : 1.4) * dpr;
        ctx.beginPath();
        ctx.moveTo(d.x * cv.width, d.y * cv.height);
        ctx.lineTo(d.x * cv.width - 6 * dpr, (d.y + d.len) * cv.height);
        ctx.stroke();
      }
      if (!reducedMotion) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', resize); };
  }, [inView]);
  return <canvas ref={ref} className={c.layer} style={{ width: '100%', height: '100%' }} aria-hidden="true" />;
}

function CanSat() {
  return (
    <svg viewBox="0 0 200 260" className={s.cansatSvg} role="img" aria-label="パラシュートで雨の中を落ちていくCanSat">
      <g className="rough" stroke="#0b0b0d" strokeLinecap="round" strokeLinejoin="round">
        <path d="M24 86 Q100 -14 176 86 Q138 70 100 86 Q62 70 24 86 Z" fill="#f3efe6" strokeWidth="5" />
        <path d="M62 30 Q78 56 74 80 M138 30 Q122 56 126 80 M100 14 L100 84" fill="none" strokeWidth="3" />
        <path d="M26 88 L86 168 M174 88 L114 168 M100 86 L100 166" fill="none" strokeWidth="2.5" />
        <rect x="80" y="166" width="40" height="70" rx="7" fill="#0b0b0d" strokeWidth="4" />
        <rect x="86" y="180" width="28" height="7" fill="#d4121e" stroke="none" />
        <path d="M120 176 L142 160" strokeWidth="3" />
        <circle cx="144" cy="158" r="4" fill="#0b0b0d" />
      </g>
    </svg>
  );
}

export function Chapter1() {
  const root = useRef<HTMLElement>(null);
  useScrollScene(root, (tl, q) => {
    tl.from(q(`.${s.intro}`), { xPercent: -120, rotate: -8, duration: 0.15, ease: 'power3.out' }, 0)
      .fromTo(q(`.${s.cansat}`), { yPercent: -160, rotate: -14 }, { yPercent: 40, rotate: 10, duration: 1, ease: 'sine.inOut' }, 0)
      .from(q(`.${s.facts}`), { autoAlpha: 0, y: 60, duration: 0.12 }, 0.25)
      .from(q(`.${s.award}`), { autoAlpha: 0, scale: 0.2, rotate: 30, duration: 0.12, ease: 'back.out(2.2)' }, 0.42)
      .from(q(`.${s.mono}`), { autoAlpha: 0, scale: 0.5, duration: 0.12, ease: 'back.out(2)' }, 0.62)
      .from(q(`.${s.foreshadow}`), { autoAlpha: 0, duration: 0.1 }, 0.8);
  }, 3);

  return (
    <section id="ch1" ref={root} className={c.section} aria-labelledby="ch1-title">
      <div data-stage className={`${c.stage} ${s.stage}`}>
        <RainCanvas />
        <Panel className={`${c.intro} ${s.intro}`} tilt={-1.5} data-flow>
          <span className="chapterLabel">CHAPTER 1</span>
          <h2 id="ch1-title" className={c.introTitle}>雨の中のCanSat</h2>
          <p>高校時代。空き缶サイズの人工衛星、CanSat。</p>
        </Panel>
        <div className={s.cansat} data-flow><Slot id="ch1/cansat" fallback={<CanSat />} className={s.cansatSvg} /></div>
        <SpeechBox variant="caption" className={s.facts} data-flow>
          宇宙甲子園（Space Koshien）CanSat部門。<br />
          <b>Arduino / ESP32 / LoRa / WiFi / Bluetooth</b> を、ここで初めて手で覚えた。
        </SpeechBox>
        <div className={`${c.burst} ${s.award}`} data-flow>全国<br />準優勝</div>
        <SpeechBox className={`${c.monologue} ${s.mono}`} data-flow>
          敵は、雨だった。<br />何度も計画が崩れた。
        </SpeechBox>
        <p className={s.foreshadow} data-flow>——この雨のことを、僕はずっと覚えていた。</p>
      </div>
    </section>
  );
}
