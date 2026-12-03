import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { useScrollScene } from '../hooks/useScrollScene';
import { Panel } from '../components/Panel';
import { SpeechBox } from '../components/SpeechBox';
import { ProjectCard } from '../components/ProjectCard';
import { Cloak, cloakDataUrl } from '../components/Cloak';
import { Slot } from '../components/Slot';
import { probeSlot } from '../assets/manifest';
import { byChapter } from '../data/projects';
import { imageToBraille } from './braille';
import c from './chapter.module.css';
import s from './Chapter4.module.css';

// 組み上がるコード片（NagiScript の構成を表すイメージ。実際の文法ではない）
const CODE = ['// hello.ngs', 'interop: c · rust · zig · odin', 'backend: llvm → native | wasm', 'react ← wasm bridge'];

export function Chapter4() {
  const root = useRef<HTMLElement>(null);
  const [art, setArt] = useState<string[]>([]);

  useEffect(() => {
    let alive = true;
    probeSlot('ch4/traveler')
      .then((url) => imageToBraille(url ?? cloakDataUrl('#e0a526'), 30))
      .then((lines) => alive && setArt(lines))
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  useScrollScene(root, (tl, q) => {
    tl.from(q(`.${s.intro}`), { xPercent: 120, rotate: 6, duration: 0.1, ease: 'power3.out' }, 0)
      .from(q(`.${s.traveler}`), { yPercent: 30, autoAlpha: 0, duration: 0.12 }, 0.05)
      // 文字が切り抜きのように散らばった状態から、コードに組み上がる
      .from(q('[data-ch]'), {
        x: () => gsap.utils.random(-window.innerWidth * 0.45, window.innerWidth * 0.45),
        y: () => gsap.utils.random(-window.innerHeight * 0.4, window.innerHeight * 0.4),
        rotation: () => gsap.utils.random(-120, 120),
        scale: () => gsap.utils.random(0.6, 2.6),
        duration: 0.35, ease: 'power2.inOut', stagger: { each: 0.002, from: 'random' },
      }, 0.1)
      .from(q(`.${s.codeFrame}`), { autoAlpha: 0, duration: 0.05 }, 0.45)
      .from(q(`.${s.mono}`), { autoAlpha: 0, scale: 0.5, duration: 0.08, ease: 'back.out(2)' }, 0.5)
      // 文字がハーフトーンのように「絵」になる
      .to(q(`.${s.code}`), { autoAlpha: 0, filter: 'blur(6px)', duration: 0.08 }, 0.68)
      .from(q(`.${s.braille}`), { autoAlpha: 0, clipPath: 'inset(0 0 100% 0)', duration: 0.18 }, 0.7)
      .from(q(`.${s.brailleNote}`), { autoAlpha: 0, duration: 0.05 }, 0.86)
      .to({}, { duration: 0.08 });
  }, 3.5);

  return (
    <section id="ch4" ref={root} className={c.section} aria-labelledby="ch4-title">
      <div data-stage className={`${c.stage} ${s.stage}`}>
        <Panel className={`${c.intro} ${s.intro}`} tilt={1} data-flow>
          <span className="chapterLabel">CHAPTER 4</span>
          <h2 id="ch4-title" className={c.introTitle}>言葉をつくる</h2>
          <p>言語とライブラリ。道具の、さらに手前を作る。</p>
        </Panel>
        <div className={s.traveler} data-flow>
          <Slot id="ch4/traveler" fallback={<Cloak color="#e0a526" label="言葉を組み替える黄色いマントの旅人" />} />
        </div>
        <div className={s.board} data-flow>
          <div className={s.code} aria-label={CODE.join(' / ')}>
            <span className={s.codeFrame} aria-hidden="true" />
            {CODE.map((line, i) => (
              <div key={i} className={s.line} aria-hidden="true">
                {[...line].map((ch, j) => <span key={j} data-ch className={ch === ' ' ? s.sp : s.ch}>{ch === ' ' ? ' ' : ch}</span>)}
              </div>
            ))}
          </div>
          <pre className={s.braille} aria-label="旅人の絵を点字文字で描いたもの">{art.join('\n')}</pre>
          <p className={s.brailleNote}>terminal-pixel-animation：画像 → Braille 文字</p>
        </div>
        <SpeechBox className={`${c.monologue} ${s.mono}`} data-flow>
          言葉が足りないなら、<br />言葉ごと作ればいい。
        </SpeechBox>
      </div>
      <div className={c.after}>
        <h3 className={c.afterTitle}>CHAPTER 4 で生まれたもの</h3>
        <div className={c.cards}>{byChapter(4).map((p) => <ProjectCard key={p.id} project={p} />)}</div>
      </div>
    </section>
  );
}
