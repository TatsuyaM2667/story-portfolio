import { useRef } from 'react';
import { useScrollScene } from '../hooks/useScrollScene';
import { InkReveal, addInkReveal } from '../transitions/InkReveal';
import { SpeechBox } from '../components/SpeechBox';
import { Cloak } from '../components/Cloak';
import { Slot } from '../components/Slot';
import c from './chapter.module.css';
import s from './Prologue.module.css';

export function Prologue() {
  const root = useRef<HTMLElement>(null);
  const cloud = useRef<SVGSVGElement>(null);

  useScrollScene(root, (tl, q) => {
    tl.to(q(`.${s.hint}`), { autoAlpha: 0, duration: 0.05 }, 0);
    addInkReveal(tl, cloud.current, 0.02, 0.5);
    tl.from(q(`.${s.title}`), { scale: 1.25, duration: 0.5, ease: 'power2.out' }, 0)
      .to(q(`.${s.title}`), { yPercent: -38, scale: 0.72, duration: 0.3 }, 0.5)
      .from(q(`.${s.sub}`), { autoAlpha: 0, y: 30, duration: 0.15 }, 0.55)
      .from(q(`.${s.walker}`), { xPercent: -260, duration: 0.5, ease: 'power1.out' }, 0.45)
      .from(q(`.${s.mono}`), { autoAlpha: 0, scale: 0.4, rotate: -12, duration: 0.15, ease: 'back.out(2)' }, 0.75)
      .to({}, { duration: 0.15 }); // 読む間
  }, 2.2);

  return (
    <section id="prologue" ref={root} className={c.section} aria-labelledby="prologue-title">
      <div data-stage className={`${c.stage} ${s.stage}`}>
        <InkReveal ref={cloud} color="#f3efe6" />
        <Slot id="prologue/title" className={s.titleImg} fallback={
          <h1 id="prologue-title" className={s.title} data-flow>TATSUYA</h1>
        } />
        <p className={s.sub} data-flow>雨の日のCanSatから、自作OSまで。</p>
        <div className={s.walker} data-flow><Cloak color="#e0a526" className={s.cloak} label="旅に出るフード付きマントの旅人" /></div>
        <SpeechBox className={`${c.monologue} ${s.mono}`} data-flow>作りながら、理解する。</SpeechBox>
        <p className={s.hint} aria-hidden="true">SCROLL ↓</p>
      </div>
    </section>
  );
}
