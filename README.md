# TATSUYA — 漫画風 3D スクロール・ポートフォリオ

ハードウェアから自作 OS・コンポジタまで、金属から窓へ層を一つずつ登っていく。Blender 製の 3D（布シミュレーションの人物・デジタルな小道具）を網点と銅版画風に描き、MV のような場面転換・色面・キネティックタイポで見せる、スクロールで進むポートフォリオ（全 10 場面＋クレジット、最後に通常ページの作品一覧）。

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

画面に固定した WebGL キャンバス 1 枚を、スクロール 1 本のマスタータイムライン（GSAP ScrollTrigger）で動かす。
場面の流れは `docs/STORYBOARD.md`。

```
src/
  Experience.tsx          12 場面のタイムラインと、重ねる文字・作品カード・墨や雲の演出
  world/state.ts          タイムラインが書き、3D が毎フレーム読む共有状態（カメラ・背景色・霧・崩落など）
  world/World.tsx         Blender 製モデルを並べた 3D の舞台とカメラ
  three/ComicPass.ts      銅版画風の後処理（深度・法線の輪郭線 ＋ 明るさで重なる斜線ハッチング ＋ 差し色）
  data/projects.ts        作品データ（唯一の参照元。URL 未確定は repo: null）
blender/
  build_assets.py         柱・アーチ・階段・神殿と扉・祭壇と碑・CanSat・太陽・ESP32・崩れる柱 → public/models/world.glb
  build_figures.py        マントの人物 5 ポーズ（布シミュレーション）と寄りの手 → public/models/figures.glb
  preview*.py             書き出したモデルを Blender で並べて確認用に描画する
public/draco/             Draco 圧縮モデルのデコーダ（three 付属のもの）
```

モデルを作り直すとき（Blender 5.x。人物は布の計算で 2 分ほどかかる）:

```sh
blender -b --python blender/build_assets.py
blender -b --python blender/build_figures.py
```

## 作品リンクを埋める

`src/data/projects.ts` で `repo: null` の作品は「PRIVATE / COMING SOON」と表示される。公開したら URL を入れるだけで GITHUB ボタンになる。
