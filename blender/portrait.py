"""アイコン写真から、サイト用の 2 つを作る（元の写真とメタデータは公開しない）。
1) src/data/portrait.ts … 点字の肖像（1 文字 = 2×4 点）と、文字ごとの色番号
2) public/me/avatar.png … 5 色パレットだけで網点にした顔写真
使い方: python3 blender/portrait.py ~/Pictures/IMG_1182.JPG
"""
import sys, json
from PIL import Image

src = Image.open(sys.argv[1]).convert('RGB')
PAL = {'ink': (11, 11, 13), 'paper': (243, 239, 230), 'red': (212, 18, 30), 'yellow': (224, 165, 38), 'ame': (58, 167, 232)}
BAYER = [(v + 0.5) / 16 for v in [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]]
lum = lambda c: (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255

def tone(c):
    """空の色を、パレットの差し色に寄せる（上の紫 → 水色、地平の橙 → 黄・赤）"""
    r, g, b = c
    if r > b * 1.15 and r > 120: return 'yellow' if g > 110 else 'red'
    return 'ame'

# 1) 点字の肖像: 明るい空に点を打ち、人物は点のない影として残す
COLS, ROWS = 84, 42
W, H = COLS * 2, ROWS * 4
im = src.resize((W, H), Image.LANCZOS)
px = im.load()
DOT = [[0x01, 0x08], [0x02, 0x10], [0x04, 0x20], [0x40, 0x80]]
lines, colors = [], []
for r in range(ROWS):
    line, cl = '', ''
    for c in range(COLS):
        bits, acc = 0, [0, 0, 0]
        for dy in range(4):
            for dx in range(2):
                x, y = c * 2 + dx, r * 4 + dy
                p = px[x, y]
                l = min(1, max(0, (lum(p) - 0.1) * 3.2))  # 空はほぼ埋め、人物（暗い）は空ける
                if l > BAYER[(y % 4) * 4 + (x % 4)]: bits |= DOT[dy][dx]
                acc = [a + v for a, v in zip(acc, p)]
        line += chr(0x2800 + bits)
        cl += '0123'[['ame', 'yellow', 'red', 'paper'].index(tone([a / 8 for a in acc]))]
    lines.append(line); colors.append(cl)
with open('src/data/portrait.ts', 'w') as f:
    f.write('// blender/portrait.py が作る。手で直さない\n')
    f.write(f'export const PORTRAIT = {json.dumps(lines, ensure_ascii=False)};\n')
    f.write(f'/** 文字ごとの色: 0 = ame, 1 = yellow, 2 = red */\nexport const PORTRAIT_COLOR = {json.dumps(colors)};\n')

# 2) 網点の顔写真: 5 色だけで、明るさを順序ディザで割り当てる
S = 480
im = src.resize((S, S), Image.LANCZOS)
px = im.load()
out = Image.new('RGB', (S, S))
o = out.load()
CELL = 4  # 網点の格子（px）
for y in range(S):
    for x in range(S):
        p = px[x, y]
        l = lum(p)
        t = BAYER[((y // 2) % 4) * 4 + ((x // 2) % 4)]
        if l < 0.13: o[x, y] = PAL['ink']                       # 人物は真っ黒の影
        else: o[x, y] = PAL[tone(p)] if l * 1.25 > t else PAL['ink']
out.save('public/me/avatar.png', optimize=True)  # exif を渡さないので、撮影情報は残らない
print('ok', len(lines), 'rows')
