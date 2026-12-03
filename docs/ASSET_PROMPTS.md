# 画像生成 AI 用の素材リスト

生成した画像は `public/assets/art/<ファイル名>.png` に置く。置けば dev サーバーの再起動後にサイトへ反映される。
無い間は簡易の代替絵が表示される。

## 共通の指定（すべてのプロンプトの末尾に付ける）

```
black ink copperplate etching illustration, fine cross-hatching and stippling, engraving linework,
high detail, realistic proportions, dramatic lighting, monochrome black ink on off-white paper,
the ONLY color is a flat mustard-yellow (#E0A526) raincoat, no other colors,
isolated subject, plain white background, no text, no watermark, no frame
```

- 存命の漫画家・画家の名前はプロンプトに入れない（作風の模倣になるため）。上の特徴の言葉で指定する。
- 背景は白で生成し、背景除去ツール（rembg など）で**透過 PNG**にする。
- 同じ主人公に見えるよう、1 枚目の主人公画像を**参照画像（image prompt / character reference）**にして残りを作るとよい。

## 主人公の設定

> a slim Japanese high-school boy, about 17, messy black hair, sharp tired eyes, wearing a long mustard-yellow hooded raincoat over a white school shirt and dark trousers

## 一覧

| ファイル名 | 用途（場面） | サイズ・向き | プロンプト（主人公の設定＋共通の指定を足す） |
|---|---|---|---|
| `school_hosei.png` | 1：雨の法政二高 | 2400×1350 横、**背景あり**（白地のまま） | a wide view of a modern Japanese high school building in heavy rain, school gate in the foreground, wet asphalt, rain streaks, seen from street level. (主人公は入れない。黄色は使わない) |
| `hero_lookup.png` | 1：見上げる少年 | 1200×2000 縦、透過 | full body, standing in rain, hood down, looking up at the sky, seen from a low angle |
| `hero_profile.png` | 2：大きな横顔 | 1600×1600、透過 | close-up side profile of the boy's face facing right, hood up, raindrops on the hood, determined expression |
| `hero_walk.png` | 3：階段を上る | 1200×2000 縦、透過 | full body side view walking to the right, hood up, mid-stride |
| `hero_kneel.png` | 4：太陽の前で膝をつく | 1600×1600、透過 | seen from behind, kneeling on one knee on wet ground, head bowed, raincoat spread around him |
| `hand_reach.png` | 5：手が伸びる | 1600×1200 横、透過 | a single right hand and forearm in a yellow raincoat sleeve reaching forward, fingers about to pinch something small, from the side |
| `hero_silhouette.png` | 6：赤い円の中の影 | 1200×2000 縦、透過 | full body, solid black silhouette, standing, raincoat and hood blowing strongly in the wind (この 1 枚だけは**真っ黒のシルエット**で、黄色なし) |
| `eyes_strip.png` | 8：目のアップの帯 | 3000×800 横、**背景あり** | extreme close-up of the boy's eyes only, intense stare straight at the viewer, heavy cross-hatching, cropped to a horizontal strip |
| `hand_pour.png` | 10：缶から雨水を注ぐ | 1600×1600、透過 | a hand tilting a small cylindrical aluminum can, pouring water, seen from the side, only the hand and the can (缶と水は白黒。黄色は袖だけ) |
| `hero_blue_splash.png` | 11：水色の合羽 | 1600×2000 縦、透過 | the boy turning back over his shoulder, hood half off, surrounded by a dramatic black ink splash. **この 1 枚だけ合羽を水色（#3AA7E8）にする**（共通の指定の yellow を light blue に置き換える） |
| `people.png` | 13：集まる人影 | 2400×1200 横、透過 | five young people standing in a row seen from behind, varied heights, black ink silhouettes with light hatching, no yellow |
