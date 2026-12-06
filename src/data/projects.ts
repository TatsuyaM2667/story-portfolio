export type Project = {
  id: string;
  chapter: number;
  title: string;
  summary: string; // 1–2 lines, English
  tags: string[];
  repo: string | null; // GitHub URL。未確定は null（推測で作らない）
  status: "released" | "wip" | "planned";
};

export const GITHUB_PROFILE = "https://github.com/TatsuyaM2667";

export const projects: Project[] = [
  {
    id: "cansat",
    chapter: 3,
    title: "CanSatCord",
    summary:
      "The code flown at the CanSat national finals: a LoRa32 inside the can, talking to the ground.",
    tags: ["C++", "LoRa", "ESP32"],
    repo: "https://github.com/TatsuyaM2667/CanSatCord-LoRa32ChatSystem",
    status: "released",
  },
  {
    id: "esp32-i2c",
    chapter: 2,
    title: "ESP32 I²C Logger",
    summary:
      "BME280 and GPS read over I²C (GPIO21 SDA / GPIO22 SCL) and pushed into a spreadsheet.",
    tags: ["C++", "ESP32", "I²C"],
    repo: "https://github.com/TatsuyaM2667/ESP32_I2C_SpreadSheet",
    status: "released",
  },
  {
    id: "esp32-ai-server",
    chapter: 4,
    title: "ESP32 AI Server",
    summary:
      "Research on a distributed AI server built from three ESP32s. Rust, three tiers.",
    tags: ["Rust", "ESP32", "Edge"],
    repo: null,
    status: "wip",
  },
  {
    id: "lora-rc-car",
    chapter: 4,
    title: "LoRa RC Car",
    summary:
      "A radio-controlled car on an E220 LoRa module and a XIAO ESP32S3.",
    tags: ["LoRa", "ESP32"],
    repo: null,
    status: "wip",
  },
  {
    id: "ttgo-rf-toolkit",
    chapter: 4,
    title: "RF Toolkit",
    summary: "A TTGO LoRa32 tool that scans WiFi, BLE and LoRa.",
    tags: ["LoRa", "WiFi", "BLE"],
    repo: null,
    status: "wip",
  },
  {
    id: "lfs",
    chapter: 6,
    title: "Linux From Scratch",
    summary:
      "LFS 13.0-systemd, built on a disk image all the way to a working boot.",
    tags: ["Linux", "LFS"],
    repo: null,
    status: "released",
  },
  {
    id: "terminal-pixel-animation",
    chapter: 7,
    title: "terminal-pixel-animation",
    summary:
      "Pixels to Braille (Odin) and half-blocks (Zig) in the terminal, and the same renderer in the browser through WebAssembly and React hooks.",
    tags: ["Odin", "Zig", "Wasm", "React"],
    repo: "https://github.com/TatsuyaM2667/terminal-pixel-animation",
    status: "released",
  },
  {
    id: "music-tui-bsd",
    chapter: 8,
    title: "music-tui (BSD)",
    summary:
      "A terminal music player that plays MVs as text, ported to FreeBSD. Rust, Odin and Zig.",
    tags: ["Rust", "FreeBSD", "TUI"],
    repo: "https://github.com/TatsuyaM2667/music-tui-bsd",
    status: "released",
  },
  {
    id: "chimera-river",
    chapter: 8,
    title: "Chimera River dotfiles",
    summary:
      "My daily environment: Chimera Linux, the River tiling compositor, foot and fuzzel.",
    tags: ["Chimera", "River"],
    repo: "https://github.com/TatsuyaM2667/chimera-river-dotfile",
    status: "released",
  },
  {
    id: "jockey-road",
    chapter: 9,
    title: "Jockey Road",
    summary:
      "A 3D horse-racing game in the browser: WebGPU rendering, race physics in Rust compiled to WebAssembly.",
    tags: ["WebGPU", "Wasm", "Rust"],
    repo: "https://github.com/TatsuyaM2667/jockey-road",
    status: "released",
  },
  {
    id: "47kokushi-wasm",
    chapter: 9,
    title: "47 Kokushi (Wasm)",
    summary:
      "A prefecture-unification strategy game: simulation in AssemblyScript to WebAssembly, a 3D Japan in TypeScript and three.js.",
    tags: ["TypeScript", "Wasm", "three.js"],
    repo: "https://github.com/TatsuyaM2667/47kokushi-wasm",
    status: "wip",
  },
  {
    id: "kasumi",
    chapter: 9,
    title: "Kasumi",
    summary:
      "A browser concept on a Firefox fork: it remembers, belongs to you, and bends to you.",
    tags: ["Browser", "Firefox"],
    repo: null,
    status: "planned",
  },
  {
    id: "seoritsu",
    chapter: 10,
    title: "SeoritsuOS",
    summary:
      "An animation-first glass desktop shell on River, written only in Zig, Odin, C and WebAssembly — for Chimera Linux.",
    tags: ["Zig", "Odin", "Wayland"],
    repo: "https://github.com/TatsuyaM2667/SeoritsuOS",
    status: "wip",
  },
  {
    id: "kuraokami",
    chapter: 10,
    title: "kuraokami",
    summary:
      "A tiny, fast, power-friendly GPU terminal emulator, entirely in Odin (SDL3 + OpenGL). 0% CPU when idle.",
    tags: ["Odin", "OpenGL", "Terminal"],
    repo: "https://github.com/TatsuyaM2667/kuraokami",
    status: "wip",
  },
  {
    id: "wonderland",
    chapter: 10,
    title: "WonderLand",
    summary:
      "A Wayland compositor in Zig + wlroots (a river-classic fork, with SceneFX).",
    tags: ["Zig", "Wayland"],
    repo: null,
    status: "wip",
  },
];

export const byChapter = (n: number) => projects.filter((p) => p.chapter === n);
