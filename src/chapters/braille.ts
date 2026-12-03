// Braille 1文字 = 横2×縦4ドット。ビット配置は Unicode 点字パターンの規則どおり
const BITS = [
  [0x01, 0x08],
  [0x02, 0x10],
  [0x04, 0x20],
  [0x40, 0x80],
];

/** on(x, y) が true のピクセルを点字の点にして、行ごとの文字列にする */
export function toBraille(on: (x: number, y: number) => boolean, w: number, h: number): string[] {
  const lines: string[] = [];
  for (let cy = 0; cy < h; cy += 4) {
    let line = '';
    for (let cx = 0; cx < w; cx += 2) {
      let code = 0;
      for (let dy = 0; dy < 4; dy++) for (let dx = 0; dx < 2; dx++) if (on(cx + dx, cy + dy)) code |= BITS[dy][dx];
      line += String.fromCharCode(0x2800 + code);
    }
    lines.push(line);
  }
  return lines;
}

/** 画像 URL を読み込み、暗い画素を点にした点字アートを返す（terminal-pixel-animation の実演） */
export function imageToBraille(url: string, cols = 36): Promise<string[]> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const w = cols * 2, h = Math.round((w * img.height) / img.width / 4) * 4;
      const cv = document.createElement('canvas');
      cv.width = w; cv.height = h;
      const ctx = cv.getContext('2d', { willReadFrequently: true })!;
      ctx.drawImage(img, 0, 0, w, h);
      const d = ctx.getImageData(0, 0, w, h).data;
      resolve(toBraille((x, y) => {
        const i = (y * w + x) * 4;
        return d[i + 3] > 128 && d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11 < 150;
      }, w, h));
    };
    img.onerror = reject;
    img.src = url;
  });
}
