export type Project = {
  id: string;
  chapter: number;
  title: string;
  summary: string; // 1〜2行（日本語）
  tags: string[];
  repo: string | null; // GitHub URL。未確定は null（推測で作らない）
  status: 'released' | 'wip' | 'planned';
};

export const GITHUB_PROFILE = 'https://github.com/TatsuyaM2667';

export const projects: Project[] = [
  { id: 'ame-build', chapter: 6, title: 'Ame Linux', summary: 'Zig製PID1とLimineで動く自作Linuxディストリビューション。実機起動済み。', tags: ['Zig', 'Linux', 'Kernel'], repo: 'https://github.com/TatsuyaM2667/ame-build', status: 'wip' },
  { id: 'nagiscript', chapter: 4, title: 'NagiScript', summary: 'LLVMベースの新言語。C/Rust/Zig/Odin相互運用とWasm連携を目指す。', tags: ['LLVM', 'Language', 'Wasm'], repo: 'https://github.com/TatsuyaM2667/nagiscript_lang', status: 'wip' },
  { id: 'terminal-pixel-animation', chapter: 4, title: 'terminal-pixel-animation', summary: 'ピクセル画像をBraille/half-block文字に変換するRustライブラリ。', tags: ['Rust', 'Odin', 'Zig', 'FFI'], repo: null, status: 'released' },
  { id: 'wonderland', chapter: 5, title: 'WonderLand', summary: 'Zig+wlrootsで作るWaylandコンポジタ（river-classicフォーク、SceneFX）。', tags: ['Zig', 'Wayland'], repo: null, status: 'wip' },
  { id: 'wonderland-bg', chapter: 5, title: 'wonderland-bg', summary: 'layer-shellで動くRust製の壁紙デーモン。', tags: ['Rust', 'Wayland'], repo: null, status: 'wip' },
  { id: 'esp32-ai-server', chapter: 2, title: 'ESP32 AI Server', summary: 'ESP32×3で組む分散AIサーバーの研究。Rust、3層構成。', tags: ['Rust', 'ESP32', 'Edge'], repo: null, status: 'wip' },
  { id: 'lora-rc-car', chapter: 2, title: 'LoRa RC Car', summary: 'E220 LoRaモジュールとXiao ESP32S3で作るラジコン。', tags: ['LoRa', 'ESP32'], repo: null, status: 'wip' },
  { id: 'ttgo-rf-toolkit', chapter: 2, title: 'RF Toolkit', summary: 'TTGO LoRa32でWiFi/BLE/LoRaをスキャンするツール。', tags: ['LoRa', 'WiFi', 'BLE'], repo: null, status: 'wip' },
  { id: 'lfs', chapter: 3, title: 'Linux From Scratch', summary: 'LFS 13.0-systemdをディスクイメージ上で構築し、起動まで到達。', tags: ['Linux', 'LFS'], repo: null, status: 'released' },
  { id: 'kasumi', chapter: 7, title: 'Kasumi', summary: 'Firefoxフォークの新ブラウザ構想。記憶・所有・改造・追従が核。', tags: ['Browser', 'Firefox'], repo: null, status: 'planned' },
];

export const byChapter = (n: number) => projects.filter((p) => p.chapter === n);
