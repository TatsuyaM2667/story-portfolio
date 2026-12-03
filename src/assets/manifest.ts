import present from 'virtual:slots';

/**
 * 素材スロット。public/assets/<章>/<名前>.png を置くとそれが使われ、
 * 無ければ各コンポーネントの SVG / 3D プリミティブにフォールバックする。
 */
export const slots = {
  'prologue/title': { alt: 'TATSUYA のタイトル画', fallback: '白抜きの極太セリフ体' },
  'ch1/cansat': { alt: '雨の中を落ちていくCanSat', fallback: 'SVG の缶とパラシュート' },
  'ch2/islands': { alt: '赤い空と電子部品の島々', fallback: 'SVG の島とデバイス' },
  'ch4/traveler': { alt: '黄色いマントの旅人', fallback: 'Cloak.tsx（黄）' },
  'ch6/traveler': { alt: '青いマントの旅人', fallback: 'Cloak.tsx（水色）を 3D 板ポリに貼付' },
  'ch7/person': { alt: '回廊に立つ人影', fallback: 'Cloak.tsx（黒）を 3D 板ポリに貼付' },
  'epilogue/bg': { alt: 'エンディングの背景画', fallback: '赤ベタ＋破れ紙' },
} as const;

export type SlotId = keyof typeof slots;

export const slotUrl = (id: SlotId) => `/assets/${id}.png`;

/** 画像が置かれていれば URL、無ければ null（一覧はビルド時に public/assets から作る。追加後は dev サーバーを再起動） */
export function probeSlot(id: SlotId): Promise<string | null> {
  return Promise.resolve(present.includes(id) ? slotUrl(id) : null);
}
