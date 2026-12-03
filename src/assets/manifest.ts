import present from 'virtual:slots';

/**
 * 素材スロット。public/assets/<章>/<名前>.png を置くとそれが使われ、
 * 無ければ各コンポーネントの SVG / 3D プリミティブにフォールバックする。
 */
export const slots = {
  'prologue/title': { alt: 'TATSUYA のタイトル画', fallback: '白抜きの極太セリフ体' },
  'hero/walk': { alt: '歩く主人公', fallback: 'heroArt.ts の関節つき SVG（横に 6 コマ並べたスプライトシートを置く）' },
  'ch1/school': { alt: '雨の日の法政二高', fallback: 'Ch1Art.tsx の校舎 SVG' },
  'ch1/cansat': { alt: '雨の中を落ちていくCanSat', fallback: 'SVG の缶とパラシュート' },
  'ch2/islands': { alt: '赤い空と電子部品の島々', fallback: 'SVG の島とデバイス' },
  'epilogue/bg': { alt: 'エンディングの背景画', fallback: '赤ベタ＋破れ紙' },
} as const;

export type SlotId = keyof typeof slots;

export const slotUrl = (id: SlotId) => `/assets/${id}.png`;

/** 画像が置かれていれば URL、無ければ null（一覧はビルド時に public/assets から作る。追加後は dev サーバーを再起動） */
export function probeSlot(id: SlotId): Promise<string | null> {
  return Promise.resolve(present.includes(id) ? slotUrl(id) : null);
}
