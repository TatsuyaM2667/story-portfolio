# TATSUYA — 漫画風 3D スクロール・ポートフォリオ

雨の日の CanSat から自作 OS まで。白黒インク＋赤の差し色の、縦スクロールで読むコミック型ポートフォリオ。

## 開発

```sh
bun install          # musl 環境（Chimera / Alpine など）では: bun install --libc musl
bun run dev          # http://localhost:5173
bun run build        # → dist/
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

画面に固定した WebGL キャンバス 1 枚と、その上に重ねた紙のコラージュ（DOM）を、スクロール 1 本のマスタータイムライン（GSAP ScrollTrigger）で動かす。
場面の流れは `docs/STORYBOARD.md`。

```
src/
  Experience.tsx          15 場面のタイムラインと重ねる絵・文字・作品カード
  world/state.ts          タイムラインが書き、3D が毎フレーム読む共有状態（カメラ・背景色・霧・崩落など）
  world/World.tsx         Blender 製モデルを並べた 3D の舞台とカメラ
  three/ComicPass.ts      銅版画風の後処理（深度・法線の輪郭線 ＋ 明るさで重なる斜線ハッチング ＋ 差し色）
  three/Rain.tsx          水色の雨
  components/Art.tsx      画像生成 AI の絵の差し込み口（無ければ SVG の代わりの絵）
  data/projects.ts        作品データ（唯一の参照元。URL 未確定は repo: null）
blender/
  build_assets.py         柱・アーチ・階段・神殿・扉・祭壇・CanSat・太陽・ESP32・崩れる柱の破片を作り
                          public/models/world.glb に書き出す
  preview.py              world.glb を Blender で並べて確認用に描画する
```

3D モデルを作り直すとき:

```sh
blender -b --python blender/build_assets.py
```

## 絵の差し替え

人物などの絵は `docs/ASSET_PROMPTS.md` のプロンプトで画像生成 AI に作り、`public/assets/art/<ファイル名>.png` に置く。
置いたら dev サーバーを再起動する（ファイル一覧はビルド時に読むため）。無い間は SVG の代わりの絵が出る。

## 作品リンクを埋める

`src/data/projects.ts` で `repo: null` の作品は「PRIVATE / COMING SOON」と表示される。公開したら URL を入れるだけで GITHUB ボタンになる。
