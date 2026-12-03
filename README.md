# TATSUYA — 漫画風 3D スクロール・ポートフォリオ

雨の日の CanSat から自作 OS まで。白黒インク＋赤の差し色の、縦スクロールで読むコミック型ポートフォリオ。

## 開発

```sh
bun install          # musl 環境（Chimera / Alpine など）では: bun install --libc musl
bun run dev          # http://localhost:5173
bun run build        # → dist/
bun test             # 点字変換のテスト
```

`bun install --libc musl` が必要なのは、Bun が glibc 互換層で動いていると rolldown（Vite のバンドラ）の musl 用バイナリを入れないため。

## Cloudflare Pages へのデプロイ

| 項目 | 値 |
| --- | --- |
| Framework preset | None |
| Build command | `bun install && bun run build` |
| Build output directory | `dist` |
| 環境変数 | 不要（Bun はビルド環境に標準で入っている） |

CLI から上げる場合: `bun run build && bunx wrangler pages deploy dist --project-name <名前>`

## 構成

```
src/
  data/projects.ts        作品データ（唯一の参照元。URL 未確定は repo: null）
  assets/manifest.ts      素材スロットの定義
  chapters/               Prologue, Chapter1..7, Epilogue（各章 = section + pin + scrub）
  transitions/            InkReveal（雲形マスク）/ TornPaper（破れ紙）/ Shatter（破片）
  three/ComicPass.ts      線画後処理（深度・法線 Sobel ＋ 3 段階量子化 ＋ 斜線ハッチング ＋ 差し色）
  three/Colonnade.tsx     柱の回廊・階段・人影の 3D シーン（遅延読み込み）
  three/Rain.tsx          水色の雨（InstancedMesh）
  components/             Panel, SpeechBox, ProjectCard, ChapterNav, Cloak（SVG の旅人）, Slot
  hooks/                  useLenis, useScrollScene, useReducedMotion, useInView
```

## 素材の差し替え

`public/assets/<スロット>.png` を置いて dev サーバーを再起動すると、SVG / 3D のプレースホルダーの代わりに使われる。

| スロット | 置き場所 | 無いときの代わり |
| --- | --- | --- |
| prologue/title | `public/assets/prologue/title.png` | 白抜きの極太セリフ体 |
| ch1/cansat | `public/assets/ch1/cansat.png` | SVG の缶とパラシュート |
| ch2/islands | `public/assets/ch2/islands.png` | SVG の島とデバイス（全面） |
| ch4/traveler | `public/assets/ch4/traveler.png` | 黄色いマントの旅人（点字アートの元絵にもなる） |
| ch6/traveler | `public/assets/ch6/traveler.png` | 青いマントの旅人（3D 板ポリ） |
| ch7/person | `public/assets/ch7/person.png` | 人影（3D 板ポリ） |
| epilogue/bg | `public/assets/epilogue/bg.png` | 赤ベタ＋破れ紙 |

人物の画像は背景透過、縦横比 5:8 が合う。

## 作品リンクを埋める

`src/data/projects.ts` で `repo: null` の作品は「PRIVATE / COMING SOON」と表示される。公開したら URL を入れるだけで GITHUB ボタンになる。
