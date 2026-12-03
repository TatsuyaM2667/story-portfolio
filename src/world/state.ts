/**
 * スクロールのマスタータイムラインが書き込み、3D 側が毎フレーム読むだけの共有状態。
 * React の state を通さないので、スクロール中に再レンダーが起きない。
 */
export const S = {
  cam: { x: 0, y: 2, z: 10, tx: 0, ty: 2, tz: 0, fov: 40, roll: 0 },
  bg: { r: 0.953, g: 0.937, b: 0.902 }, // 背景（遠景が溶ける色）。sRGB の 0..1
  fog: { near: 18, far: 40 },
  spin: 0, // CanSat / ESP32 の回転（ラジアン）
  reach: 0, // 手が ESP32 へ伸びる 0..1
  walk: 0, // 階段を上る 0..1
  boot: 0, // 中央の碑が起動する 0..1
  collapse: 0, // 柱の崩落 0..1
  door: 0, // 神殿の扉 0..1
  gather: 0, // 人が神殿へ集まる 0..1
};

export const COLORS = {
  ink: '#0b0b0d',
  paper: '#f3efe6',
  red: '#d4121e',
  yellow: '#e0a526',
  ame: '#3aa7e8',
} as const;

/** 3D の各舞台の位置（z 方向に 60 ずつ離し、霧で隣の舞台を隠す） */
export const STAGE = {
  cansat: 0,
  stairs: -60,
  esp32: -120,
  arches: -180,
  hall: -260,
  altar: -320,
  collapse: -440,
  temple: -520,
} as const;
