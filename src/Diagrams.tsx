/**
 * 場面に重ねる技術図版（すべて自作の SVG / HTML）。
 * 動きは Experience のタイムラインが data-* 属性を目印に付ける:
 *   data-draw  … 線を引く（pathLength=1 の stroke-dashoffset）
 *   data-type  … タイプライター
 *   data-pop   … 順に出す
 */
import { useMemo } from "react";
import { COLORS } from "./world/state";
import s from "./Diagrams.module.css";

const rng = (seed: number) => () =>
  (seed = (seed * 16807) % 2147483647) / 2147483647;
const cx = (...c: (string | false | undefined)[]) =>
  c.filter(Boolean).join(" ");

/** 言語・技術のロゴ（public/logos/。Simple Icons と各公式サイトより）。CSS mask で好きな色に塗る */
export function Logo({
  name,
  label,
  className,
}: {
  name: string;
  label: string;
  className?: string;
}) {
  const url = `url(/logos/${name.includes(".") ? name : `${name}.svg`})`;
  return (
    <i
      className={cx(s.logo, className)}
      role="img"
      aria-label={label}
      style={{ WebkitMaskImage: url, maskImage: url }}
    />
  );
}

/** 画面全体の配線（直角と 45° の曲がりだけで描く基板パターン） */
export function Circuit({
  className,
  seed = 7,
}: {
  className?: string;
  seed?: number;
}) {
  const paths = useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: 34 }, (_, i) => {
      const left = i % 2 === 0;
      let x = left ? -20 : 1620,
        y = 40 + r() * 820;
      const dir = left ? 1 : -1;
      let d = `M${x} ${y}`;
      for (let k = 0; k < 3; k++) {
        x += dir * (80 + r() * 260);
        d += ` L${x.toFixed(0)} ${y.toFixed(0)}`;
        const dy = (r() - 0.5) * 220;
        x += dir * Math.abs(dy);
        y += dy;
        d += ` L${x.toFixed(0)} ${y.toFixed(0)}`;
      }
      return { d, end: [x, y] as const };
    });
  }, [seed]);
  return (
    <svg
      className={cx(s.circuit, className)}
      viewBox="0 0 1600 900"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      {paths.map((p, i) => (
        <g key={i}>
          <path d={p.d} pathLength={1} data-draw />
          <circle cx={p.end[0]} cy={p.end[1]} r="7" data-pop />
        </g>
      ))}
    </svg>
  );
}

/** オシロスコープ（I²C のクロックとデータ） */
export function Scope({ className }: { className?: string }) {
  const clk = useMemo(() => {
    let d = "M0 40";
    for (let i = 0; i < 18; i++)
      d += ` H${i * 22 + 11} V10 H${i * 22 + 22} V40`;
    return d;
  }, []);
  const dat = useMemo(() => {
    const bits = [1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 1, 0, 1, 0, 0, 1, 0, 1];
    let d = "M0 100";
    bits.forEach((b, i) => {
      d += ` H${i * 22 + 4} L${i * 22 + 8} ${b ? 75 : 105} H${i * 22 + 22}`;
    });
    return d;
  }, []);
  return (
    <figure className={cx(s.panel, s.scope, className)} aria-hidden="true">
      <figcaption>
        <b>CH1 SCL</b>
        <b>CH2 SDA</b>
        <span>I²C · 400 kHz · 0x3C</span>
      </figcaption>
      <svg viewBox="0 0 400 120">
        <path
          className={s.grid}
          d="M0 30H400M0 60H400M0 90H400M80 0V120M160 0V120M240 0V120M320 0V120"
        />
        <path className={s.ch1} d={clk} pathLength={1} data-draw />
        <path className={s.ch2} d={dat} pathLength={1} data-draw />
      </svg>
    </figure>
  );
}

/** CanSat のテレメトリー（数値は data-count で回す） */
export function Telemetry({ className }: { className?: string }) {
  return (
    <figure className={cx(s.panel, s.telemetry, className)} aria-hidden="true">
      <dl>
        <div>
          <dt>ALT</dt>
          <dd>
            <b data-alt>0400</b> m
          </dd>
        </div>
        <div>
          <dt>VEL</dt>
          <dd>
            <b data-vel>-0.0</b> m/s
          </dd>
        </div>
        <div>
          <dt>TEMP</dt>
          <dd>
            <b>18.4</b> °C
          </dd>
        </div>
        <div>
          <dt>LINK</dt>
          <dd>
            <b>-87</b> dBm
          </dd>
        </div>
      </dl>
      <svg viewBox="0 0 300 90">
        <path className={s.grid} d="M0 22H300M0 45H300M0 68H300" />
        <path
          className={s.ch1}
          d="M0 6 C60 8 90 20 130 40 S210 80 300 86"
          pathLength={1}
          data-draw
        />
      </svg>
    </figure>
  );
}

/** LoRa の電波（チャープ）。上り 8 本 → 下り 2 本 → データ */
export function Chirp({ className }: { className?: string }) {
  const lines = useMemo(() => {
    const r = rng(11);
    const out: { d: string; k: string }[] = [];
    const W = 30;
    for (let i = 0; i < 18; i++) {
      const x = 10 + i * W;
      if (i < 8) out.push({ d: `M${x} 150 L${x + W} 20`, k: "pre" });
      else if (i < 10) out.push({ d: `M${x} 20 L${x + W} 150`, k: "sync" });
      else {
        const off = 0.15 + r() * 0.7,
          y = 150 - off * 130,
          xw = x + W * (1 - off);
        out.push({
          d: `M${x} ${y.toFixed(0)} L${xw.toFixed(0)} 20 M${xw.toFixed(0)} 150 L${x + W} ${y.toFixed(0)}`,
          k: "data",
        });
      }
    }
    return out;
  }, []);
  return (
    <figure className={cx(s.panel, s.chirp, className)} aria-hidden="true">
      <figcaption>
        <b>LoRa CSS</b>
        <span>SF7 · BW125 · 920.6 MHz</span>
      </figcaption>
      <svg viewBox="0 0 560 170">
        <path className={s.grid} d="M10 20H550M10 150H550" />
        {lines.map((l, i) => (
          <path key={i} className={s[l.k]} d={l.d} pathLength={1} data-draw />
        ))}
        <text x="10" y="166">
          PREAMBLE
        </text>
        <text x="250" y="166">
          SYNC
        </text>
        <text x="320" y="166">
          PAYLOAD
        </text>
      </svg>
    </figure>
  );
}

/** パケットの中身 */
export function Packet({ className }: { className?: string }) {
  const cells: [string, number, string][] = [
    ["PREAMBLE", 2, "ink"],
    ["SYNC", 1, "ame"],
    ["HEADER", 1.4, "paper"],
    ["PAYLOAD", 3.4, "yellow"],
    ["CRC", 1, "ink"],
  ];
  return (
    <figure className={cx(s.packet, className)} aria-hidden="true">
      <div className={s.cells}>
        {cells.map(([n, w, c]) => (
          <span key={n} className={s[c]} style={{ flexGrow: w }} data-pop>
            {n}
          </span>
        ))}
      </div>
      <code data-type>
        34 12 · 0A 80 · 7B 22 74 68 72 22 3A 31 2C 22 73 74 22 3A 39 30 7D · C4
        1F
      </code>
    </figure>
  );
}

/** CPU スケジューラのガントチャート */
export function Gantt({ className }: { className?: string }) {
  const rows = useMemo(() => {
    const r = rng(5);
    const cols = [COLORS.red, COLORS.yellow, COLORS.ame, COLORS.paper];
    return Array.from({ length: 4 }, () => {
      let x = 0;
      const bars = [];
      while (x < 92) {
        const w = 3 + r() * 14;
        bars.push({ x, w: Math.min(w, 100 - x), c: cols[Math.floor(r() * 4)] });
        x += w + r() * 3;
      }
      return bars;
    });
  }, []);
  return (
    <figure className={cx(s.panel, s.gantt, className)} aria-hidden="true">
      <figcaption>
        <b>sched: BORE</b>
        <span>burst-oriented response enhancer</span>
      </figcaption>
      {rows.map((bars, i) => (
        <div key={i} className={s.row}>
          <b>CPU{i}</b>
          <div>
            {bars.map((b, j) => (
              <i
                key={j}
                style={{ left: `${b.x}%`, width: `${b.w}%`, background: b.c }}
                data-bar
              />
            ))}
          </div>
        </div>
      ))}
    </figure>
  );
}

const SYSCALLS = [
  "read(3, buf, 4096) = 4096",
  "mmap(NULL, 8192, PROT_READ|PROT_WRITE) = 0x7f3a…",
  "clone3({flags=CLONE_VM}) = 1042",
  'execve("/sbin/ame-init") = 0',
  "epoll_wait(4, […], 64, -1) = 1",
  'write(1, "ok\\n", 3) = 3',
];

export function Syscalls({ className }: { className?: string }) {
  return (
    <ol className={cx(s.panel, s.list, className)} aria-hidden="true">
      {SYSCALLS.map((l) => (
        <li key={l} data-type>
          {l}
        </li>
      ))}
    </ol>
  );
}

const PKGS = [
  "binutils-2.45",
  "gcc-15.2.0",
  "linux-api-headers",
  "glibc-2.42",
  "libstdc++",
  "m4",
  "ncurses",
  "bash-5.3",
  "coreutils-9.7",
  "diffutils",
  "file",
  "findutils",
  "gawk",
  "grep",
  "gzip",
  "make",
  "patch",
  "sed",
  "tar",
  "xz",
  "gettext",
  "bison",
  "perl",
  "python-3.13",
  "texinfo",
  "util-linux",
  "systemd-257",
  "linux-6.16",
];

/** LFS のビルド。名前の列が上へ流れる */
export function Packages({ className }: { className?: string }) {
  return (
    <figure className={cx(s.panel, s.pkgs, className)} aria-hidden="true">
      <figcaption>
        <b>make -j$(nproc)</b>
        <span data-pct>0%</span>
      </figcaption>
      <div className={s.window}>
        <ol data-pkgs>
          {[...PKGS, ...PKGS].map((p, i) => (
            <li key={i}>
              <span>[{String((i % PKGS.length) + 1).padStart(2, "0")}]</span>{" "}
              {p}
            </li>
          ))}
        </ol>
      </div>
      <div className={s.bar}>
        <i data-pbar />
      </div>
    </figure>
  );
}

export const SNIPPETS = {
  zig: 'const std = @import("std");\n\npub fn main() !void {\n    comptime var n = 1;\n    std.debug.print("{d}\\n", .{n});\n}',
  odin: 'package main\n\nimport "core:fmt"\n\nmain :: proc() {\n    for i in 0..<3 do fmt.println(i)\n}',
  rust: 'fn main() {\n    let s = String::from("own");\n    let r = &s; // borrow\n    println!("{r}");\n}',
} as const;

export function Code({
  lang,
  className,
}: {
  lang: keyof typeof SNIPPETS;
  className?: string;
}) {
  return (
    <pre className={cx(s.code, className)} aria-hidden="true">
      <code data-type>{SNIPPETS[lang]}</code>
    </pre>
  );
}

/** terminal-pixel-animation の流れ: 同じ画素が、ターミナルとブラウザの両方へ */
export function Pipeline({ className }: { className?: string }) {
  return (
    <figure className={cx(s.pipeline, className)} aria-hidden="true">
      <div className={s.nodes}>
        <span data-pop>RGB PIXELS</span>
        <span data-pop>RESIZE · LETTERBOX</span>
        <span className={s.hl} data-pop>
          <Logo name="odin" label="Odin" />
          BRAILLE 2×4
        </span>
        <span className={s.hl} data-pop>
          <Logo name="zig" label="Zig" />
          HALF-BLOCK 1×2
        </span>
      </div>
      <div className={s.targets}>
        <span data-pop>TERMINAL · 24-bit ANSI</span>
        <span data-pop>
          <Logo name="webassembly" label="WebAssembly" />
          WASM
        </span>
        <span data-pop>
          <Logo name="react" label="React" />
          useBraille()
        </span>
      </div>
      <svg viewBox="0 0 1000 40" preserveAspectRatio="none">
        <path d="M0 20 H1000" pathLength={1} data-draw />
      </svg>
    </figure>
  );
}

/** 毎日つかう机の層（下から積む） */
export function Stack({ className }: { className?: string }) {
  const layers: [string, string, string][] = [
    ["SEORITSU", "desktop shell · Zig / Odin / C / Wasm", "red"],
    ["KURAOKAMI", "GPU terminal · Odin", "yellow"],
    ["RIVER", "Wayland compositor", "paper"],
    ["DINIT", "init · service manager", "ame"],
    ["MUSL", "libc · BSD userland", "paper"],
    ["LINUX 6.x", "clang · BORE scheduler", "ink"],
  ];
  return (
    <ol className={cx(s.stack, className)} aria-hidden="true">
      {layers.map(([n, d, c]) => (
        <li key={n} className={s[c]} data-layer>
          <b>{n}</b>
          <span>{d}</span>
        </li>
      ))}
    </ol>
  );
}

/** 流れ続ける 16 進ダンプ（CSS アニメーション） */
export function HexDump({ className }: { className?: string }) {
  const rows = useMemo(() => {
    const r = rng(3);
    return Array.from(
      { length: 40 },
      (_, i) =>
        `${(0x7f3a0000 + i * 16).toString(16)}  ${Array.from(
          { length: 8 },
          () =>
            Math.floor(r() * 65536)
              .toString(16)
              .padStart(4, "0"),
        ).join(" ")}`,
    );
  }, []);
  return (
    <div className={cx(s.hex, className)} aria-hidden="true">
      <div>
        {[...rows, ...rows].map((l, i) => (
          <p key={i}>{l}</p>
        ))}
      </div>
    </div>
  );
}

/** 斜めに流れる文字の帯 */
export function Ticker({
  text,
  className,
  reverse,
}: {
  text: string;
  className?: string;
  reverse?: boolean;
}) {
  const line = Array.from({ length: 6 }, () => text).join("   /   ");
  return (
    <div
      className={cx(s.ticker, reverse && s.reverse, className)}
      aria-hidden="true"
    >
      <p>
        <span>{line}</span>
        <span>{line}</span>
      </p>
    </div>
  );
}

/** ひとつのことだけをする、小さなコマンドたち */
export const TOOLS: [string, string][] = [
  ["amaterasu", "brightness"],
  ["ame-iwato", "lock the screen"],
  ["ame-clip", "clipboard"],
  ["ame-uzume", "volume · Odin"],
  ["ame-weather", "weather · text / JSON"],
  ["ame-rec", "record the screen"],
  ["ame-yatagarasu", "fetch a URL"],
  ["ame-hamon", "audio spectrum · Odin"],
  ["ame-tajikara", "power profile"],
  ["ame-lyrics", "synced lyrics"],
  ["ame-keyring", "secret service"],
  ["ame-config", "check a config"],
];

export function Tools({ className }: { className?: string }) {
  return (
    <figure className={cx(s.tools, className)} aria-hidden="true">
      <code className={s.pipe} data-type>
        $ ame-weather --json | jq -r .temp | xargs printf "%s °C\n"
      </code>
      <ul>
        {TOOLS.map(([n, d]) => (
          <li key={n} data-pop>
            <b>{n}</b>
            <span>{d}</span>
          </li>
        ))}
      </ul>
    </figure>
  );
}

/** CHERI のケイパビリティ（境界と権限を持ったポインタ） */
export function Cheri({ className }: { className?: string }) {
  const fields: [string, number, string][] = [
    ["TAG", 0.6, "red"],
    ["PERMS", 1.6, "yellow"],
    ["OTYPE", 1, "paper"],
    ["BOUNDS", 2.4, "ame"],
    ["ADDRESS · 64", 4, "paper"],
  ];
  return (
    <figure className={cx(s.panel, s.cheri, className)} aria-hidden="true">
      <figcaption>
        <Logo name="arm" label="Arm" className={s.armLogo} />
        <b>CHERI CAPABILITY</b>
        <span>128 bits + 1 tag · Morello</span>
      </figcaption>
      <div className={s.cells}>
        {fields.map(([n, w, c]) => (
          <span key={n} className={s[c]} style={{ flexGrow: w }} data-pop>
            {n}
          </span>
        ))}
      </div>
      <div className={s.mem}>
        <i className={s.region} data-pop>
          <em>base</em>
          <em>top</em>
        </i>
        <i className={s.ptr} data-pop />
        <i className={s.oob} data-pop>
          out of bounds → trap
        </i>
      </div>
    </figure>
  );
}

/** モノリシックとマイクロカーネル */
export function Kernels({ className }: { className?: string }) {
  const svc = ["FS", "DRIVERS", "NET", "VM"];
  return (
    <figure className={cx(s.panel, s.kernels, className)} aria-hidden="true">
      <div>
        <figcaption>
          <b>MONOLITHIC</b>
        </figcaption>
        <div className={s.kSpace}>user space</div>
        <div className={s.kBig} data-pop>
          {[...svc, "IPC", "SCHED"].map((x) => (
            <span key={x}>{x}</span>
          ))}
        </div>
      </div>
      <div>
        <figcaption>
          <b>MICROKERNEL</b>
        </figcaption>
        <div className={s.kServers}>
          {svc.map((x) => (
            <span key={x} data-pop>
              {x}
            </span>
          ))}
        </div>
        <div className={s.kSmall} data-pop>
          <span>IPC</span>
          <span>SCHED</span>
        </div>
      </div>
    </figure>
  );
}

/** 学びの道のり */
export function Path({ className }: { className?: string }) {
  const steps: [string, string][] = [
    ["Hosei Daini High School", "a partner school of the University of Essex"],
    ["SAK University", "Computer Science"],
    ["United Kingdom", "CHERI C · Arm · microkernels"],
  ];
  return (
    <ol className={cx(s.path, className)} aria-hidden="true">
      {steps.map(([a, b], i) => (
        <li key={a} data-pop>
          <i>{String(i + 1).padStart(2, "0")}</i>
          <b>{a}</b>
          <span>{b}</span>
        </li>
      ))}
    </ol>
  );
}

/** ESP32 3 台の分散サーバー。ESP-NOW の上を小さなパケットが回り続ける（SVG の animateMotion） */
export function Mesh({ className }: { className?: string }) {
  const nodes: [string, string, number, number, string][] = [
    ["BROWSER", "client", 70, 70, "paper"],
    ["WEB TIER", "ESP32 · HTTP", 330, 70, "yellow"],
    ["DB TIER", "ESP32 · storage", 590, 190, "ame"],
    ["AP TIER", "ESP32 · Wi-Fi AP", 330, 300, "red"],
  ];
  const edges: [string, string, string][] = [
    ["e0", "M130 70 H270", "HTTP"],
    ["e1", "M390 80 L530 180", "ESP-NOW"],
    ["e2", "M530 200 L390 290", "ESP-NOW"],
    ["e3", "M330 270 V100", "ESP-NOW"],
  ];
  return (
    <figure className={cx(s.panel, s.mesh, className)} aria-hidden="true">
      <figcaption>
        <b>EDGE CLUSTER</b>
        <span>3 × ESP32 · ESP-NOW · Rust</span>
      </figcaption>
      <svg viewBox="0 0 680 350">
        {edges.map(([id, d, label], i) => (
          <g key={id}>
            <path
              id={`mesh-${id}`}
              d={d}
              className={s.edge}
              pathLength={1}
              data-draw
            />
            <text
              className={s.edgeLabel}
              x={i === 0 ? 170 : i === 1 ? 470 : i === 2 ? 470 : 340}
              y={i === 0 ? 60 : i === 1 ? 120 : i === 2 ? 270 : 190}
            >
              {label}
            </text>
            {[0, 0.8].map((b) => (
              <circle key={b} r="6" className={s.packet0}>
                <animateMotion
                  dur="1.6s"
                  begin={`${b + i * 0.2}s`}
                  repeatCount="indefinite"
                >
                  <mpath href={`#mesh-${id}`} />
                </animateMotion>
              </circle>
            ))}
          </g>
        ))}
        {nodes.map(([n, d, x, y, c]) => (
          <g key={n} data-pop>
            <rect
              x={x - 60}
              y={y - 28}
              width="120"
              height="56"
              className={s[`n_${c}`]}
            />
            <text x={x} y={y - 3} textAnchor="middle" className={s.nodeName}>
              {n}
            </text>
            <text x={x} y={y + 15} textAnchor="middle" className={s.nodeSub}>
              {d}
            </text>
          </g>
        ))}
      </svg>
    </figure>
  );
}

/* 点字（U+2800）で 1 コマを描く。1 文字 = 横 2 × 縦 4 の点。terminal-pixel-animation と同じ考え方 */
const DOT = [
  [0x01, 0x08],
  [0x02, 0x10],
  [0x04, 0x20],
  [0x40, 0x80],
]; // [行][列] → ビット
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(
  (v) => (v + 0.5) / 16,
);

/** 回る縞の球と、傾いた輪。t は回転角（ラジアン） */
export function braille(t: number, cols = 64, rows = 18): string {
  const W = cols * 2,
    H = rows * 4,
    R = 0.66;
  const L = [-0.45, -0.55, 0.7];
  const lit = (x: number, y: number) => {
    const u = (x - W / 2) / (H / 2),
      v = (y - H / 2) / (H / 2);
    const tv = v + u * 0.22; // 輪の傾き
    const e = Math.hypot(u / 1.25, tv / 0.3);
    const inSphere = u * u + v * v < R * R;
    if (Math.abs(e - 1) < 0.07 && (tv > 0 || !inSphere)) {
      return (
        ((Math.atan2(tv / 0.3, u / 1.25) / (Math.PI * 2)) * 24 + t * 2) % 1 <
        0.6
      ); // 破線の輪が回る
    }
    if (!inSphere) return false;
    const z = Math.sqrt(R * R - u * u - v * v);
    const nx = u / R,
      ny = v / R,
      nz = z / R;
    const lon = Math.atan2(
      nx * Math.cos(t) + nz * Math.sin(t),
      nz * Math.cos(t) - nx * Math.sin(t),
    );
    const band =
      (Math.floor((lon / Math.PI) * 4 + 8) + Math.floor(ny * 4 + 4)) % 2;
    const l =
      Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]) * (band ? 1 : 0.45) + 0.08;
    return l > BAYER[(y % 4) * 4 + (x % 4)];
  };
  const out: string[] = [];
  for (let r = 0; r < rows; r++) {
    let line = "";
    for (let c = 0; c < cols; c++) {
      let bits = 0;
      for (let dy = 0; dy < 4; dy++)
        for (let dx = 0; dx < 2; dx++)
          if (lit(c * 2 + dx, r * 4 + dy)) bits |= DOT[dy][dx];
      line += String.fromCharCode(0x2800 + bits);
    }
    out.push(line);
  }
  return out.join("\n");
}

/** kuraokami の窓の中で music-tui が MV を流している */
export function Term({ className }: { className?: string }) {
  return (
    <figure className={cx(s.term, className)} aria-hidden="true">
      <div className={s.termBar}>
        <i />
        <i />
        <i />
        <span>kuraokami — music-tui --mv</span>
      </div>
      <code className={s.termCmd} data-type>
        $ music-tui --mv ~/music/core.mp4
      </code>
      <pre data-braille>{braille(0)}</pre>
      <div className={s.termNow}>
        <span>▶ core.mp4 · braille 2×4 · 24-bit · 0% idle</span>
        <span className={s.termProg}>
          <i data-tprog />
        </span>
      </div>
      <code className={s.termCmd} data-type>
        » every frame, drawn as text
      </code>
    </figure>
  );
}
