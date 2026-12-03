import { useRef } from 'react';
import { useScrollScene } from '../hooks/useScrollScene';
import { InkReveal, addInkReveal } from '../transitions/InkReveal';
import { SpeechBox } from '../components/SpeechBox';
import { Hero, addWalk } from '../components/Hero';
import { HeroFace } from '../components/HeroFace';
import { Panel } from '../components/Panel';
import { Slot } from '../components/Slot';
import c from './chapter.module.css';
import s from './Prologue.module.css';

export function Prologue() {
  const root = useRef<HTMLElement>(null);
  const cloud = useRef<SVGSVGElement>(null);
  const hero = useRef<HTMLDivElement>(null);

  useScrollScene(root, (tl, q) => {
    tl.to(q(`.${s.hint}`), { autoAlpha: 0, duration: 0.05 }, 0);
    addInkReveal(tl, cloud.current, 0.02, 0.5);
    tl.from(q(`.${s.title}`), { scale: 1.25, duration: 0.5, ease: 'power2.out' }, 0)
      .to(q(`.${s.title}`), { yPercent: -38, scale: 0.72, duration: 0.3 }, 0.5)
      .from(q(`.${s.sub}`), { autoAlpha: 0, y: 30, duration: 0.15 }, 0.55)
      .from(q(`.${s.faceKoma}`), { autoAlpha: 0, scale: 0.6, rotate: 6, duration: 0.1, ease: 'back.out(1.8)' }, 0.85)
      .from(q(`.${s.mono}`), { autoAlpha: 0, scale: 0.4, rotate: -12, duration: 0.12, ease: 'back.out(2)' }, 0.92)
      .to({}, { duration: 0.15 }); // 読む間
    // 主人公が画面の外から歩いてきて、立ち止まる
    addWalk(tl, hero.current, { from: '-18vw', to: '12vw', at: 0.4, duration: 0.42, steps: 4 });
  }, 2.6);

  return (
    <section id="prologue" ref={root} className={c.section} aria-labelledby="prologue-title">
      <div data-stage className={`${c.stage} ${s.stage}`}>
        <InkReveal ref={cloud} color="#f3efe6" />
        <Slot id="prologue/title" className={s.titleImg} fallback={
          <h1 id="prologue-title" className={s.title} data-flow>TATSUYA</h1>
        } />
        <p className={s.sub} data-flow>雨の日のCanSatから、自作OSまで。</p>
        <Hero ref={hero} className={s.walker} height="min(46vh, 60vw)" style={{ left: '12vw', bottom: '0' }} label="歩いてくる主人公のタツヤ" />
        <Panel className={s.faceKoma} tilt={2} data-flow><HeroFace expr="calm" className={s.face} /></Panel>
        <SpeechBox className={`${c.monologue} ${s.mono}`} data-flow>作りながら、理解する。</SpeechBox>
        <p className={s.hint} aria-hidden="true">SCROLL ↓</p>
      </div>
    </section>
  );
}
