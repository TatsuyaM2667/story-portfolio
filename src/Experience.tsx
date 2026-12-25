import {
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { S, COLORS, STAGE } from "./world/state";
import { ProjectCard } from "./components/ProjectCard";
import { projects, GITHUB_PROFILE, type Project } from "./data/projects";
import { PORTRAIT, PORTRAIT_COLOR } from "./data/portrait";
import { CONTACTS } from "./data/contact";
import { scrollToEl, scrollToY } from "./hooks/useLenis";
import { reducedMotion } from "./hooks/useReducedMotion";
import {
  Logo,
  Circuit,
  Scope,
  Telemetry,
  Chirp,
  Packet,
  Gantt,
  Syscalls,
  Packages,
  Code,
  Pipeline,
  Stack,
  HexDump,
  Ticker,
  Tools,
  Cheri,
  Kernels,
  Path,
  Mesh,
  Term,
  braille,
} from "./Diagrams";
import s from "./Experience.module.css";

const World = lazy(() => import("./world/World"));

const SCENES = 47.2; // タイムラインの長さ（単位）
const VH_PER_UNIT = 170;
/** 自動スクロールの速さ: 1 単位を何秒で見せるか。総集編の切り返し（0.12 単位）が約 0.5 秒になり、全体で約 3 分 */
const SEC_PER_UNIT = 4.2;
/**
 * 読ませる止まり場所: [タイムライン上の時刻, 止まる長さ（単位）]。
 * 説明が出そろった瞬間で、スクロールしても場面が進まない区間を作る。
 * 演出の時刻は動かさず、スクロール量 → 時刻の対応だけを平らにする。
 */
const HOLDS: [number, number][] = [
  [2.3, 0.25], // CORE
  [5.75, 0.5], // WHOAMI
  [10.35, 0.5], // CIRCUIT
  [13.5, 0.5], // HARDWARE
  [15.85, 0.5], // RADIO
  [18.6, 0.5], // EDGE
  [21.4, 0.5], // KERNEL
  [23.75, 0.5], // SOURCE
  [25.3, 0.25], // LANGUAGE（一覧）
  [26.12, 0.35],
  [26.87, 0.35],
  [27.62, 0.35],
  [28.85, 0.4],
  [31.95, 0.4], // UNIX
  [34.1, 0.4], // WEB
  [37.2, 0.4], // DESKTOP
  [39.6, 0.5], // TERMINAL
  [42.85, 0.5], // FUTURE
  [45.15, 0.3], // RECAP
];
/** スクロールの長さ（単位）= 演出 + 止まり場所 */
const UNITS = SCENES + HOLDS.reduce((a, [, d]) => a + d, 0);
/** タイムライン上の時刻 → スクロール量（単位） */
const unitsAt = (t: number) =>
  t + HOLDS.reduce((a, [h, d]) => a + (h < t ? d : 0), 0);
/** 止まり場所の真ん中（スクロール量） */
const STOPS = HOLDS.map(([h, d]) => unitsAt(h) + d / 2);

const P = Object.fromEntries(projects.map((p) => [p.id, p]));
const C = COLORS;

/** カメラの立ち位置（場面と、最後の総集編の両方で使う） */
type Shot = typeof S.cam & { fog: [number, number] };
const SHOT: Record<string, Shot> = {
  core: {
    x: 4.5,
    y: 4.5,
    z: 10,
    tx: 0,
    ty: 3,
    tz: 0,
    fov: 40,
    roll: 0,
    fog: [30, 60],
  },
  edge: {
    x: -7,
    y: 9,
    z: STAGE.pcb + 9,
    tx: 0,
    ty: 0,
    tz: STAGE.pcb,
    fov: 45,
    roll: 0,
    fog: [14, 40],
  },
  pcb: {
    x: 0,
    y: 1.1,
    z: STAGE.pcb + 13,
    tx: 0,
    ty: 0,
    tz: STAGE.pcb,
    fov: 50,
    roll: 0,
    fog: [14, 40],
  },
  cansat: {
    x: 3.5,
    y: 1.8,
    z: -59.5,
    tx: -0.4,
    ty: 2.4,
    tz: -70,
    fov: 40,
    roll: 0,
    fog: [14, 34],
  },
  esp32: {
    x: 0.2,
    y: 2.7,
    z: -132.5,
    tx: 0.5,
    ty: 1.3,
    tz: -140,
    fov: 38,
    roll: 0,
    fog: [7, 16],
  },
  kernel: {
    x: 0,
    y: 1.6,
    z: -199,
    tx: 0,
    ty: 3.4,
    tz: -215,
    fov: 42,
    roll: 0,
    fog: [20, 40],
  },
  stream: {
    x: 0,
    y: 3,
    z: -292,
    tx: 0,
    ty: 3,
    tz: -340,
    fov: 55,
    roll: 0,
    fog: [20, 70],
  },
  crt: {
    x: 1.2,
    y: 3.1,
    z: -373,
    tx: 0,
    ty: 2.4,
    tz: -380,
    fov: 36,
    roll: 0,
    fog: [14, 30],
  },
  windows: {
    x: 0,
    y: 3.8,
    z: -436,
    tx: 0,
    ty: 3.4,
    tz: -450,
    fov: 46,
    roll: 0,
    fog: [20, 40],
  },
  gather: {
    x: 2.6,
    y: 2.4,
    z: -500,
    tx: 0,
    ty: 3,
    tz: -525,
    fov: 44,
    roll: 0,
    fog: [25, 50],
  },
  void: {
    x: 0,
    y: 3,
    z: 300,
    tx: 0,
    ty: 3,
    tz: 400,
    fov: 40,
    roll: 0,
    fog: [1, 2],
  },
};

/** INDEX の目次（図形も同じ数だけ出る） */
const TOC: [string, string][] = [
  ["02", "CIRCUIT"], ["03", "HARDWARE"], ["04", "RADIO"], ["05", "EDGE"], ["06", "KERNEL"], ["07", "SOURCE"],
  ["08", "LANGUAGE"], ["09", "UNIX"], ["10", "WEB"], ["11", "DESKTOP"], ["12", "TERMINAL"], ["13", "FUTURE"],
];

/** 上の黒帯に出す場面名（タイムラインの時刻 → 名前） */
const CHAPTERS: [number, string][] = [
  [0, "00 POST"],
  [1.45, "01 CORE"],
  [4.4, "— WHOAMI"],
  [6.6, "— INDEX"],
  [8.7, "02 CIRCUIT"],
  [11.32, "03 HARDWARE"],
  [14.15, "04 RADIO"],
  [16.75, "05 EDGE"],
  [19.35, "06 KERNEL"],
  [22.1, "07 SOURCE"],
  [24.7, "08 LANGUAGE"],
  [29.2, "09 UNIX"],
  [32.22, "10 WEB"],
  [34.85, "11 DESKTOP"],
  [37.6, "12 TERMINAL"],
  [40.2, "13 FUTURE"],
  [43.5, "— RECAP"],
  [45.4, "— CREDITS"],
];

const POST = [
  "TATSUYA-BIOS v1.0  (C) TATSUYA",
  "CPU   : 1 core, curious",
  "MEMORY TEST : ",
  "DETECTING DEVICES ... ESP32 / LoRa / CanSat",
  "LOADING KERNEL ... linux / freebsd",
  "USERLAND ... zig / odin / rust",
  "WEB ... react / typescript / bun / wasm",
  "SCROLL TO BOOT",
];

const LANGS = [
  {
    k: "zig",
    name: "Zig",
    tag: "No hidden control flow. comptime instead of macros.",
    jp: "隠れた制御フローがない言語。",
    bg: C.yellow,
  },
  {
    k: "odin",
    name: "Odin",
    tag: "Data-oriented. The joy of programming, kept simple.",
    jp: "データ指向。書く楽しさを、シンプルに。",
    bg: C.ame,
  },
  {
    k: "rust",
    name: "Rust",
    tag: "Memory safety without a garbage collector.",
    jp: "GC なしで、メモリ安全。",
    bg: C.red,
  },
] as const;

const BUILT_WITH: [string, string][] = [
  ["c", "C"],
  ["arduino", "Arduino"],
  ["espressif", "Espressif"],
  ["linux", "Linux"],
  ["archlinux", "Arch Linux"],
  ["freebsd", "FreeBSD"],
  ["zig", "Zig"],
  ["odin", "Odin"],
  ["rust", "Rust"],
  ["webassembly", "WebAssembly"],
  ["react", "React"],
  ["typescript", "TypeScript"],
  ["bun", "Bun"],
  ["threedotjs", "three.js"],
  ["wayland", "Wayland"],
  ["arm", "Arm"],
];

const RECAP: [keyof typeof SHOT, string, number, string][] = [
  ["core", C.paper, 1, "CORE"],
  ["pcb", C.ink, 1, "CIRCUIT"],
  ["cansat", C.paper, 1, "HARDWARE"],
  ["esp32", C.red, 0, "RADIO"],
  ["edge", C.ink, 1, "EDGE"],
  ["kernel", C.red, 1, "KERNEL"],
  ["stream", C.ink, 1, "SOURCE"],
  ["windows", C.paper, 1, "WEB"],
  ["crt", C.red, 0, "DESKTOP"],
  ["gather", C.ink, 1, "FUTURE"],
];

/* ---------- 形（決定的に生成） ---------- */

function rng(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

/** 中心から放射するくさび */
function burstPath(n = 14) {
  let d = "";
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2,
      a1 = a0 + (Math.PI / n) * (0.35 + (i % 3) * 0.2);
    d += `M500 500 L${500 + Math.cos(a0) * 900} ${500 + Math.sin(a0) * 900} L${500 + Math.cos(a1) * 900} ${500 + Math.sin(a1) * 900} Z `;
  }
  return d;
}

/** {n/k} の星形多角形 */
function starPath(n: number, k: number, r = 420) {
  const pts = Array.from({ length: n }, (_, i) => {
    const a = -Math.PI / 2 + (((i * k) % n) / n) * Math.PI * 2;
    return `${(500 + Math.cos(a) * r).toFixed(1)} ${(500 + Math.sin(a) * r).toFixed(1)}`;
  });
  return `M${pts.join(" L")} Z`;
}

function confetti(n = 26) {
  const r = rng(4);
  const cols = [C.red, C.yellow, C.ame, C.paper, C.ink];
  return Array.from({ length: n }, (_, i) => ({
    x: r() * 100,
    y: r() * 100,
    s: 1.5 + r() * 9,
    c: cols[i % cols.length],
  }));
}

const OSES = [
  {
    k: "archlinux",
    name: "Arch Linux",
    tag: "Assembled by hand. I learned what a system is made of.",
    jp: "自分で組んで、中身を知った。",
    bg: C.ame,
  },
  {
    k: "chimeralinux.png",
    name: "Chimera Linux",
    tag: "musl, dinit, a BSD userland. It could be smaller.",
    jp: "もっと小さくできると知った。",
    bg: C.paper,
  },
  {
    k: "freebsd",
    name: "FreeBSD",
    tag: "A whole system, kept in one tree.",
    jp: "ひとつの木で育つ、ひとつのシステム。",
    bg: C.red,
  },
] as const;

const GLYPHS = "01#%&$@<>/=+*ABCDEF";
const $ = (k: string) => `[data-slot="${k}"]`;

export function Experience() {
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const works = useRef<HTMLElement>(null);
  const driveRef = useRef<gsap.core.Timeline | null>(null);
  const [auto, setAuto] = useState(!reducedMotion); // 既定でオン。動きを減らす設定の人にはオフ
  const [nudge, setNudge] = useState(false);
  const [menu, setMenu] = useState(false);

  // 手でスクロールしていて止まったら「まだ続く」を出す。最後まで来たら出さない
  useEffect(() => {
    if (auto) return setNudge(false);
    let timer = 0;
    const check = () => {
      setNudge(false);
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        const el = track.current;
        if (!el) return;
        const end = el.offsetTop + el.offsetHeight - innerHeight;
        setNudge(window.scrollY > 40 && window.scrollY < end - 40);
      }, 1400);
    };
    check();
    addEventListener("scroll", check, { passive: true });
    return () => {
      clearTimeout(timer);
      removeEventListener("scroll", check);
    };
  }, [auto]);

  // エンドロールの終わりで止まっていたら、少し待って作品一覧・連絡先へ運ぶ（下に続くと気づかれにくいので）
  useEffect(() => {
    let timer = 0;
    const check = () => {
      const el = track.current;
      const to = works.current;
      if (!el || !to) return;
      const end = el.offsetTop + el.offsetHeight - innerHeight;
      const atEnd = Math.abs(window.scrollY - end) < 80;
      if (!atEnd) return clearTimeout(timer), (timer = 0);
      if (!timer) timer = window.setTimeout(() => scrollToEl(to), 2500);
    };
    check();
    addEventListener("scroll", check, { passive: true });
    return () => {
      clearTimeout(timer);
      removeEventListener("scroll", check);
    };
  }, []);

  // スクロール量（単位）⇔ 画面の位置
  const yAt = (u: number) => {
    const el = track.current;
    return el ? el.offsetTop + (u / UNITS) * (el.offsetHeight - innerHeight) : 0;
  };
  const unitsNow = () => {
    const el = track.current;
    return el
      ? ((window.scrollY - el.offsetTop) / (el.offsetHeight - innerHeight)) * UNITS
      : 0;
  };

  /** 次（前）の止まり場所まで、場面を流しながら運ぶ。最後の次は作品一覧 */
  const step = (dir: 1 | -1) => {
    const u = unitsNow();
    const to =
      dir > 0
        ? STOPS.find((v) => v > u + 0.05)
        : [...STOPS].reverse().find((v) => v < u - 0.05);
    if (to === undefined) {
      if (dir > 0 && works.current) scrollToEl(works.current);
      else if (dir < 0) scrollToY(0, 1.2);
      return;
    }
    scrollToY(yAt(to), Math.min(2.4, 0.7 + Math.abs(to - u) * 0.35));
  };

  /** 目次から飛ぶ: 即座に移動し、途中の場面を早送りで見せない */
  const jump = (t: number) => {
    setMenu(false);
    scrollToY(yAt(unitsAt(t) + 0.12));
    ScrollTrigger.update();
    driveRef.current?.scrollTrigger?.getTween()?.progress(1);
  };

  // Space / PageDown で次の止まり場所、Shift+Space / PageUp で前へ（作品一覧より上でだけ）
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = track.current;
      const t = e.target as HTMLElement;
      if (!el || t.closest("input, textarea, button, a, [contenteditable]")) return;
      if (window.scrollY > el.offsetTop + el.offsetHeight - innerHeight + 4) return;
      const next = (e.key === " " && !e.shiftKey) || e.key === "PageDown";
      const prev = (e.key === " " && e.shiftKey) || e.key === "PageUp";
      if (!next && !prev) return;
      e.preventDefault();
      step(next ? 1 : -1);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  });

  // 開発時の撮影用: タイムライン上の時刻 → 画面の位置
  if (import.meta.env.DEV)
    (window as unknown as { yAt: (t: number) => number }).yAt = (t) =>
      yAt(unitsAt(t));

  // 目次は Esc か外側のクリックで閉じる
  useEffect(() => {
    if (!menu) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !(e.target as HTMLElement).closest("[data-menu]"))
        setMenu(false);
    };
    addEventListener("keydown", close);
    addEventListener("pointerdown", close);
    return () => {
      removeEventListener("keydown", close);
      removeEventListener("pointerdown", close);
    };
  }, [menu]);

  // 自動スクロール（既定でオン）。ホイール・タッチ・キー操作で止まり、タイムラインの終わりで止まる
  useEffect(() => {
    const el = track.current;
    if (!auto || !el) return;
    const stop = () => setAuto(false);
    const end = el.offsetTop + el.offsetHeight - innerHeight;
    let y = window.scrollY >= end - 2 ? 0 : window.scrollY; // 終わりで押したら最初から
    let last = performance.now();
    let raf = requestAnimationFrame(function step(now) {
      const dt = Math.min(1, (now - last) / 1000); // 非表示タブから戻ったときに一気に飛ばない。重いコマでも速さは保つ
      last = now;
      if (Math.abs(window.scrollY - y) > innerHeight) y = window.scrollY; // 目次から飛んだら、そこから続ける
      y += ((innerHeight * VH_PER_UNIT) / 100 / SEC_PER_UNIT) * dt;
      scrollToY(Math.min(y, end));
      if (y >= end) return stop();
      raf = requestAnimationFrame(step);
    });
    const opts = { passive: true };
    addEventListener("wheel", stop, opts);
    addEventListener("touchstart", stop, opts);
    addEventListener("keydown", stop);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("wheel", stop);
      removeEventListener("touchstart", stop);
      removeEventListener("keydown", stop);
    };
  }, [auto]);
  const burst = useMemo(() => burstPath(), []);
  const star = useMemo(() => starPath(7, 3), []);
  const star2 = useMemo(() => starPath(7, 2, 330), []);
  const dots = useMemo(() => confetti(), []);

  useLayoutEffect(() => {
    const q = gsap.utils.selector(root);
    const one = (sel: string) => q(sel)[0] as HTMLElement | undefined;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { ease: "power2.inOut" },
        paused: true, // スクロールで直接は動かさない。下の drive が時刻を送る
      });

      /* ---- 道具 ---- */
      const cam = (
        t: number,
        d: number,
        v: Partial<typeof S.cam>,
        ease = "none",
      ) => tl.to(S.cam, { ...v, duration: d, ease }, t);
      const shot = (t: number, k: keyof typeof SHOT) => {
        const {
          fog: [near, far],
          ...c
        } = SHOT[k];
        tl.set(S.cam, c, t);
        tl.set(S.fog, { near, far }, t);
      };
      const val = (t: number, d: number, v: Partial<typeof S>, ease = "none") =>
        tl.to(S, { ...v, duration: d, ease }, t);
      const set = (t: number, v: Partial<typeof S>) => tl.set(S, v, t);
      const under = (t: number, hex: string, d = 0.02) =>
        tl.to(
          q("[data-under]"),
          { backgroundColor: hex, duration: d, ease: "none" },
          t,
        );
      const flash = (t: number, hex: string) =>
        tl.fromTo(
          q("[data-flash]"),
          { autoAlpha: 1, backgroundColor: hex },
          {
            autoAlpha: 0,
            duration: 0.12,
            ease: "power2.out",
            immediateRender: false,
          },
          t,
        );
      const show = (
        sel: string,
        t: number,
        d = 0.15,
        from: gsap.TweenVars = {},
      ) =>
        tl.fromTo(
          q(sel),
          { autoAlpha: 0, ...from },
          {
            autoAlpha: 1,
            x: 0,
            y: 0,
            xPercent: 0,
            yPercent: 0,
            scale: 1,
            rotate: 0,
            duration: d,
            ease: "power3.out",
          },
          t,
        );
      const hide = (
        sel: string,
        t: number,
        d = 0.08,
        to: gsap.TweenVars = {},
      ) =>
        tl.to(
          q(sel),
          { autoAlpha: 0, duration: d, ease: "power2.in", ...to },
          t,
        );
      /** 一文字ずつ叩きつける */
      const slam = (k: string, t: number, gap: number, until: number) => {
        show($(k), t, 0.01);
        tl.fromTo(
          q(`${$(k)} > *`),
          { autoAlpha: 0, scale: 2.4 },
          {
            autoAlpha: 1,
            scale: 1,
            duration: 0.05,
            stagger: gap,
            ease: "expo.out",
          },
          t,
        );
        hide($(k), until, 0.04);
      };
      /** 行ごとに下から覗かせる見出し（マスク） */
      const head = (k: string, t: number, until: number) => {
        show($(k), t, 0.01);
        tl.fromTo(
          q(`${$(k)} i`),
          { yPercent: 110 },
          { yPercent: 0, duration: 0.16, stagger: 0.07, ease: "expo.out" },
          t,
        );
        tl.to(
          q(`${$(k)} i`),
          { yPercent: -110, duration: 0.1, stagger: 0.04, ease: "expo.in" },
          until - 0.12,
        );
        hide($(k), until, 0.01);
      };
      /** 白黒反転の明滅 */
      const strobe = (t: number, n: number, gap = 0.03) => {
        for (let i = 0; i < n; i++)
          tl.set(q("[data-inv]"), { autoAlpha: i % 2 ? 0 : 1 }, t + i * gap);
        tl.set(q("[data-inv]"), { autoAlpha: 0 }, t + n * gap);
      };
      /** 画面全体の後処理を一瞬だけ強くする */
      const fx = (
        t: number,
        key: "glitch" | "rgb" | "pixel" | "shake",
        peak: number,
        d = 0.2,
      ) =>
        tl.fromTo(
          S,
          { [key]: peak },
          {
            [key]: key === "pixel" ? 1 : 0,
            duration: d,
            ease: "power2.out",
            immediateRender: false,
          },
          t,
        );
      /** 画角を一瞬狭めて戻す（ズームパンチ） */
      const punch = (t: number, fov: number) =>
        tl.fromTo(
          S.cam,
          { fov: fov * 0.7 },
          { fov, duration: 0.14, ease: "expo.out", immediateRender: false },
          t,
        );
      /** 上下から黒い扉が閉じて開く */
      const shutter = (t: number) => {
        tl.fromTo(
          q("[data-shut]"),
          { scaleY: 0 },
          {
            scaleY: 1,
            duration: 0.06,
            ease: "power3.in",
            immediateRender: false,
          },
          t,
        );
        tl.to(
          q("[data-shut]"),
          { scaleY: 0, duration: 0.07, ease: "power3.out" },
          t + 0.1,
        );
      };
      /** 斜めの帯が横切る */
      const wipe = (t: number, hex: string) => {
        tl.set(q("[data-wipe] i"), { backgroundColor: hex }, t);
        tl.fromTo(
          q("[data-wipe] i"),
          { xPercent: -130 },
          {
            xPercent: 0,
            duration: 0.06,
            stagger: 0.012,
            ease: "power2.in",
            immediateRender: false,
          },
          t,
        );
        tl.to(
          q("[data-wipe] i"),
          { xPercent: 130, duration: 0.07, stagger: 0.012, ease: "power2.out" },
          t + 0.12,
        );
      };
      /** 円が広がって画面を覆う */
      const iris = (t: number, hex: string) => {
        tl.fromTo(
          q("[data-iris]"),
          {
            autoAlpha: 1,
            backgroundColor: hex,
            clipPath: "circle(0% at 50% 50%)",
          },
          {
            clipPath: "circle(75% at 50% 50%)",
            duration: 0.1,
            ease: "power2.in",
            immediateRender: false,
          },
          t,
        );
        tl.set(q("[data-iris]"), { autoAlpha: 0 }, t + 0.12);
      };
      /** 被写界深度（ピント送り） */
      const focus = (t: number, d: number, px: number) =>
        tl.to(
          q("[data-canvas]"),
          { filter: `blur(${px}px)`, duration: d, ease: "power2.inOut" },
          t,
        );
      const draw = (sel: string, t: number, d: number, stagger = 0) =>
        tl.fromTo(
          q(sel),
          { strokeDashoffset: 1 },
          { strokeDashoffset: 0, duration: d, stagger, ease: "power1.inOut" },
          t,
        );
      const pop = (
        sel: string,
        t: number,
        stagger: gsap.StaggerVars | number = 0.05,
      ) =>
        tl.fromTo(
          q(sel),
          { autoAlpha: 0, scale: 0.6 },
          {
            autoAlpha: 1,
            scale: 1,
            duration: 0.06,
            stagger,
            ease: "back.out(2)",
          },
          t,
        );
      /** タイプライター */
      const type = (sel: string, t: number, d: number, gap = 0) => {
        q(sel).forEach((el: HTMLElement, i: number) => {
          const full = (el.dataset.full ??= el.textContent ?? "");
          el.textContent = "";
          const p = { n: 0 };
          tl.to(
            p,
            {
              n: 1,
              duration: d,
              ease: "none",
              onUpdate: () => {
                const k = Math.round(p.n * full.length);
                el.textContent =
                  full.slice(0, k) + (k > 0 && k < full.length ? "▌" : "");
              },
            },
            t + i * gap,
          );
        });
      };
      /** でたらめな記号から正しい文字に落ち着く */
      const scramble = (sel: string, t: number, d: number) => {
        q(sel).forEach((el: HTMLElement) => {
          const full = (el.dataset.full ??= el.textContent ?? "");
          const p = { n: 0 };
          tl.fromTo(
            p,
            { n: 0 },
            {
              n: 1,
              duration: d,
              ease: "none",
              immediateRender: false,
              onUpdate: () => {
                const k = p.n * full.length;
                el.textContent = [...full]
                  .map((ch, i) =>
                    i < k || ch === " "
                      ? ch
                      : GLYPHS[(Math.random() * GLYPHS.length) | 0],
                  )
                  .join("");
              },
            },
            t,
          );
        });
      };
      const count = (
        sel: string,
        t: number,
        d: number,
        from: number,
        to: number,
        fmt: (v: number) => string,
      ) => {
        const el = one(sel);
        const p = { v: from };
        tl.fromTo(
          p,
          { v: from },
          {
            v: to,
            duration: d,
            ease: "none",
            onUpdate: () => {
              if (el) el.textContent = fmt(p.v);
            },
          },
          t,
        );
      };

      // 初期状態
      gsap.set(q("[data-wipe] i"), { xPercent: -130 });
      gsap.set(q(`${$("os-rail")} li`), { attr: { "data-on": 0 } });
      gsap.set(q(`${$("menu")} li`), { attr: { "data-on": 0 } });
      Object.assign(S.cam, {
        x: 0,
        y: 3,
        z: 17,
        tx: 0,
        ty: 3,
        tz: 0,
        fov: 40,
        roll: 0,
      });
      Object.assign(S.fog, { near: 30, far: 60 });
      Object.assign(S, {
        style: 1,
        floor: 0,
        spin: 0,
        pop: 0,
        reach: 0,
        speed: 0,
        boot: 0,
        tile: 0,
        gather: 0,
        wire: 0,
        pulse: 0,
        shake: 0,
        glitch: 0,
        rgb: 0,
        pixel: 1,
      });

      /* ===== 00 POST — 黒地。起動の自己診断が流れ、名前が割れる ===== */
      tl.fromTo(
        q("[data-post] li"),
        { autoAlpha: 0 },
        { autoAlpha: 1, stagger: 0.06, duration: 0.01 },
        0.02,
      );
      count(
        "[data-mem]",
        0.1,
        0.35,
        0,
        16384,
        (v) => `${Math.round(v)}K${v >= 16383 ? " OK" : ""}`,
      );
      hide("[data-hint]", 0.05);
      fx(0.55, "glitch", 1, 0.3);
      tl.to(
        q("[data-logo-a]"),
        { xPercent: -16, duration: 0.6, ease: "power2.in" },
        0.6,
      );
      tl.to(
        q("[data-logo-b]"),
        { xPercent: 16, duration: 0.6, ease: "power2.in" },
        0.6,
      );
      tl.to(
        q("[data-logo]"),
        { scale: 1.7, autoAlpha: 0, duration: 0.45, ease: "power3.in" },
        0.85,
      );
      strobe(1.2, 6, 0.035);
      hide("[data-post]", 1.3);
      hide("[data-hex]", 1.3);
      flash(1.45, C.paper);
      under(1.45, C.paper);

      /* ===== 01 CORE — 回る黒い球、くさび、飛び散る粒 ===== */
      cam(
        1.45,
        2.9,
        { x: 4.5, y: 4.5, z: 10, tx: 0, ty: 3, tz: 0 },
        "power2.inOut",
      );
      val(1.45, 2.9, { spin: Math.PI * 2 });
      show($("burst"), 1.45, 0.2, { scale: 0.4 });
      tl.fromTo(
        q(`${$("burst")} svg`),
        { rotate: 0 },
        { rotate: 170, duration: 2.9, ease: "none" },
        1.45,
      );
      head("core-h", 1.6, 2.6);
      show($("core-sub"), 1.7, 0.05);
      type(`${$("core-sub")} span`, 1.72, 0.5);
      hide($("core-sub"), 2.6);
      val(2.6, 0.9, { pop: 1 }, "power2.out");
      punch(2.6, 40);
      fx(2.6, "shake", 1, 0.3);
      slam("slam-build", 2.75, 0.07, 3.2);
      strobe(3.2, 4);
      slam("slam-under", 3.32, 0.04, 3.78);
      show($("tickers"), 3.8, 0.05);
      tl.fromTo(
        q(`${$("tickers")} > *`),
        { xPercent: (i) => (i ? 60 : -60) },
        { xPercent: 0, duration: 0.5, ease: "none" },
        3.8,
      );
      hide($("tickers"), 4.3, 0.04);
      wipe(4.28, C.ame);
      under(4.36, C.ame);
      hide($("burst"), 4.36, 0.01);

      /* ===== WHOAMI — 水色の地。点字の肖像と、網点の写真 ===== */
      show($("who"), 4.4, 0.02);
      head("who-h", 4.42, 6.3);
      show($("who-term"), 4.45, 0.08, { y: 40 });
      type(`${$("who-term")} [data-type]`, 4.5, 0.12, 0.6);
      tl.fromTo(
        q("[data-portrait]"),
        { clipPath: "inset(0 0 100% 0)" },
        { clipPath: "inset(0 0 0% 0)", duration: 0.6, ease: "steps(42)" },
        4.65,
      );
      fx(4.65, "glitch", 1, 0.15);
      show($("who-photo"), 5.2, 0.06, { scale: 0.7, rotate: -6 });
      fx(5.2, "rgb", 1, 0.2);
      type(`${$("who-photo")} [data-type]`, 5.3, 0.1, 0.12);
      hide($("who"), 6.35, 0.06);
      flash(6.45, C.ame);

      /* ===== INDEX — 水色の地に、図形と目次 ===== */
      show($("menu"), 6.6, 0.02);
      // 目次の項目ごとに図形を 1 つ。出ている章の行を目次で反転させる
      TOC.forEach((_, i) => {
        const t0 = 6.7 + i * 0.15;
        tl.fromTo(
          q(`[data-shape="${i}"]`),
          { autoAlpha: 0, scale: 0.2, rotate: -90 },
          { autoAlpha: 1, scale: 1, rotate: 0, duration: 0.08, ease: "back.out(2)" },
          t0,
        );
        tl.set(q(`${$("menu")} li`), { attr: { "data-on": 0 } }, t0);
        tl.set(q(`${$("menu")} li`)[i], { attr: { "data-on": 1 } }, t0);
        if (i < TOC.length - 1)
          tl.to(q(`[data-shape="${i}"]`), { autoAlpha: 0, scale: 1.6, duration: 0.03 }, t0 + 0.12);
      });
      type(`${$("menu")} li`, 6.65, 0.06, 0.07);
      iris(8.58, C.ink);
      hide($("menu"), 8.68, 0.01);
      under(8.68, C.ink);

      /* ===== 02 CIRCUIT — 基板の上を低く飛ぶ。配線が伸び、信号が走る ===== */
      shot(8.7, "pcb");
      cam(8.7, 1.4, {
        x: 2.5,
        y: 2.2,
        z: STAGE.pcb + 5,
        tx: 0,
        ty: 0,
        tz: STAGE.pcb,
      });
      val(8.75, 1.2, { wire: 1 }, "power1.inOut");
      val(9.4, 1.0, { pulse: 1 });
      head("pcb-h", 8.82, 9.85);
      pop(`${$("pins")} > *`, 9.2, 0.06);
      show($("pins"), 9.2, 0.01);
      hide($("pins"), 10.1);
      show($("scope"), 9.45, 0.12, { x: 40 });
      draw(`${$("scope")} [data-draw]`, 9.5, 0.6);
      show($("pcb-box"), 9.9, 0.15, { y: 30 });
      fx(10.1, "rgb", 1, 0.25);
      cam(
        10.1,
        0.7,
        { x: 0, y: 24, z: STAGE.pcb + 0.5, roll: 0.6, fov: 46 },
        "power2.inOut",
      );
      show($("circuit"), 10.45, 0.02);
      draw(`${$("circuit")} [data-draw]`, 10.45, 0.4, 0.006);
      pop(`${$("circuit")} [data-pop]`, 10.75, 0.004);
      pop(`${$("tools")} > *`, 10.7, 0.08);
      show($("tools"), 10.7, 0.01);
      hide($("scope"), 11.1);
      hide($("pcb-box"), 11.15);
      hide($("tools"), 11.2);
      hide($("circuit"), 11.25);
      shutter(11.25);

      /* ===== 03 HARDWARE — 空き缶の衛星 ===== */
      flash(11.35, C.paper);
      under(11.35, C.paper);
      shot(11.35, "cansat");
      punch(11.35, 40);
      cam(11.35, 2.7, { x: 1.2, y: 1.1, z: -61.8, tx: -0.2, ty: 2.6 });
      show($("target"), 11.9, 0.15, { scale: 2 });
      head("hw-h", 11.95, 12.9);
      show($("telemetry"), 12, 0.12, { x: 40 });
      count("[data-alt]", 12.05, 1.8, 400, 0, (v) =>
        String(Math.round(v)).padStart(4, "0"),
      );
      count("[data-vel]", 12.05, 0.3, 0, -5.2, (v) => v.toFixed(1));
      draw(`${$("telemetry")} [data-draw]`, 12.05, 1.8);
      show($("hw-box"), 12.95, 0.15, { y: 30 });
      focus(12.95, 0.2, 5);
      focus(13.8, 0.15, 0);
      hide($("hw-box"), 14);
      hide($("target"), 14);
      hide($("telemetry"), 14);
      fx(14.05, "glitch", 1, 0.15);

      /* ===== 04 RADIO — 赤。手が ESP32 へ伸びる。電波と、パケットの中身 ===== */
      flash(14.15, C.red);
      under(14.15, C.red);
      set(14.15, { style: 0 });
      shot(14.15, "esp32");
      cam(14.15, 2.5, { x: -0.6, y: 2.2, z: -134 });
      val(14.2, 0.8, { reach: 1 }, "power2.out");
      head("radio-h", 14.25, 15);
      show($("waves"), 14.7, 0.2, { scale: 0.3 });
      show($("chirp"), 14.8, 0.12, { x: 40 });
      draw(`${$("chirp")} [data-draw]`, 14.85, 0.08, 0.03);
      show($("packet"), 15.2, 0.05);
      pop(`${$("packet")} [data-pop]`, 15.2, 0.05);
      type(`${$("packet")} [data-type]`, 15.35, 0.4);
      show($("radio-box"), 15.5, 0.15, { y: 30 });
      hide($("chirp"), 16.15);
      hide($("packet"), 16.15);
      hide($("radio-box"), 16.15);
      fx(16.2, "rgb", 1.2, 0.3);
      show($("split"), 16.2, 0.01);
      tl.fromTo(
        q(`${$("split")} > div`),
        { yPercent: (i) => (i % 2 ? -100 : 100) },
        { yPercent: 0, duration: 0.1, stagger: 0.05, ease: "expo.out" },
        16.22,
      );
      tl.to(
        q(`${$("split")} > div`),
        {
          yPercent: (i) => (i % 2 ? 100 : -100),
          duration: 0.08,
          stagger: 0.04,
          ease: "expo.in",
        },
        16.58,
      );
      hide($("split"), 16.72, 0.01);
      hide($("waves"), 16.7);

      /* ===== 05 EDGE — マイコン 3 台で組むサーバー。基板を真上から ===== */
      flash(16.75, C.ame);
      under(16.75, C.ink);
      set(16.75, { style: 1 });
      shot(16.75, "edge");
      cam(16.75, 2.5, { x: 7, y: 11, z: STAGE.pcb + 7, roll: 0.3 });
      val(16.75, 1.0, { pulse: 2.5 }, "power2.in");
      fx(16.8, "rgb", 1, 0.2);
      head("edge-h", 16.85, 17.75);
      show($("mesh"), 17.5, 0.1, { scale: 0.9 });
      draw(`${$("mesh")} [data-draw]`, 17.55, 0.35, 0.05);
      pop(`${$("mesh")} [data-pop]`, 17.55, 0.08);
      show($("edge-box"), 18.05, 0.15, { y: 30 });
      hide($("mesh"), 19.15);
      hide($("edge-box"), 19.15);
      fx(19.2, "glitch", 1, 0.15);

      /* ===== 06 KERNEL — 赤。七芒星の前で膝をつく影。中身を覗く ===== */
      flash(19.35, C.ink);
      under(19.35, C.red); // 間に EDGE（黒地）が入ったので、赤に戻す
      set(19.37, { style: 1 });
      shot(19.37, "kernel");
      cam(19.37, 2.6, { y: 2.2, z: -202.5 });
      show($("star"), 19.4, 0.2, { scale: 0.3, rotate: -60 });
      tl.fromTo(
        q(`${$("star")} svg`),
        { rotate: 0 },
        { rotate: -70, duration: 2.6, ease: "none" },
        19.37,
      );
      slam("slam-inside", 19.5, 0.06, 20);
      show($("tux"), 20.02, 0.01);
      punch(20.02, 42);
      strobe(20.04, 5, 0.04);
      hide($("tux"), 20.3, 0.02);
      show($("gantt"), 20.3, 0.12, { x: -40 });
      tl.fromTo(
        q("[data-bar]"),
        { scaleX: 0 },
        { scaleX: 1, duration: 0.08, stagger: 0.012, ease: "power2.out" },
        20.35,
      );
      show($("syscalls"), 20.5, 0.12, { x: 40 });
      type(`${$("syscalls")} [data-type]`, 20.55, 0.1, 0.12);
      show($("kernel-box"), 21, 0.15, { y: 30 });
      hide($("gantt"), 21.7);
      hide($("syscalls"), 21.7);
      hide($("kernel-box"), 21.8);
      hide($("star"), 21.9);
      shutter(21.95);

      /* ===== 07 SOURCE — 光の線のトンネル。ソースから一つずつ ===== */
      under(22.02, C.ink);
      shot(22.05, "stream");
      cam(22.05, 2.2, { z: -298, roll: 0.3 });
      val(22.05, 0.6, { speed: 1 }, "power2.in");
      show($("src-title"), 22.15, 0.05);
      scramble(`${$("src-title")} [data-scr]`, 22.15, 0.45);
      hide($("src-title"), 23.1);
      show($("pkgs"), 22.35, 0.12, { x: 40 });
      tl.fromTo(
        q("[data-pkgs]"),
        { yPercent: 0 },
        { yPercent: -50, duration: 1.8, ease: "none" },
        22.4,
      );
      tl.fromTo(
        q("[data-pbar]"),
        { scaleX: 0 },
        { scaleX: 1, duration: 1.8, ease: "none" },
        22.4,
      );
      count("[data-pct]", 22.4, 1.8, 0, 100, (v) => `${Math.round(v)}%`);
      count("[data-counter]", 22.4, 1.8, 0, 94, (v) =>
        String(Math.round(v)).padStart(3, "0"),
      );
      fx(23.12, "pixel", 28, 0.3);
      show($("src-box"), 23.2, 0.15, { y: 30 });
      hide($("src-box"), 24.25);
      hide($("pkgs"), 24.25);
      val(24.2, 0.45, { speed: 3 }, "power3.in"); // スピードランプ
      cam(24.2, 0.45, { fov: 85 }, "power3.in");
      fx(24.5, "rgb", 1.5, 0.15);
      flash(24.66, C.paper);

      /* ===== 08 LANGUAGE — まず「使用言語」と名乗ってから、言葉ごとに色が変わる ===== */
      under(24.7, C.ink, 0.01);
      shot(24.7, "void");
      head("lang-h", 24.72, 25.42);
      show($("lang-list"), 24.95, 0.02);
      type(`${$("lang-list")} span`, 24.95, 0.08, 0.1);
      hide($("lang-list"), 25.4, 0.02);
      fx(25.42, "glitch", 1, 0.1);
      cam(25.5, 0.01, { fov: 55, roll: 0 });
      val(25.5, 0.5, { speed: 0.3 });
      LANGS.forEach((l, i) => {
        const t0 = 25.5 + i * 0.75;
        under(t0, l.bg, 0.01);
        strobe(t0, 2, 0.02);
        show($(`lang-${l.k}`), t0, 0.01);
        tl.fromTo(
          q(`${$(`lang-${l.k}`)} [data-mark]`),
          { scale: 2.6, rotate: -12 },
          { scale: 1, rotate: 0, duration: 0.12, ease: "expo.out" },
          t0,
        );
        tl.fromTo(
          q(`${$(`lang-${l.k}`)} [data-ltext] > *`),
          { autoAlpha: 0, x: 60 },
          {
            autoAlpha: 1,
            x: 0,
            duration: 0.1,
            stagger: 0.04,
            ease: "power3.out",
          },
          t0 + 0.08,
        );
        type(`${$(`lang-${l.k}`)} [data-type]`, t0 + 0.16, 0.42);
        hide($(`lang-${l.k}`), t0 + 0.72, 0.02);
      });
      under(27.75, C.ink, 0.01);
      show($("kaleido"), 27.75, 0.01);
      tl.fromTo(
        q(`${$("kaleido")} > *`),
        { autoAlpha: 0, scale: 0 },
        {
          autoAlpha: 1,
          scale: 1,
          duration: 0.05,
          stagger: { each: 0.02, grid: [3, 3], from: "center" },
          ease: "back.out(2)",
        },
        27.75,
      );
      strobe(27.95, 4, 0.03);
      hide($("kaleido"), 28.12, 0.02);
      show($("pix-title"), 28.15, 0.02);
      scramble(`${$("pix-title")} [data-scr]`, 28.15, 0.3);
      show($("pipeline"), 28.2, 0.02);
      pop(`${$("pipeline")} [data-pop]`, 28.2, 0.05);
      draw(`${$("pipeline")} [data-draw]`, 28.2, 0.4);
      show($("lang-box"), 28.55, 0.15, { y: 30 });
      hide($("pix-title"), 29.1);
      hide($("pipeline"), 29.1);
      hide($("lang-box"), 29.1);

      /* ===== 09 UNIX — Arch → Chimera → FreeBSD。ひとつのことを、うまく ===== */
      flash(29.18, C.paper);
      set(29.2, { style: 1 });
      shot(29.2, "void");
      show($("os-rail"), 29.2, 0.01);
      OSES.forEach((o, i) => {
        const t0 = 29.2 + i * 0.42,
          sel = $(`os-${i}`);
        under(t0, o.bg, 0.01);
        if (i) fx(t0, "glitch", 0.8, 0.12);
        strobe(t0, 2, 0.02);
        tl.set(
          q(`${$("os-rail")} li:nth-child(${i + 1})`),
          { attr: { "data-on": 1 } },
          t0,
        );
        show(sel, t0, 0.01);
        tl.fromTo(
          q(`${sel} [data-mark]`),
          { scale: 2.2, rotate: 8 },
          { scale: 1, rotate: 0, duration: 0.1, ease: "expo.out" },
          t0,
        );
        tl.fromTo(
          q(`${sel} [data-ltext] > *`),
          { autoAlpha: 0, x: 60 },
          {
            autoAlpha: 1,
            x: 0,
            duration: 0.08,
            stagger: 0.04,
            ease: "power3.out",
          },
          t0 + 0.06,
        );
        hide(sel, t0 + 0.4, 0.02);
      });
      hide($("os-rail"), 30.45, 0.02);
      under(30.48, C.ink, 0.01);
      head("unix-h", 30.5, 31.35);
      show($("mcilroy"), 30.75, 0.1);
      hide($("mcilroy"), 31.32);
      strobe(31.35, 2, 0.02);
      under(31.38, C.yellow, 0.01);
      show($("cmds"), 31.4, 0.02);
      type(`${$("cmds")} [data-type]`, 31.42, 0.3);
      pop(`${$("cmds")} [data-pop]`, 31.5, 0.025);
      show($("unix-box"), 31.6, 0.12, { y: 30 });
      hide($("cmds"), 32.15);
      hide($("unix-box"), 32.15);

      /* ===== 10 WEB — 散らばった窓が並び直す。いま見ているこのページも ===== */
      under(32.22, C.paper, 0.01);
      shot(32.22, "windows");
      punch(32.22, 46);
      cam(32.22, 2.4, { y: 3.4, z: -438 });
      val(32.25, 0.9, { tile: 1 }, "power2.inOut");
      show($("web-title"), 32.25, 0.02);
      scramble(`${$("web-title")} [data-scr]`, 32.25, 0.35);
      pop(`${$("web-title")} i`, 32.32, 0.06);
      show($("web-code"), 32.75, 0.1, { x: 40 });
      type(`${$("web-code")} [data-type]`, 32.8, 0.5);
      hide($("web-title"), 33.38);
      hide($("web-code"), 33.38);
      head("web-h", 33.42, 34.15);
      show($("web-box"), 33.6, 0.15, { y: 30 });
      hide($("web-box"), 34.55);
      // ホイップパン（素早く横に振ってぼかす）
      cam(34.6, 0.2, { tx: 14 }, "power4.in");
      focus(34.6, 0.2, 10);
      fx(34.65, "rgb", 1.5, 0.15);
      flash(34.82, C.paper);
      focus(34.84, 0.02, 0);

      /* ===== 11 DESKTOP — CRT が起動する → Seoritsu. と、毎日の机の層 ===== */
      under(34.85, C.red);
      set(34.85, { style: 0 });
      shot(34.85, "crt");
      cam(34.85, 1.0, { x: -0.3, y: 2.6, z: -374.2 });
      val(34.9, 0.85, { boot: 1 });
      show($("crt-label"), 34.9, 0.02);
      type(`${$("crt-label")} span`, 34.91, 0.3);
      hide($("crt-label"), 35.75);
      fx(35.75, "glitch", 1.2, 0.12);
      flash(35.85, C.ame);
      show($("desk"), 35.87, 0.02);
      tl.fromTo(
        q("[data-desk-dots] i"),
        { scale: 0 },
        { scale: 1, duration: 0.15, stagger: 0.008, ease: "back.out(3)" },
        35.9,
      );
      show($("desk-title"), 35.9, 0.15, { scale: 1.5 });
      show($("stack"), 36.3, 0.01);
      tl.fromTo(
        q("[data-layer]"),
        { autoAlpha: 0, yPercent: 80 },
        {
          autoAlpha: 1,
          yPercent: 0,
          duration: 0.08,
          stagger: { each: 0.08, from: "end" },
          ease: "expo.out",
        },
        36.3,
      );
      show($("desk-box"), 36.8, 0.15, { y: 30 });
      tl.fromTo(
        q($("desk")),
        { clipPath: "inset(0% 0% 0% 0%)" },
        { clipPath: "inset(0% 0% 0% 100%)", duration: 0.12, ease: "power3.in" },
        37.48,
      );

      /* ===== 12 TERMINAL — ターミナルの中で MV を流す（点字で描く） ===== */
      under(37.6, C.ink, 0.01);
      set(37.6, { style: 1 });
      shot(37.6, "void");
      head("term-h", 37.65, 38.3);
      iris(38.25, C.paper);
      under(38.37, C.paper, 0.01);
      show($("term"), 38.37, 0.02);
      type(`${$("term")} [data-type]`, 38.4, 0.35, 0.4);
      const bra = one("[data-braille]");
      const mv = { f: 0 };
      tl.fromTo(
        mv,
        { f: 0 },
        {
          f: 1,
          duration: 1.6,
          ease: "none",
          onUpdate: () => {
            if (bra) bra.textContent = braille(mv.f * 9);
          },
        },
        38.4,
      );
      tl.fromTo(
        q("[data-tprog]"),
        { scaleX: 0 },
        { scaleX: 1, duration: 1.6, ease: "none" },
        38.4,
      );
      fx(39, "pixel", 18, 0.25);
      show($("term-box"), 39.05, 0.15, { y: 30 });
      hide($("term-box"), 40);
      hide($("term"), 40.05, 0.04);
      flash(40.12, C.ink);

      /* ===== 13 FUTURE — 黒地を、人が歩いて集まってくる。次は英国で ===== */
      under(40.2, C.ink);
      set(40.2, { style: 1 });
      shot(40.2, "gather");
      cam(40.2, 3.1, { x: 0, y: 3.2, z: -503 });
      val(40.25, 2.3, { gather: 1 });
      slam("slam-next", 40.3, 0.07, 40.8);
      head("future-h", 40.85, 41.75);
      show($("path"), 40.95, 0.02);
      pop(`${$("path")} [data-pop]`, 41, 0.14);
      hide($("path"), 41.75);
      fx(41.78, "rgb", 1, 0.2);
      show($("cheri"), 41.8, 0.1, { x: -40 });
      pop(`${$("cheri")} [data-pop]`, 41.85, 0.06);
      show($("kernels"), 42, 0.1, { x: 40 });
      pop(`${$("kernels")} [data-pop]`, 42.05, 0.06);
      show($("future-box"), 42.3, 0.15, { y: 30 });
      hide($("cheri"), 43.3);
      hide($("kernels"), 43.3);
      hide($("future-box"), 43.35);

      /* ===== RECAP — 全場面を素早く切り返す ===== */
      show($("recap"), 43.5, 0.01);
      RECAP.forEach(([k, bg, style], i) => {
        const t0 = 43.5 + i * 0.12;
        shot(t0, k);
        under(t0, bg, 0.005);
        set(t0, { style });
        tl.set(q(`${$("recap")} > *`), { autoAlpha: 0 }, t0);
        tl.set(
          q(`${$("recap")} > *:nth-child(${i + 1})`),
          { autoAlpha: 1 },
          t0,
        );
        punch(t0, SHOT[k].fov);
        if (i % 3 === 2) strobe(t0 + 0.06, 2, 0.02);
      });
      fx(43.5, "glitch", 0.6, 1.2);
      hide($("recap"), 44.7, 0.01);
      shot(44.7, "void");
      under(44.7, C.ink, 0.005);
      head("final-h", 44.75, 45.35);

      /* ===== CREDITS ===== */
      show($("credits"), 45.4, 0.05);
      tl.fromTo(
        q("[data-roll]"),
        { yPercent: 25 },
        { yPercent: -100, duration: 1.7, ease: "none" },
        45.42,
      );
      tl.set({}, {}, SCENES);

      // スクロール → 時刻。止まり場所では時刻を進めず、読む間をつくる
      const drive = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: track.current,
          start: "top top",
          end: "bottom bottom",
          scrub: reducedMotion ? true : 1,
        },
      });
      let at = 0;
      for (const [h, d] of [...HOLDS, [SCENES, 0] as [number, number]]) {
        drive.add(tl.tweenFromTo(at, h, { ease: "none", immediateRender: false }));
        if (d) drive.to({}, { duration: d });
        at = h;
      }
      driveRef.current = drive;

      // 黒帯の計器表示（場面名・番地・タイムコード・進み具合）
      const label = one("[data-chapter]");
      const addr = one("[data-addr]");
      const tc = one("[data-tc]");
      const bar = one("[data-progress]");
      tl.eventCallback("onUpdate", () => {
        const time = tl.time();
        const ch = CHAPTERS.filter(([t0]) => t0 <= time + 0.001).pop();
        if (label && ch && label.textContent !== ch[1])
          label.textContent = ch[1];
        if (addr)
          addr.textContent = `0x${(0x7f3a0000 + Math.floor(time * 40960)).toString(16).toUpperCase()}`;
        const sec = time * 10;
        if (tc)
          tc.textContent = `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(Math.floor(sec % 60)).padStart(2, "0")}:${String(Math.floor((sec % 1) * 24)).padStart(2, "0")}`;
        if (bar) bar.style.transform = `scaleX(${unitsAt(time) / UNITS})`;
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={root} className={s.root}>
      {/* 下の層: 地の色と図形 */}
      <div className={s.under} data-under aria-hidden="true">
        <div className={s.hexWrap} data-hex>
          <HexDump />
        </div>
        <div className={s.burst} data-slot="burst">
          <svg viewBox="0 0 1000 1000">
            <path d={burst} fill={C.red} />
            <circle cx="500" cy="500" r="300" fill={C.ame} opacity=".85" />
          </svg>
        </div>
        <div className={s.star} data-slot="star">
          <svg viewBox="0 0 1000 1000" fill="none" stroke={C.ink}>
            <circle
              cx="500"
              cy="500"
              r="455"
              strokeWidth="3"
              strokeDasharray="2 12"
            />
            <path d={star} strokeWidth="4" />
            <path d={star2} strokeWidth="2" />
            <circle cx="500" cy="500" r="120" fill={C.ink} opacity=".25" />
          </svg>
        </div>
      </div>

      <div className={s.canvas} data-canvas aria-hidden="true">
        <Suspense fallback={null}>
          <World />
        </Suspense>
      </div>

      <div className={s.overlay}>
        {/* 00 POST */}
        <ol className={s.post} data-post aria-hidden="true">
          {POST.map((l, i) => (
            <li key={l}>
              {l}
              {i === 2 && <b data-mem>0K</b>}
            </li>
          ))}
        </ol>
        <h1 className={s.logo} data-logo>
          <span className={s.glitch} data-text="TATSU" data-logo-a>
            TATSU
          </span>
          <span className={s.glitch} data-text="YA" data-logo-b>
            YA
          </span>
          <small>BUILD FROM SCRATCH — 作って、理解する。</small>
        </h1>
        <p className={s.hint} data-hint>
          SCROLL ↓
        </p>

        {/* 01 CORE */}
        <Head
          k="core-h"
          lines={["From metal", "to the", "window."]}
          jp="金属から、窓まで。"
        />
        <p className={s.sub} data-slot="core-sub">
          <span>
            Every layer, built by hand — then taken apart to see why it works.
          </span>
        </p>
        <p className={s.slam} data-slot="slam-build" aria-label="Build">
          {[..."BUILD"].map((c, i) => (
            <span key={i}>{c}</span>
          ))}
        </p>
        <p
          className={`${s.slam} ${s.slamRed} ${s.slamSmall}`}
          data-slot="slam-under"
          aria-label="Understand"
        >
          {[..."UNDERSTAND"].map((c, i) => (
            <span key={i}>{c}</span>
          ))}
        </p>
        <div className={s.tickers} data-slot="tickers">
          <Ticker text="Build from scratch" className={s.tickA} />
          <Ticker text="Understand deeper" className={s.tickB} reverse />
        </div>

        {/* WHOAMI */}
        <div className={s.who} data-slot="who">
          <Head k="who-h" lines={["Hi,", "I'm Tatsuya."]} right />
          <figure className={s.whoTerm} data-slot="who-term" aria-hidden="true">
            <div className={s.whoBar}>
              <i />
              <i />
              <i />
              <span>kuraokami — whoami</span>
            </div>
            <code data-type>$ whoami | braille --color</code>
            <pre data-portrait>
              {PORTRAIT.map((row, r) => (
                <span key={r}>
                  {runs(row, PORTRAIT_COLOR[r])}
                  {"\n"}
                </span>
              ))}
            </pre>
            <code data-type>tatsuya · student · builds from scratch</code>
          </figure>
          <figure className={s.whoPhoto} data-slot="who-photo">
            <img
              src="/me/avatar.png"
              alt="Tatsuya, a silhouette against the sky at dawn"
              width={480}
              height={480}
            />
            <figcaption>
              <code data-type>uni SAK University · CS</code>
              <code data-type>shell chimera · river · fish</code>
              <code data-type>next UK · CHERI · Arm</code>
              <code data-type>reach → end of page</code>
            </figcaption>
          </figure>
        </div>

        {/* INDEX */}
        <div className={s.menu} data-slot="menu" aria-hidden="true">
          <ol className={s.toc}>
            {TOC.map(([n, l]) => (
              <li key={n}>{`${n} ${l}`}</li>
            ))}
          </ol>
          {TOC.map(([n, l], i) => (
            <Shape key={n} i={i} n={n} label={l} />
          ))}
        </div>

        {/* 02 CIRCUIT */}
        <Head
          k="pcb-h"
          lines={["Every program", "ends as current", "on copper."]}
          jp="プログラムは最後、銅の上の電流になる。"
          paper
        />
        <div className={s.pins} data-slot="pins" aria-hidden="true">
          <span style={{ left: "18%", top: "30%" }}>VCC 3V3</span>
          <span style={{ left: "70%", top: "26%" }}>GND</span>
          <span style={{ left: "24%", top: "62%" }}>GPIO21 · SDA</span>
          <span style={{ left: "66%", top: "58%" }}>GPIO22 · SCL</span>
        </div>
        <div className={`${s.pTR}`} data-slot="scope">
          <Scope />
        </div>
        <div className={s.circuitWrap} data-slot="circuit">
          <Circuit />
        </div>
        <div className={s.tools} data-slot="tools" aria-label="Toolchain">
          <span>
            <Logo name="c" label="C" />C
          </span>
          <span>
            <Logo name="arduino" label="Arduino" />
            Arduino
          </span>
          <span>
            <Logo name="espressif" label="Espressif" />
            ESP-IDF
          </span>
        </div>
        <Box
          slot="pcb-box"
          k="02 / EMBEDDED"
          title="Learned from the pins up."
          jp="OS の前に、クロックとデータの線がある。"
          dark
        >
          ESP32, Arduino, I²C sensors, nRF24L01, ESP-NOW, LoRa. Before any OS
          there is a clock line and a data line — and someone has to read them.
          <Chips ids={["esp32-i2c"]} />
        </Box>

        {/* 03 HARDWARE */}
        <div className={s.target} data-slot="target" aria-hidden="true">
          <i />
          <span>
            TARGET / CANSAT
            <br />
            DESCENT · PARACHUTE
          </span>
        </div>
        <Head
          k="hw-h"
          lines={["A satellite", "the size of", "a soda can."]}
          jp="空き缶サイズの、衛星。"
        />
        <div className={s.pTR} data-slot="telemetry">
          <Telemetry />
        </div>
        <Box
          slot="hw-box"
          k="03 / HARDWARE"
          title="Dropped from the sky. Lands on its own."
          jp="宇宙甲子園 CanSat 部門 全国準優勝。"
          right
        >
          My first build: a microcontroller, sensors and a battery packed into a
          can, released from altitude to come down and report back.
          <br />
          <b>National runner-up — Space Koshien, CanSat division.</b>
          <Chips ids={["cansat"]} />
        </Box>

        {/* 04 RADIO */}
        <div className={s.waves} data-slot="waves" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </div>
        <Head
          k="radio-h"
          lines={["Reaching", "for the air."]}
          jp="電波に、手を伸ばす。"
          paper
        />
        <div className={s.pTR} data-slot="chirp">
          <Chirp />
        </div>
        <div className={s.pMid} data-slot="packet">
          <Packet />
        </div>
        <Box slot="radio-box" k="04 / RADIO" title="Small boards, talking.">
          Wiring tiny computers together over radio — and making them think.
          <Chips ids={["esp32-ai-server", "lora-rc-car", "ttgo-rf-toolkit"]} />
        </Box>
        <div className={s.split} data-slot="split" aria-hidden="true">
          <div>
            <b>LoRa</b>
            <span>920 MHz · long range</span>
          </div>
          <div>
            <Logo name="espressif" label="" className={s.splitLogo} />
            <b>WiFi</b>
            <span>2.4 GHz · ESP32</span>
          </div>
          <div>
            <b>BLE</b>
            <span>scan · advertise</span>
          </div>
        </div>

        {/* 05 EDGE */}
        <Head
          k="edge-h"
          lines={["Three ESP32s,", "one server."]}
          jp="3 つの ESP32 で、ひとつのサーバー。"
          paper
        />
        <div className={s.pMesh} data-slot="mesh">
          <Mesh />
        </div>
        <Box
          slot="edge-box"
          k="05 / EDGE"
          title="A server made of microcontrollers."
          jp="マイコンだけで組む、分散サーバー。"
          dark
        >
          A web tier, a database tier and an access-point tier, each on its own
          ESP32 and talking over ESP-NOW — research into serving, and eventually
          thinking, at the edge. In Rust.
          <Chips ids={["esp32-ai-server"]} />
        </Box>

        {/* 06 KERNEL */}
        <p
          className={`${s.slam} ${s.slamInk}`}
          data-slot="slam-inside"
          aria-label="Inside"
        >
          {[..."INSIDE"].map((c, i) => (
            <span key={i}>{c}</span>
          ))}
        </p>
        <div className={s.tux} data-slot="tux">
          <Logo name="linux" label="Linux" />
        </div>
        <div className={s.pTL} data-slot="gantt">
          <Gantt />
        </div>
        <div className={s.pTR} data-slot="syscalls">
          <Syscalls />
        </div>
        <Box
          slot="kernel-box"
          k="06 / KERNEL"
          title="The insides of what runs everything."
          jp="使う側から、つくる側へ。"
          dark
        >
          Schedulers, memory, interrupts — first on microcontrollers (NuttX, a
          toy OS in Rust), then inside Linux itself: clang, the BORE scheduler,
          my own config.
        </Box>

        {/* 07 SOURCE */}
        <h2
          className={`${s.srcTitle} ${s.glitch}`}
          data-slot="src-title"
          data-text="LINUX FROM SCRATCH"
        >
          <span data-scr>LINUX FROM SCRATCH</span>
        </h2>
        <div className={s.pTR} data-slot="pkgs">
          <Packages />
        </div>
        <Box
          slot="src-box"
          k="07 / SOURCE"
          title="From source, one package at a time."
          jp="ソースから、一つずつ。"
          dark
        >
          The toolchain, the libraries, the kernel — stacked by hand until it
          booted.
          <span className={s.counter}>
            PKG <b data-counter>000</b> / 094
          </span>
          <Chips ids={["lfs"]} />
        </Box>

        {/* 08 LANGUAGE */}
        <Head
          k="lang-h"
          lines={["Languages", "I write in."]}
          jp="使用言語 — ふだん書いている 3 つ。"
          paper
        />
        <p className={s.langList} data-slot="lang-list" aria-hidden="true">
          {LANGS.map((l, i) => (
            <span key={l.k}>{`${String(i + 1).padStart(2, "0")}  ${l.name.toUpperCase()}`}</span>
          ))}
        </p>
        {LANGS.map((l) => (
          <section
            key={l.k}
            className={`${s.lang} ${s[`lang_${l.k}`]}`}
            data-slot={`lang-${l.k}`}
            aria-label={l.name}
          >
            <div className={s.langMark} data-mark>
              <Logo
                name={l.k}
                label={`${l.name} logo`}
                className={s.langLogo}
              />
            </div>
            <div className={s.langText} data-ltext>
              <span className={s.langNo}>
                LANGUAGE {String(LANGS.indexOf(l) + 1).padStart(2, "0")} / {String(LANGS.length).padStart(2, "0")}
                <span lang="ja"> — 使用言語</span>
              </span>
              <h3>{l.name}</h3>
              <p>
                {l.tag}
                <small>{l.jp}</small>
              </p>
              <Code lang={l.k} />
            </div>
          </section>
        ))}
        <div className={s.kaleido} data-slot="kaleido" aria-hidden="true">
          {Array.from({ length: 9 }, (_, i) => {
            const l = LANGS[i % 3];
            return (
              <div
                key={i}
                style={{
                  background: [C.yellow, C.ink, C.ame, C.red, C.paper][i % 5],
                }}
              >
                <Logo name={l.k} label="" />
              </div>
            );
          })}
        </div>
        <h2
          className={`${s.pixTitle} ${s.glitch}`}
          data-slot="pix-title"
          data-text="PIXELS → TEXT"
        >
          <span data-scr>PIXELS → TEXT</span>
        </h2>
        <div className={s.pPipe} data-slot="pipeline">
          <Pipeline />
        </div>
        <Box
          slot="lang-box"
          k="08 / LANGUAGE"
          title="Three languages, one renderer."
          jp="同じ画素を、ターミナルにもブラウザにも。"
          right
          dark
        >
          Braille in Odin, half-blocks in Zig, glue in Rust — and the same code
          compiled to WebAssembly so React can draw it in a browser.
          <Chips ids={["terminal-pixel-animation"]} />
        </Box>

        {/* 09 UNIX */}
        <ol className={s.osRail} data-slot="os-rail" aria-hidden="true">
          {OSES.map((o) => (
            <li key={o.k}>{o.name}</li>
          ))}
        </ol>
        {OSES.map((o, i) => (
          <section
            key={o.k}
            className={`${s.lang} ${s.os} ${i === 2 ? s.osRed : ""}`}
            data-slot={`os-${i}`}
            aria-label={o.name}
          >
            <div className={s.langMark} data-mark>
              <Logo
                name={o.k}
                label={`${o.name} logo`}
                className={i === 1 ? s.osWide : s.langLogo}
              />
            </div>
            <div className={s.langText} data-ltext>
              <span className={s.osNo}>
                {String(i + 1).padStart(2, "0")} / 03
              </span>
              <h3>{o.name}</h3>
              <p>
                {o.tag}
                <small>{o.jp}</small>
              </p>
            </div>
          </section>
        ))}
        <Head
          k="unix-h"
          lines={["Do one thing", "and do it well."]}
          jp="ひとつのことを、うまくやる。"
          paper
          center
        />
        <p className={s.mcilroy} data-slot="mcilroy">
          — Doug McIlroy, the Unix philosophy
        </p>
        <div className={s.pTL} data-slot="cmds">
          <Tools />
        </div>
        <Box
          slot="unix-box"
          k="09 / UNIX"
          title="Small tools that talk in text."
          jp="小さく、組み合わせられて、文字で話す道具を。"
          right
        >
          Arch taught me how a system is assembled. Chimera — musl, dinit, a BSD
          userland — showed me it could be smaller. FreeBSD showed me a whole
          system kept in one tree. So I write my desktop as small commands that
          each do one thing.
          <Chips ids={["chimera-river", "music-tui-bsd"]} />
        </Box>

        {/* 10 WEB */}
        <h2
          className={`${s.wlTitle} ${s.glitch}`}
          data-slot="web-title"
          data-text="THE WEB"
        >
          <span data-scr>THE WEB</span>
          <span className={s.webLogos}>
            {[
              ["react", "React"],
              ["typescript", "TypeScript"],
              ["bun", "Bun"],
              ["webassembly", "WebAssembly"],
              ["webgpu", "WebGPU"],
            ].map(([k, n]) => (
              <Logo key={k} name={k} label={n} className={s.webLogo} />
            ))}
          </span>
        </h2>
        <pre
          className={`${s.pTR} ${s.webCode}`}
          data-slot="web-code"
          aria-hidden="true"
        >
          <code data-type>{`// bun create vite · React + TypeScript
export function Scene() {
  const wasm = useWasm('/physics.wasm');
  useFrame(() => wasm.step(S.time));
  return <Canvas>{/* … */}</Canvas>;
}`}</code>
        </pre>
        <Head
          k="web-h"
          lines={["You are", "looking at it."]}
          jp="いま見ているこのページも、そう。"
        />
        <Box
          slot="web-box"
          k="10 / WEB"
          title="Low-level by heart, web by trade."
          jp="低いところが本業。でもウェブも書く。"
          right
        >
          React, TypeScript and Bun on the front; Rust and AssemblyScript
          compiled to WebAssembly where speed matters; WebGPU and three.js for
          3D. This page is React + TypeScript, built with Bun.
          <Chips ids={["jockey-road", "47kokushi-wasm", "kasumi"]} />
        </Box>

        {/* 11 DESKTOP */}
        <p className={s.crtLabel} data-slot="crt-label">
          <span>BOOTING chimera …</span>
        </p>
        <section className={s.desk} data-slot="desk" aria-label="Desktop">
          <div className={s.deskDots} data-desk-dots aria-hidden="true">
            {dots.map((d, i) => (
              <i
                key={i}
                style={{
                  left: `${d.x}%`,
                  top: `${d.y}%`,
                  width: `${d.s}vmin`,
                  height: `${d.s}vmin`,
                  background: d.c,
                }}
              />
            ))}
          </div>
          <h2 className={s.deskTitle} data-slot="desk-title">
            <small>11 / DESKTOP — 毎日さわる窓を、自分で。</small>Seoritsu.
          </h2>
          <div className={s.stackWrap} data-slot="stack">
            <Stack />
          </div>
          <Box
            slot="desk-box"
            k="11 / DESKTOP"
            title="The windows I touch every day."
          >
            A glass desktop shell on River and a GPU terminal, both written from
            scratch.
            <Chips ids={["seoritsu", "kuraokami", "wonderland"]} />
          </Box>
        </section>

        {/* 12 TERMINAL */}
        <Head
          k="term-h"
          lines={["MV,", "in a terminal."]}
          jp="ターミナルで、MV を流す。"
          paper
        />
        <div className={s.pTerm} data-slot="term">
          <Term />
        </div>
        <Box
          slot="term-box"
          k="12 / TERMINAL"
          title="Every frame, as text."
          jp="一コマずつ、文字で描く。"
          right
          dark
        >
          A music player that plays the video too — as Braille dots and
          half-blocks, in 24-bit color — inside a GPU terminal I wrote in Odin
          that idles at 0% CPU.
          <Chips ids={["music-tui-bsd", "kuraokami"]} />
        </Box>

        {/* 13 FUTURE */}
        <p
          className={`${s.slam} ${s.slamPaper}`}
          data-slot="slam-next"
          aria-label="Next"
        >
          {[..."NEXT."].map((c, i) => (
            <span key={i}>{c}</span>
          ))}
        </p>
        <Head
          k="future-h"
          lines={["Next:", "the United", "Kingdom."]}
          jp="次は、英国で。"
          paper
        />
        <div className={s.pathWrap} data-slot="path">
          <Path />
        </div>
        <div className={s.pTL} data-slot="cheri">
          <Cheri />
        </div>
        <div className={s.pTR} data-slot="kernels">
          <Kernels />
        </div>
        <Box
          slot="future-box"
          k="13 / FUTURE"
          title="Memory safety, down in the hardware."
          jp="ハードウェアの深さで、メモリ安全を。"
          dark
        >
          From Hosei Daini High School — a partner school of the University of
          Essex — to SAK University, and next to research in the UK: CHERI C,
          where pointers carry their own bounds; Arm; and microkernels that keep
          the trusted core small. The same question as always: what is really
          happening underneath?
        </Box>

        {/* RECAP */}
        <div className={s.recap} data-slot="recap" aria-hidden="true">
          {RECAP.map(([, , , n], i) => (
            <p key={n}>
              <b>{String(i + 1).padStart(2, "0")}</b>
              {n}
            </p>
          ))}
        </div>
        <Head
          k="final-h"
          lines={["Build from scratch.", "Understand deeper."]}
          jp="作って、理解する。"
          paper
          center
        />

        {/* CREDITS */}
        <section className={s.credits} data-slot="credits" aria-label="Credits">
          <div className={s.roll} data-roll>
            <p className={s.rollHead}>TATSUYA — BUILD FROM SCRATCH</p>
            {projects.map((p) => (
              <p key={p.id}>
                <span>{p.tags.slice(0, 2).join(" / ")}</span>
                {p.title}
              </p>
            ))}
            <p>
              <span>models</span>Blender (cloth simulation)
            </p>
            <p>
              <span>engine</span>three.js / GSAP / Lenis
            </p>
            <div className={s.builtWith}>
              {BUILT_WITH.map(([k, n]) => (
                <Logo key={k} name={k} label={n} />
              ))}
            </div>
            <p>
              <span>logos are trademarks of their respective owners</span>
            </p>
            <p className={s.rollHead}>THANK YOU FOR WATCHING ↓</p>
          </div>
        </section>

        {/* 転換用の層 */}
        <div className={s.wipe} data-wipe aria-hidden="true">
          {Array.from({ length: 6 }, (_, i) => (
            <i key={i} />
          ))}
        </div>
        <div className={s.iris} data-iris aria-hidden="true" />
        <div className={s.shutTop} data-shut aria-hidden="true" />
        <div className={s.shutBottom} data-shut aria-hidden="true" />
        <div className={s.flash} data-flash aria-hidden="true" />
        <div className={s.invert} data-inv aria-hidden="true" />
      </div>

      {/* 黒帯と計器表示 */}
      <header className={`${s.bar} ${s.top}`}>
        <span className={s.mark}>TATSUYA.SYS</span>
        <div className={s.menu} data-menu>
          <button
            type="button"
            className={s.menuBtn}
            aria-expanded={menu}
            aria-controls="chapters"
            aria-label="Chapters"
            onClick={() => setMenu((v) => !v)}
          >
            <span data-chapter>00 POST</span>
            <i aria-hidden="true">▾</i>
          </button>
          {menu && (
            <ol id="chapters" className={s.menuList}>
              {CHAPTERS.map(([t, name]) => (
                <li key={name}>
                  <button type="button" onClick={() => jump(t)}>
                    {name}
                  </button>
                </li>
              ))}
              {(
                [
                  ["WORKS ↓", "Projects"],
                  ["CONTACT ↓", "Contact"],
                ] as const
              ).map(([name, label]) => (
                <li key={name} className={s.menuOut}>
                  <button
                    type="button"
                    onClick={() => {
                      setMenu(false);
                      const el = document.querySelector<HTMLElement>(
                        `[aria-label="${label}"]`,
                      );
                      if (el) scrollToEl(el);
                    }}
                  >
                    {name}
                  </button>
                </li>
              ))}
            </ol>
          )}
        </div>
        <span className={s.barR}>
          <button
            type="button"
            aria-pressed={auto}
            onClick={() => setAuto((v) => !v)}
            onKeyDown={(e) => e.stopPropagation()}
          >
            {auto ? "AUTO ■" : "AUTO ▶"}
          </button>
          <a href={GITHUB_PROFILE} target="_blank" rel="noopener noreferrer">
            GITHUB ↗
          </a>
        </span>
      </header>
      <div className={`${s.bar} ${s.bottom}`} aria-hidden="true">
        <span data-tc>00:00:00</span>
        <span className={s.progress}>
          <i data-progress />
        </span>
        <span className={s.addr} data-addr>
          0x7F3A0000
        </span>
        <span>REC ●</span>
      </div>
      <button
        type="button"
        className={s.nudge}
        data-on={nudge ? 1 : 0}
        aria-hidden={!nudge}
        tabIndex={nudge ? 0 : -1}
        onClick={() => step(1)}
      >
        <span>NEXT</span>
        <i aria-hidden="true">↓</i>
        <span lang="ja">スクロールかタップで次へ</span>
        <kbd className={s.kbd}>SPACE</kbd>
      </button>

      <div
        ref={track}
        style={{ height: `${UNITS * VH_PER_UNIT}vh` }}
        aria-hidden="true"
      />

      {/* 作品一覧は固定画面の外。普通のページとして最後まで読める */}
      <section ref={works} className={s.works} aria-label="Projects">
        <h2 className={s.worksHead}>
          <span>Build from scratch.</span>
          <span>Understand deeper.</span>
        </h2>
        <div className={s.worksGrid}>
          {projects.map((p) => (
            <ProjectCard key={p.id} project={p} />
          ))}
          <a
            className={s.github}
            href={GITHUB_PROFILE}
            target="_blank"
            rel="noopener noreferrer"
          >
            EVERYTHING ON GITHUB →
          </a>
        </div>
      </section>
      <section className={s.contact} aria-label="Contact">
        <img
          className={s.contactImg}
          src="/me/avatar.png"
          alt=""
          width={480}
          height={480}
        />
        <div>
          <h2 className={s.contactHead}>
            Say hi.<small lang="ja">気軽に、どこからでも。</small>
          </h2>
          <p className={s.contactCmd}>$ cat ~/.contact</p>
          <ul className={s.contactList}>
            {CONTACTS.filter((c) => c.url).map((c) => (
              <li key={c.label}>
                <span>{c.label}</span>
                <a
                  href={c.url!}
                  target={c.url!.startsWith("mailto:") ? undefined : "_blank"}
                  rel="noopener noreferrer"
                >
                  {c.handle} ↗
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}

/** 同じ色が続く文字をまとめて 1 つの span にする（1 文字ずつ span だと 3500 個になる） */
const TONE = ["var(--ame)", "var(--yellow)", "var(--red)", "var(--paper)"];
function runs(row: string, color: string) {
  const out: JSX.Element[] = [];
  const chars = [...row];
  for (let i = 0; i < chars.length;) {
    let j = i;
    while (j < chars.length && color[j] === color[i]) j++;
    out.push(
      <span key={i} style={{ color: TONE[+color[i]] }}>
        {chars.slice(i, j).join("")}
      </span>,
    );
    i = j;
  }
  return out;
}

/** 行ごとにマスクで出る見出し */
function Head({
  k,
  lines,
  jp,
  paper,
  right,
  center,
}: {
  k: string;
  lines: string[];
  jp?: string;
  paper?: boolean;
  right?: boolean;
  center?: boolean;
}) {
  return (
    <h2
      className={`${s.head} ${paper ? s.headPaper : ""} ${right ? s.headR : ""} ${center ? s.headC : ""}`}
      data-slot={k}
    >
      {lines.map((l) => (
        <span key={l}>
          <i>{l}</i>
        </span>
      ))}
      {jp && (
        <span className={s.jpLine} lang="ja">
          <i>{jp}</i>
        </span>
      )}
    </h2>
  );
}

/** 目次の 1 項目ぶんの図形。章の中身にちなんだ形（5 色だけ） */
function Shape({ i, n, label }: { i: number; n: string; label: string }) {
  const P = C.paper, R = C.red, Y = C.yellow, A = C.ame, K = C.ink;
  const art = [
    // 02 CIRCUIT: パッドの付いた輪
    <>
      <circle cx="100" cy="100" r="62" fill="none" stroke={R} strokeWidth="14" />
      {[0, 90, 180, 270].map((a) => (
        <circle key={a} cx={100 + Math.cos((a * Math.PI) / 180) * 62} cy={100 + Math.sin((a * Math.PI) / 180) * 62} r="13" fill={Y} stroke={P} strokeWidth="4" />
      ))}
    </>,
    // 03 HARDWARE: 空き缶（衛星）
    <>
      <rect x="62" y="48" width="76" height="104" fill={P} />
      <ellipse cx="100" cy="48" rx="38" ry="12" fill={Y} />
      <ellipse cx="100" cy="152" rx="38" ry="12" fill={P} />
      <rect x="62" y="88" width="76" height="16" fill={R} />
      <line x1="100" y1="36" x2="100" y2="12" stroke={K} strokeWidth="5" />
    </>,
    // 04 RADIO: 電波
    <>
      {[30, 55, 80].map((r) => (
        <path key={r} d={`M ${100 - r} ${150 - r} A ${r * 1.4} ${r * 1.4} 0 0 1 ${100 + r} ${150 - r}`} fill="none" stroke={r === 55 ? R : P} strokeWidth="12" strokeLinecap="round" />
      ))}
      <circle cx="100" cy="150" r="14" fill={Y} />
    </>,
    // 05 EDGE: 3 台がつながる
    <>
      <path d="M100 40 L40 150 L160 150 Z" fill="none" stroke={P} strokeWidth="8" />
      {[[100, 40, R], [40, 150, Y], [160, 150, K]].map(([x, y, c]) => (
        <rect key={`${x}`} x={+x - 20} y={+y - 20} width="40" height="40" fill={c as string} stroke={P} strokeWidth="4" />
      ))}
    </>,
    // 06 KERNEL: 七芒星
    <polygon points={Array.from({ length: 7 }, (_, j) => { const a = ((j * 3) / 7) * Math.PI * 2 - Math.PI / 2; return `${100 + Math.cos(a) * 80},${100 + Math.sin(a) * 80}`; }).join(" ")} fill="none" stroke={K} strokeWidth="7" strokeLinejoin="round" />,
    // 07 SOURCE: 光のトンネル
    <>
      {[80, 58, 38, 20].map((r, j) => (
        <rect key={r} x={100 - r} y={100 - r} width={r * 2} height={r * 2} fill="none" stroke={j % 2 ? R : P} strokeWidth="7" transform={`rotate(${j * 12} 100 100)`} />
      ))}
    </>,
    // 08 LANGUAGE: 波かっこ
    <text x="100" y="138" textAnchor="middle" fontSize="120" fontWeight="900" fontFamily="var(--font-mono)" fill={P}>
      {"{"}
      <tspan fill={R}>;</tspan>
      {"}"}
    </text>,
    // 09 UNIX: プロンプトとパイプ
    <>
      <rect x="30" y="50" width="140" height="100" fill={K} />
      <path d="M50 80 L75 100 L50 120" fill="none" stroke={Y} strokeWidth="9" />
      <rect x="88" y="114" width="40" height="9" fill={P} />
      <rect x="146" y="64" width="9" height="72" fill={R} />
    </>,
    // 10 WEB: 並び直す窓
    <>
      {Array.from({ length: 9 }, (_, j) => (
        <rect key={j} x={38 + (j % 3) * 44} y={38 + Math.floor(j / 3) * 44} width="36" height="36" fill={j === 4 ? R : j % 2 ? P : Y} />
      ))}
    </>,
    // 11 DESKTOP: CRT
    <>
      <rect x="36" y="42" width="128" height="96" rx="10" fill={P} />
      <rect x="50" y="54" width="100" height="70" fill={K} />
      <rect x="60" y="66" width="40" height="7" fill={Y} />
      <rect x="60" y="80" width="64" height="7" fill={A} />
      <rect x="84" y="138" width="32" height="18" fill={P} />
      <rect x="62" y="154" width="76" height="10" fill={R} />
    </>,
    // 12 TERMINAL: 点字（2×4 の点）
    <>
      {Array.from({ length: 8 }, (_, j) => (
        <circle key={j} cx={78 + (j % 2) * 44} cy={46 + Math.floor(j / 2) * 36} r="13" fill={[0, 3, 4, 7].includes(j) ? K : P} />
      ))}
    </>,
    // 13 FUTURE: 先へ
    <>
      <rect x="55" y="55" width="90" height="90" transform="rotate(45 100 100)" fill={Y} />
      <rect x="78" y="78" width="44" height="44" transform="rotate(45 100 100)" fill={A} />
      <path d="M150 100 L185 100 M172 86 L186 100 L172 114" fill="none" stroke={R} strokeWidth="8" />
    </>,
  ][i];
  return (
    <div className={s.shape} data-shape={i}>
      <svg viewBox="0 0 200 200">{art}</svg>
      <p>
        <b>{n}</b>
        {label}
      </p>
    </div>
  );
}

/** 注釈ボックス。中身が多くても画面からはみ出さない（中でスクロール） */
function Box({
  slot,
  k,
  title,
  jp,
  children,
  right,
  dark,
}: {
  slot: string;
  k: string;
  title: string;
  jp?: string;
  children: React.ReactNode;
  right?: boolean;
  dark?: boolean;
}) {
  return (
    <aside
      className={`${s.box} ${right ? s.right : ""} ${dark ? s.dark : ""}`}
      data-slot={slot}
    >
      <span className={s.boxNo}>{k}</span>
      <h2 className={s.boxTitle}>{title}</h2>
      {jp && (
        <p className={s.boxJp} lang="ja">
          {jp}
        </p>
      )}
      <div className={s.boxBody}>{children}</div>
    </aside>
  );
}

const STATUS: Record<Project["status"], string> = {
  released: "RELEASED",
  wip: "IN PROGRESS",
  planned: "PLANNED",
};

/** 場面の中で見せる小さな作品タグ。詳しいカードは最後の一覧に出す */
function Chips({ ids }: { ids: string[] }) {
  return (
    <ul className={s.chips}>
      {ids.map((id) => {
        const p = P[id];
        if (!p) return null;
        return (
          <li key={id}>
            <span className={s.chipStatus}>{STATUS[p.status]}</span>
            <b>{p.title}</b>
            <em>{p.summary}</em>
            {p.repo ? (
              <a
                href={p.repo}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${p.title} on GitHub (new tab)`}
              >
                GITHUB ↗
              </a>
            ) : (
              <span className={s.chipOff}>COMING SOON</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

ScrollTrigger.config({ ignoreMobileResize: true });
