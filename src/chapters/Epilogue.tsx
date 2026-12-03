import { useLayoutEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { reducedMotion } from '../hooks/useReducedMotion';
import { TornPaper } from '../transitions/TornPaper';
import { Slot } from '../components/Slot';
import { GITHUB_PROFILE, projects } from '../data/projects';
import s from './Epilogue.module.css';

// 標語（編集可）
const SLOGAN = ['BUILD FROM SCRATCH.', 'UNDERSTAND DEEPER.'];

export function Epilogue() {
  const root = useRef<HTMLElement>(null);
  const paper = useRef<HTMLDivElement>(null);

  // ピンはせず、入ってくる間に破れ紙がせり上がる
  useLayoutEffect(() => {
    if (reducedMotion) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(paper.current, { yPercent: 18 }, {
        yPercent: 0, ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top bottom', end: 'top top', scrub: 0.6 },
      });
      gsap.from(`.${s.slogan} span`, {
        yPercent: 110, stagger: 0.15, ease: 'power3.out',
        scrollTrigger: { trigger: root.current, start: 'top 70%', end: 'top 10%', scrub: 0.6 },
      });
    }, root);
    return () => ctx.revert();
  }, []);

  const sorted = [...projects].sort((a, b) => a.chapter - b.chapter);

  return (
    <section id="epilogue" ref={root} className={s.section} aria-labelledby="epilogue-title">
      <TornPaper ref={paper} color="var(--red)" className={s.paper}>
        <Slot id="epilogue/bg" className={s.bg} fallback={null} />
        <h2 id="epilogue-title" className={s.slogan}>
          {SLOGAN.map((l) => <span key={l}><span>{l}</span></span>)}
        </h2>
        <div className={s.links}>
          <a className={s.gh} href={GITHUB_PROFILE} target="_blank" rel="noopener noreferrer" aria-label="Tatsuya の GitHub プロフィール（新しいタブ）">
            GITHUB / TatsuyaM2667 →
          </a>
          <ol className={s.list} aria-label="作品一覧">
            {sorted.map((p) => (
              <li key={p.id}>
                <span className={s.no}>CH.{p.chapter}</span>
                {p.repo
                  ? <a href={p.repo} target="_blank" rel="noopener noreferrer" aria-label={`${p.title} の GitHub リポジトリ（新しいタブ）`}>{p.title} →</a>
                  : <span className={s.off}>{p.title}<small>{p.status === 'planned' ? 'COMING SOON' : 'PRIVATE'}</small></span>}
              </li>
            ))}
          </ol>
        </div>
        <p className={s.end}>— 第1巻・完 —</p>
      </TornPaper>
    </section>
  );
}
