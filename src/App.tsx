import { useLenis } from './hooks/useLenis';
import { ChapterNav, type NavItem } from './components/ChapterNav';
import { Prologue } from './chapters/Prologue';
import { Chapter1 } from './chapters/Chapter1';
import { Chapter2 } from './chapters/Chapter2';
import { Chapter3 } from './chapters/Chapter3';
import { Chapter4 } from './chapters/Chapter4';
import { Chapter5 } from './chapters/Chapter5';
import { Chapter6 } from './chapters/Chapter6';
import { Chapter7 } from './chapters/Chapter7';
import { Epilogue } from './chapters/Epilogue';

const NAV: NavItem[] = [
  { id: 'prologue', label: 'Prologue 墨の雲' },
  { id: 'ch1', label: '1 雨の中のCanSat' },
  { id: 'ch2', label: '2 電波の群島' },
  { id: 'ch3', label: '3 回廊の下降' },
  { id: 'ch4', label: '4 言葉をつくる' },
  { id: 'ch5', label: '5 不思議の国のコンポジタ' },
  { id: 'ch6', label: '6 雨の名前' },
  { id: 'ch7', label: '7 集う場所' },
  { id: 'epilogue', label: 'Epilogue' },
];

export function App() {
  useLenis();
  return (
    <>
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <filter id="rough"><feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="2" /><feDisplacementMap in="SourceGraphic" scale="3" /></filter>
      </svg>
      <main>
        <Prologue />
        <Chapter1 />
        <Chapter2 />
        <Chapter3 />
        <Chapter4 />
        <Chapter5 />
        <Chapter6 />
        <Chapter7 />
        <Epilogue />
      </main>
      <ChapterNav items={NAV} />
      <div className="paper-overlay" aria-hidden="true" />
    </>
  );
}
