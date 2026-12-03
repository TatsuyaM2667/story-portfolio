/**
 * スクロールのマスタータイムラインが書き込み、3D 側が毎フレーム読むだけの共有状態。
 * React の state を通さないので、スクロール中に再レンダーが起きない。
 */
export const S = {
  cam: { x: 0, y: 3, z: 9, tx: 0, ty: 3, tz: 0, fov: 40, roll: 0 },
  fog: { near: 18, far: 40 },
  style: 1, // 陰の描き方 0 = 銅版画の斜線, 1 = 網点
  floor: 0, // 床を出すか 0..1
  spin: 0, // コアの公転・小物の回転（ラジアン）
  pop: 0, // コアから粒が飛び散る 0..1
  reach: 0, // 手が ESP32 へ伸びる 0..1
  speed: 0, // データの流れの速さ
  boot: 0, // CRT の起動ログ 0..1
  tile: 0, // ウィンドウが並ぶ 0..1
  gather: 0, // 人が集まる 0..1
  wire: 0, // 基板の配線が伸びる 0..1
  pulse: 0, // 配線を走る信号の速さ
  shake: 0, // 手ぶれ
  glitch: 0, // 横にずれる帯（画面全体の後処理）
  rgb: 0, // 色ずれ
  pixel: 1, // モザイクの大きさ(px)。1 で無効
};

export const COLORS = {
  ink: '#0b0b0d',
  paper: '#f3efe6',
  red: '#d4121e',
  yellow: '#e0a526',
  ame: '#3aa7e8',
} as const;

/** 3D の各舞台の位置（z 方向に 70 ずつ離し、霧で隣の舞台を隠す） */
export const STAGE = {
  core: 0,
  cansat: -70,
  esp32: -140,
  kernel: -210,
  stream: -300,
  crt: -380,
  windows: -450,
  gather: -520,
  pcb: -600,
} as const;

/** Ame Linux の起動ログ（CRT の画面に出す） */
export const BOOT = [
  '[    0.000000] Linux version 6.x-ame (clang) #1 SMP PREEMPT_DYNAMIC',
  '[    0.412071] sched: BORE scheduler enabled',
  '[    0.913552] limine: handing off to kernel',
  '[    1.096233] Run /sbin/init as init process',
  '[  OK  ] ame-init  (PID 1, written in Zig)',
  '[  OK  ] Mounted Alpine-based rootfs',
  '[  OK  ] Started ame-setup (TUI installer)',
  '',
  'ame login: tatsuya',
  '$ uname -sr',
  'Linux 6.x-ame',
  '$ _',
];
