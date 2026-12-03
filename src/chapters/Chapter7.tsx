import { lazy, Suspense, useMemo, useRef } from 'react';
import { useScrollScene } from '../hooks/useScrollScene';
import { reducedMotion } from '../hooks/useReducedMotion';
import { Panel } from '../components/Panel';
import { SpeechBox } from '../components/SpeechBox';
import { ProjectCard } from '../components/ProjectCard';
import { byChapter } from '../data/projects';
import type { Progress } from '../three/Colonnade';
import c from './chapter.module.css';
import s from './Chapter7.module.css';

const ComicStage = lazy(() => import('../three/Colonnade'));

export function Chapter7() {
  const root = useRef<HTMLElement>(null);
  const progress = useMemo<Progress>(() => ({ p: reducedMotion ? 1 : 0 }), []);

  useScrollScene(root, (tl, q) => {
    tl.to(progress, { p: 1, duration: 0.7 }, 0)
      .from(q(`.${s.intro}`), { autoAlpha: 0, x: -60, duration: 0.06 }, 0)
      .from(q(`.${s.cap}`), { autoAlpha: 0, y: 40, duration: 0.06 }, 0.25)
      .from(q(`.${s.mono}`), { autoAlpha: 0, scale: 0.5, duration: 0.06, ease: 'back.out(2)' }, 0.55)
      // 最後のコマは白紙＝「次の頁」
      .fromTo(q(`.${s.blank}`), { autoAlpha: 0, scale: 0.15, rotate: -4 }, { autoAlpha: 1, scale: 1, rotate: 0, duration: 0.25, ease: 'power2.inOut' }, 0.75);
  }, 4);

  return (
    <section id="ch7" ref={root} className={c.section} aria-labelledby="ch7-title">
      <div data-stage className={`${c.stage} ${s.stage}`}>
        <Suspense fallback={<div className={c.layer} style={{ background: 'var(--paper)' }} />}>
          <ComicStage variant="gathering" progress={progress} />
        </Suspense>
        <Panel className={`${c.intro} ${s.intro}`} tilt={1} data-flow>
          <span className="chapterLabel">CHAPTER 7</span>
          <h2 id="ch7-title" className={c.introTitle}>集う場所</h2>
          <p>コミュニティと、次の頁。</p>
        </Panel>
        <SpeechBox variant="caption" className={s.cap} data-flow>
          技術サークル <b>Open Essex</b> を共同で立ち上げた。<br />ひとりで歩いていた回廊に、人が増えていく。
        </SpeechBox>
        <SpeechBox className={`${c.monologue} ${s.mono}`} data-flow>
          次の頁は、<br />まだ白紙だ。
        </SpeechBox>
        {!reducedMotion && <div className={s.blank} aria-hidden="true"><span>— 次の頁 —</span></div>}
      </div>
      <div className={c.after}>
        <h3 className={c.afterTitle}>いま構想中</h3>
        <div className={c.cards}>{byChapter(7).map((p) => <ProjectCard key={p.id} project={p} />)}</div>
      </div>
    </section>
  );
}
