import { useRef } from 'react';
import { gsap } from 'gsap';
import { useScrollScene } from '../hooks/useScrollScene';
import { Panel } from '../components/Panel';
import { SpeechBox } from '../components/SpeechBox';
import { ProjectCard } from '../components/ProjectCard';
import { byChapter } from '../data/projects';
import { Hero, addWalk } from '../components/Hero';
import c from './chapter.module.css';
import s from './Chapter5.module.css';

const WINDOWS = [
  { title: 'foot — ~/wonderland', body: '$ zig build run\nwlroots backend: ok\nscene: SceneFX', span: 2 },
  { title: 'river-classic (fork)', body: 'layout: tiling\nwindow = panel', span: 1 },
  { title: 'wonderland-bg', body: 'layer-shell: background\nRust daemon', span: 1 },
  { title: 'SceneFX', body: 'blur · shadow · corner', span: 1 },
  { title: 'Hyprland', body: '並行運用中', span: 1 },
  { title: 'WonderLand', body: '“窓を、コマのように。”', span: 3 },
];

export function Chapter5() {
  const root = useRef<HTMLElement>(null);
  const hero = useRef<HTMLDivElement>(null);
  useScrollScene(root, (tl, q) => {
    addWalk(tl, hero.current, { from: '-8%', to: '104%', at: 0.6, duration: 0.36, steps: 7 });
    tl.to(q(`.${s.curtainL}`), { xPercent: -100, duration: 0.2, ease: 'power2.inOut' }, 0)
      .to(q(`.${s.curtainR}`), { xPercent: 100, duration: 0.2, ease: 'power2.inOut' }, 0)
      .from(q(`.${s.intro}`), { yPercent: -140, duration: 0.1, ease: 'power3.out' }, 0.12)
      // 浮いて重なったウィンドウ → タイル状に整列してコマ割りになる
      .from(q('[data-win]'), {
        x: () => gsap.utils.random(-260, 260),
        y: () => gsap.utils.random(-160, 160),
        rotation: () => gsap.utils.random(-18, 18),
        scale: () => gsap.utils.random(0.7, 1.1),
        autoAlpha: 0, duration: 0.12, stagger: 0.03, ease: 'back.out(1.4)',
      }, 0.18)
      .from(q('[data-win]'), { borderWidth: 2, boxShadow: '0 0 0 rgba(0,0,0,0)', duration: 0.3, stagger: 0.02 }, 0.5)
      .from(q('[data-bar]'), { autoAlpha: 1, height: 26, duration: 0.2 }, 0.55)
      .from(q(`.${s.mono}`), { autoAlpha: 0, scale: 0.5, duration: 0.08, ease: 'back.out(2)' }, 0.78)
      .to({}, { duration: 0.1 });
  }, 3.5);

  return (
    <section id="ch5" ref={root} className={c.section} aria-labelledby="ch5-title">
      <div data-stage className={`${c.stage} ${s.stage}`}>
        <div className={s.valance} aria-hidden="true" />
        <Panel className={`${c.intro} ${s.intro}`} tilt={-1.2} data-flow>
          <span className="chapterLabel">CHAPTER 5</span>
          <h2 id="ch5-title" className={c.introTitle}>不思議の国のコンポジタ</h2>
          <p>Zig と wlroots で、画面そのものを作る。</p>
        </Panel>
        <div className={s.grid} data-flow>
          {WINDOWS.map((w) => (
            <div key={w.title} data-win className={s.win} style={{ gridColumn: `span ${w.span}` }}>
              <div data-bar className={s.bar}><span>{w.title}</span><i aria-hidden="true">× □ –</i></div>
              <pre className={s.body}>{w.body}</pre>
            </div>
          ))}
          <Hero ref={hero} outfit="hoodie" accent="#e0a526" className={s.hero} height="min(24vh, 30vw)" style={{ left: '-8%', bottom: '0.6vh' }} label="並んだ窓の中を歩く主人公" />
        </div>
        <SpeechBox className={`${c.monologue} ${s.mono}`} data-flow>
          窓は、コマだ。<br />並べ方を決めるのは、僕だ。
        </SpeechBox>
        <div className={s.curtainL} aria-hidden="true" />
        <div className={s.curtainR} aria-hidden="true" />
      </div>
      <div className={c.after}>
        <h3 className={c.afterTitle}>CHAPTER 5 で生まれたもの</h3>
        <div className={c.cards}>{byChapter(5).map((p) => <ProjectCard key={p.id} project={p} />)}</div>
      </div>
    </section>
  );
}
