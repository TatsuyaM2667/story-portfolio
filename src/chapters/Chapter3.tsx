import { lazy, Suspense, useMemo, useRef } from 'react';
import { useScrollScene } from '../hooks/useScrollScene';
import { reducedMotion } from '../hooks/useReducedMotion';
import { Panel } from '../components/Panel';
import { SpeechBox } from '../components/SpeechBox';
import { ProjectCard } from '../components/ProjectCard';
import { Shatter, addShatter } from '../transitions/Shatter';
import { byChapter } from '../data/projects';
import type { Progress } from '../three/Colonnade';
import c from './chapter.module.css';
import s from './Chapter3.module.css';

const ComicStage = lazy(() => import('../three/Colonnade'));

export function Chapter3() {
  const root = useRef<HTMLElement>(null);
  const shatter = useRef<HTMLDivElement>(null);
  const progress = useMemo<Progress>(() => ({ p: reducedMotion ? 0.12 : 0 }), []);

  useScrollScene(root, (tl, q) => {
    tl.to(progress, { p: 1, duration: 0.86 }, 0)
      .from(q(`.${s.intro}`), { autoAlpha: 0, x: -80, duration: 0.05 }, 0)
      .to(q(`.${s.intro}`), { autoAlpha: 0, duration: 0.05 }, 0.18)
      .fromTo(q(`.${s.cap1}`), { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.05 }, 0.08)
      .to(q(`.${s.cap1}`), { autoAlpha: 0, duration: 0.04 }, 0.3)
      .fromTo(q(`.${s.lfs}`), { autoAlpha: 0, y: 60, rotate: 4 }, { autoAlpha: 1, y: 0, rotate: 0, duration: 0.06 }, 0.36)
      .to(q(`.${s.lfs}`), { autoAlpha: 0, duration: 0.04 }, 0.62)
      .fromTo(q(`.${s.cap3}`), { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.05 }, 0.68)
      .to(q(`.${s.cap3}`), { autoAlpha: 0, duration: 0.04 }, 0.84);
    addShatter(tl, shatter.current, 0.86);
    // 破片で画面が覆われた瞬間に、裏を次章の紙面に差し替える
    tl.fromTo(q(`.${s.next}`), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, 'shatter+=0.1');
  }, 5);

  return (
    <section id="ch3" ref={root} className={c.section} aria-labelledby="ch3-title">
      <div data-stage className={`${c.stage} ${s.stage}`}>
        <Suspense fallback={<div className={c.layer} style={{ background: 'var(--paper)' }} />}>
          <ComicStage variant="corridor" progress={progress} />
        </Suspense>
        <Panel className={`${c.intro} ${s.intro}`} tilt={-1} data-flow>
          <span className="chapterLabel">CHAPTER 3</span>
          <h2 id="ch3-title" className={c.introTitle}>回廊の下降</h2>
          <p>柱のあいだを、奥へ。OS の内側へ。</p>
        </Panel>
        <SpeechBox variant="caption" className={`${s.cap} ${s.cap1}`} data-flow>
          高校3年。Linux に出会った。<br />Windows を消して、<b>Arch</b> を入れた。
        </SpeechBox>
        <div className={`${s.cap} ${s.lfs}`} data-flow>
          <SpeechBox className={s.lfsBubble}>全部を、自分の手で組む。</SpeechBox>
          {byChapter(3).map((p) => <ProjectCard key={p.id} project={p} />)}
        </div>
        <SpeechBox variant="caption" className={`${s.cap} ${s.cap3}`} data-flow>
          <b>Chimera Linux</b>、Arch、FreeBSD。<br />いくつもの環境を行き来しながら、奥へ進む。
        </SpeechBox>
        {!reducedMotion && (
          <>
            <div className={s.next} aria-hidden="true"><span className="chapterLabel">CHAPTER 4</span></div>
            <Shatter ref={shatter} color="#0b0b0d" crack="#f3efe6" />
          </>
        )}
      </div>
    </section>
  );
}
