import { lazy, Suspense, useMemo, useRef } from 'react';
import { useScrollScene } from '../hooks/useScrollScene';
import { reducedMotion } from '../hooks/useReducedMotion';
import { Panel } from '../components/Panel';
import { SpeechBox } from '../components/SpeechBox';
import { ProjectCard } from '../components/ProjectCard';
import { InkReveal, addInkReveal } from '../transitions/InkReveal';
import { byChapter } from '../data/projects';
import { HeroFace } from '../components/HeroFace';
import type { Progress } from '../three/Colonnade';
import c from './chapter.module.css';
import s from './Chapter6.module.css';

const ComicStage = lazy(() => import('../three/Colonnade'));

// 雨の中でフラッシュバックする、これまでの重要コマ
const FLASHBACKS = [
  { t: 'TATSUYA', sub: 'Prologue', x: 8, y: 14, r: -4 },
  { t: '全国準優勝', sub: 'Ch.1 雨の中のCanSat', x: 60, y: 10, r: 3 },
  { t: '((( ESP32 )))', sub: 'Ch.2 電波の群島', x: 14, y: 58, r: 2 },
  { t: '| | | |', sub: 'Ch.3 回廊の下降', x: 66, y: 52, r: -3 },
  { t: '.ngs', sub: 'Ch.4 言葉をつくる', x: 38, y: 30, r: 5 },
  { t: '▢ ▢ ▢', sub: 'Ch.5 コンポジタ', x: 40, y: 70, r: -2 },
];

export function Chapter6() {
  const root = useRef<HTMLElement>(null);
  const white = useRef<SVGSVGElement>(null);
  const blue = useRef<SVGSVGElement>(null);
  const progress = useMemo<Progress>(() => ({ p: reducedMotion ? 0.5 : 0 }), []);

  useScrollScene(root, (tl, q) => {
    // 赤い世界が真っ白に → 水色が画面全体に広がる → 雨の回廊が現れる
    addInkReveal(tl, white.current, 0, 0.12);
    addInkReveal(tl, blue.current, 0.12, 0.1);
    tl.to(q(`.${s.redCover}`), { autoAlpha: 0, duration: 0.01 }, 0.12)
      .to([white.current, blue.current], { autoAlpha: 0, duration: 0.08 }, 0.24)
      .to(progress, { p: 1, duration: 0.76 }, 0.24)
      .fromTo(q('[data-flash]'), { autoAlpha: 0, scale: 1.4 },
        { autoAlpha: 1, scale: 1, duration: 0.025, stagger: 0.04, ease: 'power4.out' }, 0.3)
      .to(q('[data-flash]'), { autoAlpha: 0, duration: 0.025, stagger: 0.04 }, 0.33)
      .from(q(`.${s.intro}`), { autoAlpha: 0, y: -40, duration: 0.06 }, 0.58)
      .from(q(`.${s.mono}`), { autoAlpha: 0, scale: 0.4, duration: 0.08, ease: 'back.out(2)' }, 0.66)
      .from(q(`.${s.faceKoma}`), { autoAlpha: 0, scale: 0.5, rotate: -8, duration: 0.06, ease: 'back.out(1.8)' }, 0.72)
      .from(q(`.${s.spec}`), { autoAlpha: 0, x: 60, duration: 0.06 }, 0.8)
      .to({}, { duration: 0.1 });
  }, 5);

  return (
    <section id="ch6" ref={root} className={c.section} aria-labelledby="ch6-title">
      <div data-stage className={`${c.stage} ${s.stage}`}>
        <Suspense fallback={<div className={c.layer} style={{ background: 'var(--paper)' }} />}>
          <ComicStage variant="ame" progress={progress} />
        </Suspense>
        {!reducedMotion && (
          <>
            {FLASHBACKS.map((f) => (
              <div key={f.sub} data-flash className={s.flash} style={{ left: `${f.x}vw`, top: `${f.y}vh`, rotate: `${f.r}deg` }} aria-hidden="true">
                <b>{f.t}</b><span>{f.sub}</span>
              </div>
            ))}
            <div className={s.redCover} aria-hidden="true" />
            <InkReveal ref={white} color="#f3efe6" className={s.reveal} />
            <InkReveal ref={blue} color="#3aa7e8" className={s.reveal} />
          </>
        )}
        <Panel className={`${c.intro} ${s.intro}`} tilt={-0.8} data-flow>
          <span className={`chapterLabel ${s.label}`}>CHAPTER 6</span>
          <h2 id="ch6-title" className={c.introTitle}>雨の名前</h2>
          <p>自作 Linux ディストリビューション。</p>
        </Panel>
        <SpeechBox className={`${c.monologue} ${s.mono}`} data-flow>
          あの日の雨に、名前をつけた。<br /><span className={s.ame}>—— Ame。</span>
        </SpeechBox>
        <Panel className={s.faceKoma} tilt={-2} data-flow><HeroFace expr="smile" className={s.face} label="雨の中で少し笑う主人公の顔" /></Panel>
        <SpeechBox variant="caption" className={s.spec} data-flow>
          名前の由来は、CanSat の日の雨と、サカナクションの「Ame」。<br />
          <b>Zig 製 PID1</b> / Alpine ベースの rootfs / Limine / BORE + Clang カーネル / <b>ame-setup</b>（TUI インストーラ）。<br />
          実機で起動済み。
        </SpeechBox>
      </div>
      <div className={`${c.after} ${s.after}`}>
        <h3 className={c.afterTitle}>CHAPTER 6 で生まれたもの</h3>
        <div className={c.cards}>{byChapter(6).map((p) => <ProjectCard key={p.id} project={p} big />)}</div>
      </div>
    </section>
  );
}
