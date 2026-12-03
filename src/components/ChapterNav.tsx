import { useEffect, useState } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { scrollToEl } from '../hooks/useLenis';
import { GITHUB_PROFILE } from '../data/projects';
import s from './ChapterNav.module.css';

export type NavItem = { id: string; label: string };

/** 右下の章ナビ（●●●）と右上の GITHUB リンク */
export function ChapterNav({ items }: { items: NavItem[] }) {
  const [active, setActive] = useState(0);
  useEffect(() => {
    const triggers = items.map((it, i) =>
      ScrollTrigger.create({
        trigger: `#${it.id}`, start: 'top 55%', end: 'bottom 55%',
        onToggle: (self) => self.isActive && setActive(i),
      }),
    );
    return () => triggers.forEach((t) => t.kill());
  }, [items]);

  return (
    <>
      <a className={s.gh} href={GITHUB_PROFILE} target="_blank" rel="noopener noreferrer" aria-label="Tatsuya の GitHub プロフィール（新しいタブ）">
        GITHUB
      </a>
      <nav className={s.nav} aria-label="章ナビゲーション">
        <ol>
          {items.map((it, i) => (
            <li key={it.id}>
              <button
                type="button"
                className={`${s.dot} ${i === active ? s.on : ''}`}
                aria-label={it.label}
                aria-current={i === active ? 'step' : undefined}
                onClick={() => { const el = document.getElementById(it.id); if (el) scrollToEl(el); }}
              >
                <span className={s.tip}>{it.label}</span>
              </button>
            </li>
          ))}
        </ol>
      </nav>
    </>
  );
}
