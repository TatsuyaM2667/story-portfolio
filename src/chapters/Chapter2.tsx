import { useRef } from 'react';
import { useScrollScene } from '../hooks/useScrollScene';
import { Panel } from '../components/Panel';
import { SpeechBox } from '../components/SpeechBox';
import { ProjectCard } from '../components/ProjectCard';
import { Slot } from '../components/Slot';
import { Hero, addWalk } from '../components/Hero';
import { byChapter } from '../data/projects';
import c from './chapter.module.css';
import s from './Chapter2.module.css';

const INK = '#0b0b0d', PAPER = '#f3efe6';

// 島: x 位置, デバイスの種類, ラベル
const ISLANDS = [
  { x: 300, kind: 'esp', label: 'ESP32 ×3 — AI SERVER' },
  { x: 800, kind: 'car', label: 'LoRa RC CAR' },
  { x: 1300, kind: 'lora', label: 'RF TOOLKIT' },
] as const;

function Device({ kind }: { kind: (typeof ISLANDS)[number]['kind'] }) {
  if (kind === 'esp')
    return (
      <g data-device>
        {[-70, 0, 70].map((dx) => (
          <g key={dx} transform={`translate(${dx} 0)`}>
            <rect x="-26" y="-60" width="52" height="60" fill={INK} strokeWidth="4" data-lit />
            <path d="M-14 -60 v-22 h8 v10 h8 v-10 h8 v18" fill="none" strokeWidth="3" />
            {[-48, -36, -24, -12].map((y) => <path key={y} d={`M-34 ${y} h8 M26 ${y} h8`} strokeWidth="3" />)}
          </g>
        ))}
      </g>
    );
  if (kind === 'car')
    return (
      <g data-device>
        <path d="M-80 -24 L-60 -58 L40 -58 L70 -24 Z" fill={INK} strokeWidth="4" data-lit />
        <rect x="-90" y="-26" width="180" height="22" fill={INK} strokeWidth="4" />
        <circle cx="-50" cy="0" r="16" fill={PAPER} strokeWidth="5" /><circle cx="50" cy="0" r="16" fill={PAPER} strokeWidth="5" />
        <path d="M20 -58 L36 -108" strokeWidth="4" /><circle cx="37" cy="-110" r="5" fill={INK} />
      </g>
    );
  return (
    <g data-device>
      <rect x="-50" y="-70" width="100" height="70" fill={INK} strokeWidth="4" data-lit />
      <rect x="-30" y="-56" width="44" height="26" fill={PAPER} strokeWidth="3" />
      <path d="M30 -70 v-12 c10 -4 -10 -8 0 -12 c10 -4 -10 -8 0 -12 c10 -4 -10 -8 0 -12" fill="none" strokeWidth="3.5" />
    </g>
  );
}

function Archipelago() {
  return (
    <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" className={c.layer} style={{ width: '100%', height: '100%' }}
      role="img" aria-label="赤い空の下、電子部品の島々が電波でつながる">
      <circle cx="1180" cy="250" r="120" fill={PAPER} stroke={INK} strokeWidth="6" />
      <rect x="0" y="640" width="1600" height="260" fill={INK} />
      {[680, 720, 770, 830].map((y, i) => <path key={y} d={`M${i * 60} ${y} H${1600 - i * 80}`} stroke={PAPER} strokeWidth={2 - i * 0.3} strokeDasharray={`${40 + i * 20} ${18 + i * 14}`} />)}
      {ISLANDS.map((isl, i) => (
        <g key={isl.kind} transform={`translate(${isl.x} 640)`} stroke={INK} strokeLinecap="round" strokeLinejoin="round" data-island={i}>
          {[0, 1, 2].map((r) => <circle key={r} data-ring cx="0" cy="-90" r={140 + r * 120} fill="none" stroke={PAPER} strokeWidth="5" strokeDasharray="14 12" />)}
          <path d="M-190 0 Q-150 -40 -60 -40 Q0 -70 70 -40 Q160 -40 190 0 Z" fill={INK} />
          <Device kind={isl.kind} />
          <text data-label x="0" y="70" textAnchor="middle" fill={PAPER} stroke="none" style={{ font: '700 26px ui-monospace, monospace', letterSpacing: '.12em' }}>{isl.label}</text>
        </g>
      ))}
    </svg>
  );
}

export function Chapter2() {
  const root = useRef<HTMLElement>(null);
  const hero = useRef<HTMLDivElement>(null);
  useScrollScene(root, (tl, q) => {
    addWalk(tl, hero.current, { from: '-12vw', to: '104vw', at: 0.05, duration: 0.85, steps: 11 });
    tl.from(q(`.${s.intro}`), { yPercent: -130, rotate: 6, duration: 0.12, ease: 'power3.out' }, 0);
    q('[data-island]').forEach((isl, i) => {
      const at = [0.2, 0.42, 0.63][i]; // 主人公がその島の前を通るころ
      tl.fromTo(isl.querySelectorAll('[data-ring]'), { scale: 0.1, autoAlpha: 0, transformOrigin: '50% 50%' },
        { scale: 1, autoAlpha: 1, duration: 0.2, stagger: 0.05, ease: 'power1.out' }, at)
        .to(isl.querySelectorAll('[data-ring]'), { autoAlpha: 0.25, duration: 0.1 }, at + 0.25)
        .fromTo(isl.querySelectorAll('[data-lit]'), { attr: { fill: INK } }, { attr: { fill: '#e0a526' }, duration: 0.04 }, at + 0.08)
        .from(isl.querySelectorAll('[data-label]'), { autoAlpha: 0, duration: 0.05 }, at + 0.1);
    });
    tl.from(q(`.${s.mono}`), { autoAlpha: 0, scale: 0.5, duration: 0.1, ease: 'back.out(2)' }, 0.82)
      .to({}, { duration: 0.1 });
  }, 3);

  return (
    <section id="ch2" ref={root} className={c.section} aria-labelledby="ch2-title">
      <div data-stage className={`${c.stage} ${s.stage}`}>
        <Slot id="ch2/islands" className={c.layer} fallback={<Archipelago />} />
        <Hero ref={hero} className={s.hero} height="min(30vh, 40vw)" style={{ left: '-12vw', bottom: 'calc(29% - 2px)' }} label="水平線を歩いていく主人公" />
        <Panel className={`${c.intro} ${s.intro}`} tilt={1.2} data-flow>
          <span className="chapterLabel">CHAPTER 2</span>
          <h2 id="ch2-title" className={c.introTitle}>電波の群島</h2>
          <p>小さな基板と無線。ESP32 と LoRa で、離れたものをつないでいく。</p>
        </Panel>
        <SpeechBox className={`${c.monologue} ${s.mono}`} data-flow>
          見えない線が、<br />島と島をつないでいく。
        </SpeechBox>
      </div>
      <div className={c.after}>
        <h3 className={c.afterTitle}>CHAPTER 2 で生まれたもの</h3>
        <div className={c.cards}>{byChapter(2).map((p) => <ProjectCard key={p.id} project={p} />)}</div>
      </div>
    </section>
  );
}
