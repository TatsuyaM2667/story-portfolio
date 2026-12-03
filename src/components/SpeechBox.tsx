import type { HTMLAttributes } from 'react';
import s from './SpeechBox.module.css';

/** bubble = 吹き出し（独白・セリフ）／ caption = ナレーションの四角い箱 */
export function SpeechBox({ variant = 'bubble', className = '', ...rest }: HTMLAttributes<HTMLDivElement> & {
  variant?: 'bubble' | 'caption'; 'data-flow'?: boolean;
}) {
  return <div className={`${s[variant]} ${className}`} {...rest} />;
}
