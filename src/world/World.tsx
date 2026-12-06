import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { ComicPass } from "../three/ComicPass";
import { isMobile, reducedMotion } from "../hooks/useReducedMotion";
import { S, STAGE, COLORS, BOOT } from "./state";

/* Blender（blender/build_assets.py, build_figures.py）で作ったモデル。名前で取り出す */
type Parts = Record<string, THREE.Mesh>;

const stone = new THREE.MeshLambertMaterial({ color: "#ffffff" });
const red = new THREE.MeshLambertMaterial({ color: COLORS.red });
const ame = new THREE.MeshLambertMaterial({ color: COLORS.ame });
const yellow = new THREE.MeshLambertMaterial({ color: COLORS.yellow });
const dark = new THREE.MeshLambertMaterial({ color: "#3a3a3a" });
const ink = new THREE.MeshBasicMaterial({ color: COLORS.ink });

const t = () => (reducedMotion ? 0 : performance.now() / 1000);

/** 名前のモデルを材質を差し替えて置く */
function Part({
  parts,
  name,
  mat = stone,
  ...props
}: {
  parts: Parts;
  name: string;
  mat?: THREE.Material;
} & JSX.IntrinsicElements["group"]) {
  const src = parts[name];
  return (
    <group {...props}>
      <mesh geometry={src.geometry} material={mat} rotation={src.rotation} />
    </group>
  );
}

/** 陰をつけずに上から描く層（光の線・画面）へ移す */
function useOverlayLayer(ref: React.RefObject<THREE.Object3D>) {
  useEffect(() => {
    ref.current?.layers.set(ComicPass.OVERLAY);
  }, [ref]);
}

/* ---------- 人物（blender/build_figures.py。布を落としたマントの人物。正面は +z） ---------- */

type Pose = "stand" | "kneel" | "reach" | "wind";

function Figure({
  parts,
  pose,
  cloak = yellow,
  body = dark,
  ...props
}: {
  parts: Parts;
  pose: Pose;
  cloak?: THREE.Material;
  body?: THREE.Material;
} & JSX.IntrinsicElements["group"]) {
  return (
    <group {...props}>
      <mesh geometry={parts[`Fig_${pose}_cloak`].geometry} material={cloak} />
      <mesh geometry={parts[`Fig_${pose}_body`].geometry} material={body} />
    </group>
  );
}

/** 歩きのコマ（Walk_0..11）。STRIDE は 1 周期で進む距離（縮尺 1 のとき） */
const WALK_FRAMES = 12,
  STRIDE = 1.344;

/** 進んだ距離からコマを選ぶので、足が地面を滑らない。distance はワールド単位 */
function Walker({
  parts,
  distance,
  scale = 1,
  cloak = yellow,
  body = dark,
  ...props
}: {
  parts: Parts;
  distance: () => number;
  scale?: number;
  cloak?: THREE.Material;
  body?: THREE.Material;
} & JSX.IntrinsicElements["group"]) {
  const c = useRef<THREE.Mesh>(null);
  const b = useRef<THREE.Mesh>(null);
  useFrame(() => {
    const cycle = distance() / (STRIDE * scale);
    const i = Math.floor((((cycle % 1) + 1) % 1) * WALK_FRAMES);
    if (c.current) c.current.geometry = parts[`Walk_${i}_cloak`].geometry;
    if (b.current) b.current.geometry = parts[`Walk_${i}_body`].geometry;
  });
  return (
    <group scale={scale} {...props}>
      <mesh ref={c} geometry={parts.Walk_0_cloak.geometry} material={cloak} />
      <mesh ref={b} geometry={parts.Walk_0_body.geometry} material={body} />
    </group>
  );
}

/* ---------- 舞台 ---------- */

/** 中央の黒い球。輪が回り、小物が公転し、粒が飛び散る */
function CoreStage({ parts }: { parts: Parts }) {
  const core = useRef<THREE.Group>(null);
  const ring = useRef<THREE.Group>(null);
  const arcs = useRef<THREE.Group>(null);
  const orbit = useRef<THREE.Group>(null);
  const dots = useRef<THREE.InstancedMesh>(null);
  const seeds = useMemo(
    () =>
      Array.from({ length: 70 }, (_, i) => ({
        dir: new THREE.Vector3(
          Math.sin(i * 2.4) * Math.cos(i * 0.7),
          Math.cos(i * 1.3) * 0.7,
          Math.sin(i * 0.7) * Math.cos(i * 2.4),
        ).normalize(),
        size: 0.08 + ((i * 37) % 10) / 40,
        color: [COLORS.red, COLORS.yellow, COLORS.ame, "#ffffff"][i % 4],
      })),
    [],
  );
  const m = useMemo(() => new THREE.Matrix4(), []);
  useEffect(() => {
    const d = dots.current;
    if (!d) return;
    seeds.forEach((s, i) => d.setColorAt(i, new THREE.Color(s.color)));
    if (d.instanceColor) d.instanceColor.needsUpdate = true;
  }, [seeds]);
  useFrame(() => {
    const k = t();
    if (core.current) core.current.rotation.y = S.spin * 0.4 + k * 0.1;
    if (ring.current) ring.current.rotation.z = S.spin + k * 0.3;
    if (arcs.current) arcs.current.rotation.z = -S.spin * 1.5 - k * 0.2;
    if (orbit.current) orbit.current.rotation.y = S.spin * 0.8 + k * 0.15;
    const d = dots.current;
    if (!d) return;
    seeds.forEach((s, i) => {
      const r = 2.6 + S.pop * (4 + (i % 7));
      const sc = S.pop > 0.01 ? s.size * Math.min(1, S.pop * 4) : 0.0001;
      m.makeScale(sc, sc, sc).setPosition(
        s.dir.x * r,
        s.dir.y * r,
        s.dir.z * r,
      );
      d.setMatrixAt(i, m);
    });
    d.instanceMatrix.needsUpdate = true;
  });
  return (
    <group position={[0, 3, STAGE.core]}>
      <group ref={core} scale={1.9}>
        <Part parts={parts} name="Core" mat={dark} />
      </group>
      <group rotation={[1.25, 0.15, 0]}>
        <group ref={ring} scale={2.9}>
          <Part parts={parts} name="Ring" />
        </group>
        <group ref={arcs} scale={3.35}>
          <Part parts={parts} name="Arcs" mat={ame} />
        </group>
      </group>
      <group ref={orbit} rotation={[0.25, 0, 0.12]}>
        <Part
          parts={parts}
          name="Chip"
          position={[4.2, 0.4, 0]}
          rotation={[0.4, 0.6, 0.3]}
          scale={0.9}
        />
        <Part
          parts={parts}
          name="CanSat"
          position={[-3.6, -0.6, 2]}
          rotation={[0.3, 0, 0.5]}
          scale={0.9}
        />
        <Part
          parts={parts}
          name="Cursor"
          mat={yellow}
          position={[1.2, 1.3, 4]}
          rotation={[0, 0.4, -0.2]}
          scale={0.7}
        />
        <Part
          parts={parts}
          name="ESP32"
          position={[-1.5, 0.9, -4]}
          rotation={[1.2, 0.3, 0]}
          scale={0.6}
        />
        <Part
          parts={parts}
          name="Window"
          mat={red}
          position={[3, -1.2, -3]}
          rotation={[0, -0.7, 0.1]}
          scale={0.9}
        />
      </group>
      <instancedMesh
        ref={dots}
        args={[undefined, undefined, seeds.length]}
        frustumCulled={false}
      >
        <sphereGeometry args={[1, 18, 12]} />
        <meshLambertMaterial />
      </instancedMesh>
    </group>
  );
}

function CanSatStage({ parts }: { parts: Parts }) {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    if (!g.current) return;
    const k = t();
    g.current.rotation.y = S.spin * 0.5 + k * 0.25;
    g.current.position.y = 2.2 + Math.sin(k * 0.8) * 0.15;
    g.current.rotation.z = Math.sin(k * 0.6) * 0.06;
  });
  return (
    <group position={[0, 0, STAGE.cansat]}>
      <group ref={g}>
        <Part
          parts={parts}
          name="Parachute"
          mat={red}
          position={[0, 2.1, 0]}
          scale={1.5}
        />
        <Part parts={parts} name="CanSat" position={[0, -0.4, 0]} scale={1.6} />
      </group>
      <Figure
        parts={parts}
        pose="stand"
        position={[-2.4, 0, 2.2]}
        rotation={[0, Math.PI * 0.82, 0]}
        scale={1.5}
      />
    </group>
  );
}

function Esp32Stage({ parts }: { parts: Parts }) {
  const g = useRef<THREE.Group>(null);
  const hand = useRef<THREE.Group>(null);
  useFrame(() => {
    const k = t();
    if (g.current)
      g.current.rotation.y = S.spin * 0.25 + Math.sin(k * 0.5) * 0.08;
    if (hand.current)
      hand.current.position.x = 2.4 - S.reach * 1.25 + Math.sin(k * 0.9) * 0.02;
  });
  return (
    <group position={[0, 1.2, STAGE.esp32]}>
      <group ref={g} rotation={[0.9, 0, 0]}>
        <Part parts={parts} name="ESP32" scale={1.6} />
      </group>
      {/* 寄りの手（Hand_*）。指先が -x を向く */}
      <group
        ref={hand}
        position={[2.4, 0.55, 0.9]}
        rotation={[0.15, -Math.PI / 2, 0.1]}
        scale={9}
      >
        <mesh geometry={parts.Hand_skin.geometry} material={stone} />
        <mesh geometry={parts.Hand_sleeve.geometry} material={yellow} />
      </group>
    </group>
  );
}

/** 赤い地に、膝をつく黒い影と、その上で回る黒い球 */
function KernelStage({ parts }: { parts: Parts }) {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    if (g.current) g.current.rotation.y = S.spin * 0.3 + t() * 0.12;
  });
  return (
    <group position={[0, 0, STAGE.kernel]}>
      <Figure
        parts={parts}
        pose="kneel"
        cloak={ink}
        body={ink}
        rotation={[0, Math.PI, 0]}
        scale={1.3}
      />
      <group ref={g} position={[0, 4.8, -5]} scale={1.5}>
        <Part parts={parts} name="Core" mat={ink} />
      </group>
    </group>
  );
}

/** ソースの流れ。光の線とチップが手前へ流れてくるトンネル */
const STREAM_LEN = 90;

function StreamStage({ parts }: { parts: Parts }) {
  const lines = useRef<THREE.InstancedMesh>(null);
  const chips = useRef<THREE.Group[]>([]);
  const n = isMobile() ? 260 : 600;
  const seeds = useMemo(
    () =>
      Array.from({ length: n }, (_, i) => {
        const a = (i * 2.399) % (Math.PI * 2),
          r = 2.2 + (((i * 53) % 100) / 100) * 6;
        return {
          x: Math.cos(a) * r,
          y: 3 + Math.sin(a) * r,
          z: (((i * 97) % 1000) / 1000) * STREAM_LEN,
          l: 0.4 + ((i * 31) % 10) / 6,
        };
      }),
    [n],
  );
  const m = useMemo(() => new THREE.Matrix4(), []);
  const flow = useRef(0);
  useOverlayLayer(lines);
  useFrame((_, dt) => {
    flow.current +=
      Math.min(dt, 0.05) * (S.speed * 26 + (reducedMotion ? 0 : 1.5));
    const d = lines.current;
    if (d) {
      seeds.forEach((s, i) => {
        const z =
          STAGE.stream + 12 - STREAM_LEN + ((s.z + flow.current) % STREAM_LEN); // 奥から手前へ流れて巻き戻る
        m.makeScale(1, 1, s.l * (1 + S.speed * 3)).setPosition(s.x, s.y, z);
        d.setMatrixAt(i, m);
      });
      d.instanceMatrix.needsUpdate = true;
    }
    chips.current.forEach((c, i) => {
      if (!c) return;
      const z = (i * 9 + flow.current * 0.6) % 70;
      c.position.set(
        Math.sin(i * 1.7) * 3.4,
        3 + Math.cos(i * 2.3) * 2.3,
        STAGE.stream - 58 + z,
      );
      c.rotation.set(t() * 0.6 + i, t() * 0.4 + i * 2, 0);
    });
  });
  return (
    <>
      <instancedMesh
        ref={lines}
        args={[undefined, undefined, n]}
        frustumCulled={false}
      >
        <boxGeometry args={[0.025, 0.025, 1]} />
        <meshBasicMaterial color={COLORS.paper} />
      </instancedMesh>
      {Array.from({ length: 10 }, (_, i) => (
        <group
          key={i}
          ref={(el) => {
            if (el) chips.current[i] = el;
          }}
        >
          <Part
            parts={parts}
            name="Chip"
            mat={i % 3 === 0 ? red : stone}
            scale={0.7}
          />
        </group>
      ))}
    </>
  );
}

/** CRT モニター。画面に起動ログを描く */
function CrtStage({ parts }: { parts: Parts }) {
  const screen = useRef<THREE.Mesh>(null);
  const g = useRef<THREE.Group>(null);
  const { canvas, tex } = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 480;
    const tex = new THREE.CanvasTexture(canvas);
    tex.flipY = false; // glTF の UV は上下を反転しない前提
    tex.colorSpace = THREE.SRGBColorSpace;
    return { canvas, tex };
  }, []);
  const shown = useRef(-1);
  useOverlayLayer(screen);
  useFrame(() => {
    if (g.current)
      g.current.rotation.y = -0.35 + S.boot * 0.3 + Math.sin(t() * 0.4) * 0.03;
    const n = Math.round(S.boot * BOOT.length);
    if (n === shown.current) return;
    shown.current = n;
    const c = canvas.getContext("2d")!;
    c.fillStyle = COLORS.ink;
    c.fillRect(0, 0, 640, 480);
    c.font = "600 19px ui-monospace, monospace";
    BOOT.slice(0, n).forEach((l, i) => {
      c.fillStyle = l.includes("OK") ? COLORS.ame : COLORS.paper;
      c.fillText(l.slice(0, 52), 26, 46 + i * 34);
    });
    c.fillStyle = "rgba(0,0,0,.25)";
    for (let y = 0; y < 480; y += 4) c.fillRect(0, y, 640, 2); // 走査線
    tex.needsUpdate = true;
  });
  return (
    <group ref={g} position={[0, 0, STAGE.crt]} scale={2.2}>
      <Part parts={parts} name="CRT" />
      <mesh
        ref={screen}
        geometry={parts.CRT_Screen.geometry}
        rotation={parts.CRT_Screen.rotation}
      >
        <meshBasicMaterial
          map={tex}
          toneMapped={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

/** 散らばったウィンドウが、タイルのように並び直す（WonderLand） */
const WIN = Array.from({ length: 9 }, (_, i) => ({
  grid: [((i % 3) - 1) * 3.4, 5.4 - Math.floor(i / 3) * 2.2, 0] as const,
  from: [
    Math.sin(i * 2.1) * 7,
    3 + Math.cos(i * 1.7) * 4,
    -4 - (i % 4) * 3,
  ] as const,
  rot: [
    Math.sin(i) * 0.8,
    Math.cos(i * 1.3) * 1.2,
    Math.sin(i * 2) * 0.6,
  ] as const,
  mat: [stone, ame, stone, red, stone, yellow, stone, ame, stone][i],
}));

function WindowsStage({ parts }: { parts: Parts }) {
  const g = useRef<THREE.Group[]>([]);
  const cursor = useRef<THREE.Group>(null);
  useFrame(() => {
    g.current.forEach((o, i) => {
      if (!o) return;
      const w = WIN[i];
      const k = THREE.MathUtils.smoothstep(S.tile * 1.4 - i * 0.045, 0, 1);
      o.position.set(
        THREE.MathUtils.lerp(w.from[0], w.grid[0], k),
        THREE.MathUtils.lerp(w.from[1], w.grid[1], k),
        THREE.MathUtils.lerp(w.from[2], w.grid[2], k),
      );
      o.rotation.set(
        w.rot[0] * (1 - k),
        w.rot[1] * (1 - k) + Math.sin(t() + i) * 0.04 * (1 - k),
        w.rot[2] * (1 - k),
      );
    });
    if (cursor.current)
      cursor.current.position.set(
        4 - S.tile * 6,
        1.5 + S.tile * 3 + Math.sin(t() * 2) * 0.1,
        2,
      );
  });
  return (
    <group position={[0, 0, STAGE.windows]}>
      {WIN.map((w, i) => (
        <group
          key={i}
          ref={(el) => {
            if (el) g.current[i] = el;
          }}
        >
          <Part parts={parts} name="Window" scale={2} />
          <mesh position={[0, 0.06, 0]} material={w.mat}>
            <boxGeometry args={[3.08, 1.94, 0.02]} />
          </mesh>
        </group>
      ))}
      <group ref={cursor}>
        <Part parts={parts} name="Cursor" mat={yellow} scale={0.9} />
      </group>
    </group>
  );
}

/** 集まってくる人たち（主人公だけ黄色） */
const CROWD = [
  { x: -3.4, z: 7 },
  { x: -1.6, z: 10.5 },
  { x: 0.2, z: 6, hero: true },
  { x: 1.9, z: 11 },
  { x: 3.6, z: 8 },
  { x: -5, z: 12 },
  { x: 5.2, z: 13 },
];
const crowdT = (i: number) =>
  THREE.MathUtils.clamp(S.gather * 1.3 - i * 0.05, 0, 1);
const CROWD_WALK = 5;

function GatherStage({ parts }: { parts: Parts }) {
  const g = useRef<THREE.Group[]>([]);
  useFrame(() => {
    g.current.forEach((o, i) => {
      if (!o) return;
      const c = CROWD[i];
      const k = crowdT(i);
      o.position.set(
        c.x * (1 - k * 0.4),
        0,
        STAGE.gather + c.z - k * CROWD_WALK,
      );
      o.rotation.y = Math.PI + Math.atan2(c.x * 0.4, CROWD_WALK); // 中央へ寄りながら進む
    });
  });
  return (
    <>
      {CROWD.map((c, i) => (
        <group
          key={i}
          ref={(el) => {
            if (el) g.current[i] = el;
          }}
        >
          <Walker
            parts={parts}
            distance={() =>
              crowdT(i) * Math.hypot(CROWD_WALK, c.x * 0.4) + i * 0.37
            }
            cloak={c.hero ? yellow : stone}
            scale={1.15}
          />
        </group>
      ))}
      <group position={[0, 4.5, STAGE.gather - 6]} scale={2.4}>
        <Part parts={parts} name="Window" scale={2} />
      </group>
    </>
  );
}

/** 基板。中央のチップの四辺から配線が伸び（S.wire）、信号の粒が走る（S.pulse） */
const PCB = (() => {
  const r = (i: number) => (((Math.sin(i * 127.1) * 43758.5453) % 1) + 1) % 1;
  const paths: THREE.Vector2[][] = [];
  let n = 0;
  for (const [dx, dz] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    for (let k = 0; k < 9; k++, n++) {
      const off = (k - 4) * 0.36,
        px = -dz,
        pz = dx,
        s = Math.sign(off),
        far = Math.abs(k - 4);
      const a = new THREE.Vector2(dx * 1.6 + px * off, dz * 1.6 + pz * off);
      // 外側のピンほど早く曲がり、長く斜めに広がる → 配線どうしが交差しない
      const b = a
        .clone()
        .add(new THREE.Vector2(dx, dz).multiplyScalar(0.4 + (4 - far) * 0.25));
      const c = b
        .clone()
        .add(
          new THREE.Vector2(dx + px * s, dz + pz * s).multiplyScalar(
            far * 0.55,
          ),
        );
      const d = c
        .clone()
        .add(new THREE.Vector2(dx, dz).multiplyScalar(3 + r(n) * 10));
      paths.push([a, b, c, d]);
    }
  }
  const segs = paths.flatMap((p, pi) => {
    const lens = p.slice(1).map((q, i) => q.distanceTo(p[i]));
    const total = lens.reduce((x, y) => x + y, 0);
    let acc = 0;
    return lens.map((len, i) => {
      const f0 = acc / total;
      acc += len;
      return { a: p[i], b: p[i + 1], len, f0, f1: acc / total, pi };
    });
  });
  return { paths, segs, delay: paths.map((_, i) => r(i + 300) * 0.4) };
})();

function pointOn(path: THREE.Vector2[], f: number, out: THREE.Vector3) {
  const lens = path.slice(1).map((q, i) => q.distanceTo(path[i]));
  let d = f * lens.reduce((x, y) => x + y, 0);
  for (let i = 0; i < lens.length; i++) {
    if (d <= lens[i] || i === lens.length - 1) {
      const k = Math.min(1, d / lens[i]);
      return out.set(
        THREE.MathUtils.lerp(path[i].x, path[i + 1].x, k),
        0.09,
        THREE.MathUtils.lerp(path[i].y, path[i + 1].y, k),
      );
    }
    d -= lens[i];
  }
  return out;
}

function PcbStage({ parts }: { parts: Parts }) {
  const traces = useRef<THREE.InstancedMesh>(null);
  const pulses = useRef<THREE.InstancedMesh>(null);
  const tmp = useMemo(
    () => ({
      m: new THREE.Matrix4(),
      q: new THREE.Quaternion(),
      p: new THREE.Vector3(),
      s: new THREE.Vector3(),
      y: new THREE.Vector3(0, 1, 0),
    }),
    [],
  );
  const flow = useRef(0);
  useOverlayLayer(pulses);
  useFrame((_, dt) => {
    flow.current +=
      Math.min(dt, 0.05) * (0.25 + S.pulse * 1.2) * (reducedMotion ? 0 : 1);
    const reveal = (pi: number) =>
      THREE.MathUtils.clamp(S.wire * 1.5 - PCB.delay[pi], 0, 1);
    const tr = traces.current;
    if (tr) {
      PCB.segs.forEach((g, i) => {
        const vis =
          THREE.MathUtils.clamp((reveal(g.pi) - g.f0) / (g.f1 - g.f0), 0, 1) *
          g.len;
        const dx = g.b.x - g.a.x,
          dz = g.b.y - g.a.y;
        tmp.q.setFromAxisAngle(tmp.y, -Math.atan2(dz, dx));
        tmp.p.set(
          g.a.x + ((dx / g.len) * vis) / 2,
          0.05,
          g.a.y + ((dz / g.len) * vis) / 2,
        );
        tmp.s.set(Math.max(vis, 0.0001), 1, 1);
        tr.setMatrixAt(i, tmp.m.compose(tmp.p, tmp.q, tmp.s));
      });
      tr.instanceMatrix.needsUpdate = true;
    }
    const pu = pulses.current;
    if (pu) {
      PCB.paths.forEach((path, i) => {
        const f = (flow.current + PCB.delay[i] * 2.5) % 1;
        const on = S.wire > 0.6 && f < reveal(i);
        pointOn(path, f, tmp.p);
        tmp.s.setScalar(on ? 0.14 : 0.0001);
        tmp.q.identity();
        pu.setMatrixAt(i, tmp.m.compose(tmp.p, tmp.q, tmp.s));
      });
      pu.instanceMatrix.needsUpdate = true;
    }
  });
  const ends = PCB.paths.map((p) => p[3]);
  return (
    <group position={[0, 0, STAGE.pcb]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={dark}>
        <planeGeometry args={[60, 60]} />
      </mesh>
      <Part parts={parts} name="Chip" scale={3} position={[0, 0.02, 0]} />
      <instancedMesh
        ref={traces}
        args={[undefined, undefined, PCB.segs.length]}
        material={yellow}
        frustumCulled={false}
      >
        <boxGeometry args={[1, 0.05, 0.13]} />
      </instancedMesh>
      <instancedMesh
        ref={pulses}
        args={[undefined, undefined, PCB.paths.length]}
        frustumCulled={false}
      >
        <sphereGeometry args={[1, 10, 8]} />
        <meshBasicMaterial color={COLORS.paper} />
      </instancedMesh>
      {ends.map((e, i) => (
        <mesh key={i} position={[e.x, 0.05, e.y]} material={yellow}>
          <cylinderGeometry args={[0.22, 0.22, 0.08, 14]} />
        </mesh>
      ))}
      <Part
        parts={parts}
        name="ESP32"
        position={[ends[4].x + 2.2, 0.05, ends[4].y]}
        rotation={[0, Math.PI / 2, 0]}
        scale={1.1}
      />
      {[13, 22, 31].map((i) => (
        <Part
          key={i}
          parts={parts}
          name="Chip"
          mat={i === 22 ? red : stone}
          position={[ends[i].x * 1.1, 0.02, ends[i].y * 1.1]}
          scale={1.4}
        />
      ))}
    </group>
  );
}

/* ---------- カメラと後処理 ---------- */

const look = new THREE.Vector3();

function Director({ pass }: { pass: ComicPass }) {
  const { size, gl, scene, camera } = useThree();
  const floor = useRef<THREE.Mesh>(null);
  useEffect(() => {
    const dpr = gl.getPixelRatio();
    pass.setSize(Math.floor(size.width * dpr), Math.floor(size.height * dpr));
  }, [size, gl, pass]);
  useFrame(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const c = S.cam;
    const k = t(),
      sh = S.shake * 0.12;
    cam.position.set(
      c.x + Math.sin(k * 47) * sh,
      c.y + Math.sin(k * 61 + 1) * sh,
      c.z,
    );
    cam.lookAt(look.set(c.tx, c.ty, c.tz));
    cam.rotateZ(c.roll);
    if (cam.fov !== c.fov) {
      cam.fov = c.fov;
      cam.updateProjectionMatrix();
    }
    if (floor.current) floor.current.visible = S.floor > 0.5;
    pass.uniforms.fogNear.value = S.fog.near;
    pass.uniforms.fogFar.value = S.fog.far;
    pass.uniforms.uStyle.value = S.style;
    pass.uniforms.uGlitch.value = S.glitch;
    pass.uniforms.uRgb.value = S.rgb;
    pass.uniforms.uPixel.value = S.pixel;
    pass.uniforms.uTime.value = performance.now() / 1000;
    pass.render(gl, scene, cam);
  }, 1); // priority > 0 なので R3F の通常描画は止まり、こちらが描く
  return (
    <mesh
      ref={floor}
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, 0, -260]}
      material={stone}
    >
      <planeGeometry args={[400, 600]} />
    </mesh>
  );
}

function Scene({ pass }: { pass: ComicPass }) {
  const gltfs = useLoader(
    GLTFLoader,
    ["/models/world.glb", "/models/figures.glb"],
    (loader) => {
      const draco = new DRACOLoader();
      draco.setDecoderPath("/draco/"); // public/draco（three 付属のデコーダ）
      loader.setDRACOLoader(draco);
    },
  );
  const parts = useMemo(() => {
    const out: Parts = {};
    for (const g of gltfs)
      g.scene.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) out[o.name] = o as THREE.Mesh;
      });
    return out;
  }, [gltfs]);
  return (
    <>
      <ambientLight intensity={0.55} />
      <directionalLight position={[-6, 10, 8]} intensity={2.3} />
      <CoreStage parts={parts} />
      <CanSatStage parts={parts} />
      <Esp32Stage parts={parts} />
      <KernelStage parts={parts} />
      <StreamStage parts={parts} />
      <CrtStage parts={parts} />
      <WindowsStage parts={parts} />
      <GatherStage parts={parts} />
      <PcbStage parts={parts} />
      <Director pass={pass} />
    </>
  );
}

/** 画面全体に固定する 1 枚のキャンバス（背景は透明）。中身はスクロールの共有状態 S に従って動く */
export default function World() {
  const mobile = isMobile();
  const pass = useMemo(() => new ComicPass(mobile), [mobile]);
  useEffect(() => () => pass.dispose(), [pass]);
  return (
    <Canvas
      flat
      dpr={mobile ? [1, 1.5] : [1, 2]}
      gl={{
        antialias: false,
        alpha: true,
        powerPreference: "high-performance",
      }}
      onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
      camera={{ fov: 40, near: 0.1, far: 90, position: [0, 3, 9] }}
    >
      <Scene pass={pass} />
    </Canvas>
  );
}
