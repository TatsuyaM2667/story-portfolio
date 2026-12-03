export type Project = {
  id: string;
  chapter: number;
  title: string;
  summary: string; // 1–2 lines, English
  tags: string[];
  repo: string | null; // GitHub URL。未確定は null（推測で作らない）
  status: 'released' | 'wip' | 'planned';
};

export const GITHUB_PROFILE = 'https://github.com/TatsuyaM2667';

export const projects: Project[] = [
  { id: 'ame-build', chapter: 6, title: 'Ame Linux', summary: 'A Linux distribution of my own: Zig PID 1, booted by Limine. Runs on real hardware.', tags: ['Zig', 'Linux', 'Kernel'], repo: 'https://github.com/TatsuyaM2667/ame-build', status: 'wip' },
  { id: 'nagiscript', chapter: 4, title: 'NagiScript', summary: 'A new language on LLVM, aiming at interop with C / Rust / Zig / Odin and a Wasm target.', tags: ['LLVM', 'Language', 'Wasm'], repo: 'https://github.com/TatsuyaM2667/nagiscript_lang', status: 'wip' },
  { id: 'terminal-pixel-animation', chapter: 4, title: 'terminal-pixel-animation', summary: 'A Rust library that turns pixel images into Braille and half-block terminal art.', tags: ['Rust', 'Odin', 'Zig', 'FFI'], repo: null, status: 'released' },
  { id: 'wonderland', chapter: 5, title: 'WonderLand', summary: 'A Wayland compositor in Zig + wlroots (a river-classic fork, with SceneFX).', tags: ['Zig', 'Wayland'], repo: null, status: 'wip' },
  { id: 'wonderland-bg', chapter: 5, title: 'wonderland-bg', summary: 'A wallpaper daemon in Rust, running on layer-shell.', tags: ['Rust', 'Wayland'], repo: null, status: 'wip' },
  { id: 'esp32-ai-server', chapter: 2, title: 'ESP32 AI Server', summary: 'Research on a distributed AI server built from three ESP32s. Rust, three tiers.', tags: ['Rust', 'ESP32', 'Edge'], repo: null, status: 'wip' },
  { id: 'lora-rc-car', chapter: 2, title: 'LoRa RC Car', summary: 'A radio-controlled car on an E220 LoRa module and a XIAO ESP32S3.', tags: ['LoRa', 'ESP32'], repo: null, status: 'wip' },
  { id: 'ttgo-rf-toolkit', chapter: 2, title: 'RF Toolkit', summary: 'A TTGO LoRa32 tool that scans WiFi, BLE and LoRa.', tags: ['LoRa', 'WiFi', 'BLE'], repo: null, status: 'wip' },
  { id: 'lfs', chapter: 3, title: 'Linux From Scratch', summary: 'LFS 13.0-systemd, built on a disk image all the way to a working boot.', tags: ['Linux', 'LFS'], repo: null, status: 'released' },
  { id: 'kasumi', chapter: 7, title: 'Kasumi', summary: 'A browser concept on a Firefox fork: it remembers, belongs to you, and bends to you.', tags: ['Browser', 'Firefox'], repo: null, status: 'planned' },
];

export const byChapter = (n: number) => projects.filter((p) => p.chapter === n);
