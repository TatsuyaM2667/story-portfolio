import { useRef } from 'react';
import { useScrollScene } from '../hooks/useScrollScene';
import { MangaPage, addCameraPath, type Koma } from '../components/MangaPage';
import { Hero, addWalk } from '../components/Hero';
import { HeroFace } from '../components/HeroFace';
import { Slot } from '../components/Slot';
import { SchoolArt, CorridorArt, DeskArt, FieldArt, CanSatArt } from './art/Ch1Art';
import c from './chapter.module.css';
import s from './Chapter1.module.css';

// ページは縦長（幅:高さ = 2:3）。座標はすべて %
const KOMAS: Koma[] = [
  {
    id: 'school', x: 2, y: 2, w: 96, h: 27, tone: 'grey', label: '雨の法政二高',
    children: (
      <>
        <Slot id="ch1/school" className={s.fill} fallback={<SchoolArt />} />
        <p className={`${s.cap} ${s.capTL}`} data-pop>川崎。<b>法政二高</b>。</p>
        <span className={`${s.sfx} ${s.rainSfx}`} data-pop>ザァァァ…</span>
        <span className={s.chapter}>CHAPTER 1 ── 雨の中のCanSat</span>
      </>
    ),
  },
  {
    id: 'corridor', x: 2, y: 31, w: 40, h: 24, label: '放課後の廊下',
    children: (<><CorridorArt /><p className={`${s.cap} ${s.capTL}`} data-pop>放課後。</p><span className={`${s.sfx} ${s.steps}`} data-pop>コツ コツ</span></>),
  },
  {
    id: 'desk', x: 44, y: 31, w: 54, h: 24, label: '部室の机のマイコンとCanSat',
    children: (<><DeskArt /><p className={`${s.bubble} ${s.deskBubble}`} data-pop>今度こそ、<br />ちゃんと飛ばす。</p></>),
  },
  {
    id: 'field', x: 2, y: 57, w: 58, h: 21, tone: 'grey', label: '本番の日、雨のグラウンドに落ちるCanSat',
    children: (
      <>
        <FieldArt />
        <div className={s.cansat} data-cansat><Slot id="ch1/cansat" className={s.fill} fallback={<CanSatArt className={s.fill} />} /></div>
        <p className={`${s.cap} ${s.capBL}`} data-pop>宇宙甲子園 CanSat部門。<br />本番の日も、雨だった。</p>
        <span className={`${s.sfx} ${s.fieldSfx}`} data-pop>ザザァァ</span>
      </>
    ),
  },
  {
    id: 'face', x: 62, y: 57, w: 36, h: 21, tone: 'speed', label: '雨に驚く主人公の顔のアップ',
    children: (
      <>
        <HeroFace expr="shock" className={s.face} />
        <p className={`${s.bubble} ${s.faceBubble}`} data-pop>雨…!?</p>
        <span className={`${s.sfx} ${s.red} ${s.gogo}`} data-pop>ゴゴゴ</span>
      </>
    ),
  },
  {
    id: 'result', x: 2, y: 80, w: 96, h: 18, label: '結果発表：全国準優勝',
    children: (
      <>
        <div className={s.burst} data-pop>全国準優勝</div>
        <p className={`${s.bubble} ${s.resultBubble}`} data-pop>負けたのは、<br />雨にだ。</p>
        <p className={`${s.cap} ${s.capBR}`} data-pop>Arduino、ESP32、LoRa、WiFi、Bluetooth。<br />全部、ここで覚えた。</p>
      </>
    ),
  },
];

export function Chapter1() {
  const root = useRef<HTMLElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const h1 = useRef<HTMLDivElement>(null);
  const h2 = useRef<HTMLDivElement>(null);
  const h3 = useRef<HTMLDivElement>(null);

  useScrollScene(root, (tl, q) => {
    const pop = (sel: string, at: number) =>
      tl.from(q(`[data-koma="${sel}"] [data-pop]`), { autoAlpha: 0, scale: 0.6, duration: 0.03, stagger: 0.02, ease: 'back.out(2)' }, at);

    addCameraPath(tl, page.current, [
      { ids: 'all', at: 0 },
      { ids: ['school'], at: 0.05 },
      { ids: ['corridor', 'desk'], at: 0.3 },
      { ids: ['desk'], at: 0.5, pad: 0.95 },
      { ids: ['field'], at: 0.62 },
      { ids: ['face'], at: 0.78, duration: 0.04, pad: 0.96 },
      { ids: ['result'], at: 0.88 },
      { ids: 'all', at: 1.08, duration: 0.08 },
    ]);
    // 校門へ歩いていく
    addWalk(tl, h1.current, { from: '6%', to: '38%', at: 0.1, duration: 0.18, steps: 4 });
    pop('school', 0.12);
    // 廊下から部室へ、コマの境目をまたいで歩く
    addWalk(tl, h2.current, { from: '4%', to: '58%', at: 0.36, duration: 0.18, steps: 5 });
    pop('corridor', 0.38);
    pop('desk', 0.56);
    // 本番：CanSat が雨の中を落ちる
    tl.fromTo(q('[data-cansat]'), { yPercent: -120, rotate: -14 }, { yPercent: 110, rotate: 12, duration: 0.18, ease: 'sine.in' }, 0.64);
    pop('field', 0.66);
    tl.from(q(`.${s.face}`), { scale: 1.4, duration: 0.05, ease: 'power3.out' }, 0.8);
    pop('face', 0.81);
    pop('result', 0.9);
    // 主人公はコマの外へ歩き去り、次の章へ
    addWalk(tl, h3.current, { from: '62%', to: '104%', at: 0.98, duration: 0.12, steps: 3 });
    tl.from(q(`.${s.foreshadow}`), { autoAlpha: 0, y: 30, duration: 0.04 }, 1.12).to({}, { duration: 0.05 });
  }, 8);

  return (
    <section id="ch1" ref={root} className={c.section} aria-labelledby="ch1-title">
      <h2 id="ch1-title" className="sr-only">Chapter 1 雨の中のCanSat</h2>
      <div data-stage className={`${c.stage} ${s.stage}`}>
        <MangaPage ref={page} aspect={2 / 3} komas={KOMAS}>
          <Hero ref={h1} className={s.hero1} height="7cqw" style={{ top: '23.4%', left: '6%' }} label="校門へ向かう主人公" />
          <Hero ref={h2} className={s.hero2} height="25cqw" style={{ top: '37.6%', left: '4%' }} label="廊下を歩いて部室へ入る主人公" />
          <Hero ref={h3} className={s.hero3} height="15cqw" style={{ top: '87.2%', left: '62%' }} label="結果を胸に歩き出す主人公" />
        </MangaPage>
        <p className={s.foreshadow} data-flow>——この雨のことを、僕はずっと覚えていた。</p>
      </div>
    </section>
  );
}
