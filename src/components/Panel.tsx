import type { HTMLAttributes } from 'react';
import s from './Panel.module.css';

type Tone = 'paper' | 'ink' | 'red' | 'grey';

/** 漫画のコマ枠。黒の太線、わずかな傾き、不揃いな角 */
export function Panel({ tilt = 0, tone = 'paper', className = '', style, ...rest }: HTMLAttributes<HTMLDivElement> & {
  tilt?: number; tone?: Tone; 'data-flow'?: boolean;
}) {
  return <div className={`${s.panel} ${s[tone]} ${className}`} style={{ ...style, rotate: `${tilt}deg` }} {...rest} />;
}
