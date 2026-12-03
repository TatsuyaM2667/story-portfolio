import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { ComicPass } from '../three/ComicPass';
import { isMobile, reducedMotion } from '../hooks/useReducedMotion';
import { S, STAGE, COLORS } from './state';

/* Blender（blender/build_assets.py）で作ったモデル。名前で取り出す */
type Parts = Record<string, THREE.Mesh>;

const stone = new THREE.MeshLambertMaterial({ color: '#ffffff' });
const red = new THREE.MeshLambertMaterial({ color: COLORS.red });
const ame = new THREE.MeshLambertMaterial({ color: COLORS.ame });
const yellow = new THREE.MeshLambertMaterial({ color: COLORS.yellow });
const dark = new THREE.MeshLambertMaterial({ color: '#3a3a3a' });
const ink = new THREE.MeshBasicMaterial({ color: COLORS.ink });
const floor = new THREE.MeshLambertMaterial({ color: '#ffffff' }); // 色は毎フレーム背景色に合わせる

/** 名前のモデルを材質を差し替えて複製する */
function Part({ parts, name, mat = stone, ...props }: { parts: Parts; name: string; mat?: THREE.Material } & JSX.IntrinsicElements['group']) {
  const src = parts[name];
  return (
    <group {...props}>
      <mesh geometry={src.geometry} material={mat} rotation={src.rotation} />
    </group>
  );
}

type Pose = 'stand' | 'kneel' | 'reach' | 'wind';

/** blender/build_figures.py で布を落としたマントの人物。正面は +z */
function Figure({ parts, pose, cloak = yellow, body = dark, ...props }: { parts: Parts; pose: Pose; cloak?: THREE.Material; body?: THREE.Material } & JSX.IntrinsicElements['group']) {
  return (
    <group {...props}>
      <mesh geometry={parts[`Fig_${pose}_cloak`].geometry} material={cloak} />
      <mesh geometry={parts[`Fig_${pose}_body`].geometry} material={body} />
    </group>
  );
}

/** 歩きのコマ（build_figures.py の Walk_0..11）。STRIDE は 1 周期で進む距離（モデルの縮尺 1 のとき） */
const WALK_FRAMES = 12, STRIDE = 1.344;

/** 進んだ距離からコマを選ぶので、足が地面を滑らない。distance はワールド単位 */
function Walker({ parts, distance, scale = 1, cloak = yellow, body = dark, ...props }: {
  parts: Parts; distance: () => number; scale?: number; cloak?: THREE.Material; body?: THREE.Material;
} & JSX.IntrinsicElements['group']) {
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

function CanSatStage({ parts }: { parts: Parts }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!g.current) return;
    const t = reducedMotion ? 0 : clock.elapsedTime;
    g.current.rotation.y = S.spin + t * 0.25;
    g.current.position.y = 2.2 + Math.sin(t * 0.8) * 0.15;
    g.current.rotation.z = Math.sin(t * 0.6) * 0.06;
  });
  return (
    <group position={[0, 0, STAGE.cansat]}>
      <group ref={g}>
        <Part parts={parts} name="Parachute" mat={red} position={[0, 2.1, 0]} scale={1.5} />
        <Part parts={parts} name="CanSat" position={[0, -0.4, 0]} scale={1.6} />
      </group>
      <Figure parts={parts} pose="stand" position={[-2.4, 0, 2.2]} rotation={[0, Math.PI * 0.82, 0]} scale={1.5} />
    </group>
  );
}

const STEP_RISE = 0.32, STEP_DEPTH = 0.7, STEPS = 14;

function StairsStage({ parts }: { parts: Parts }) {
  const walker = useRef<THREE.Group>(null);
  const kneeler = useRef<THREE.Group>(null);
  useFrame(() => {
    const d = Math.min(S.walk, 1) * (STEPS - 1) * STEP_DEPTH; // 階段を進んだ距離
    if (walker.current) {
      walker.current.position.set(0.4, Math.floor(d / STEP_DEPTH + 1) * STEP_RISE, -d - 0.3);
      walker.current.visible = S.walk < 1;
    }
    if (kneeler.current) kneeler.current.visible = S.walk >= 1; // 上りきったら膝をつく
  });
  return (
    <group position={[0, 0, STAGE.stairs]}>
      <Part parts={parts} name="Stairs" rotation={[0, Math.PI, 0]} />
      {[-1, 1].flatMap((sx) => [0, 1, 2, 3].map((i) => (
        <Part key={`${sx}${i}`} parts={parts} name="Column" position={[sx * 5.2, i * 0.32 * 3.5, -1 - i * 3]} />
      )))}
      <group ref={walker}>
        <Walker parts={parts} distance={() => Math.min(S.walk, 1) * (STEPS - 1) * STEP_DEPTH} rotation={[0, Math.PI, 0]} scale={1.15} />
      </group>
      <group ref={kneeler} position={[0.4, STEPS * STEP_RISE, -STEPS * STEP_DEPTH - 0.8]}>
        <Figure parts={parts} pose="kneel" rotation={[0, Math.PI, 0]} scale={1.15} />
      </group>
      <Part parts={parts} name="Sun" mat={red} position={[0, 10, -42]} scale={3.2} />
    </group>
  );
}

function Esp32Stage({ parts }: { parts: Parts }) {
  const g = useRef<THREE.Group>(null);
  const hand = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = reducedMotion ? 0 : clock.elapsedTime;
    if (g.current) g.current.rotation.y = S.spin * 0.25 + Math.sin(t * 0.5) * 0.08;
    if (hand.current) hand.current.position.x = 2.4 - S.reach * 1.25 + Math.sin(t * 0.9) * 0.02;
  });
  return (
    <group position={[0, 1.2, STAGE.esp32]}>
      <group ref={g} rotation={[0.9, 0, 0]}>
        <Part parts={parts} name="ESP32" scale={1.6} />
      </group>
      {/* 寄りの手（blender/build_figures.py の Hand_*）。指先が -x を向く */}
      <group ref={hand} position={[2.4, 0.55, 0.9]} rotation={[0.15, -Math.PI / 2, 0.1]} scale={9}>
        <mesh geometry={parts.Hand_skin.geometry} material={stone} />
        <mesh geometry={parts.Hand_sleeve.geometry} material={yellow} />
      </group>
    </group>
  );
}

function ArchesStage({ parts }: { parts: Parts }) {
  return (
    <group position={[0, 0, STAGE.arches]}>
      {Array.from({ length: 8 }, (_, i) => <Part key={i} parts={parts} name="Arch" position={[0, 0, -i * 5.5]} />)}
      <Part parts={parts} name="Sun" mat={red} position={[0, 3.2, -30]} scale={0.62} />
      <Figure parts={parts} pose="wind" cloak={ink} body={ink} position={[0, 0, -27]} rotation={[0, 0.25, 0]} scale={1.45} />
    </group>
  );
}

function HallStage({ parts }: { parts: Parts }) {
  return (
    <group position={[0, 0, STAGE.hall]}>
      {Array.from({ length: 6 }, (_, r) => [-3, -1, 1, 3].map((c) => (
        <Part key={`${r}${c}`} parts={parts} name="Column" mat={red} position={[c * 3.4 + (r % 2) * 0.6, 0, -r * 4.8]} scale={[1, 1.3, 1]} />
      )))}
      <Figure parts={parts} pose="stand" position={[0.4, 0, -13]} rotation={[0, Math.PI, 0]} />
    </group>
  );
}

function AltarStage({ parts }: { parts: Parts }) {
  const core = useRef<THREE.Mesh>(null);
  useFrame(() => {
    if (!core.current) return;
    core.current.material = S.boot > 0.5 ? ame : stone;
    core.current.parent!.position.y = S.boot * 0.6; // 起動すると少し浮く
  });
  return (
    <group position={[0, 0, STAGE.altar]}>
      <Part parts={parts} name="Altar" position={[0, 0, -2]} />
      {[-3, 3].map((x) => <Part key={x} parts={parts} name="Monolith" position={[x, 0, -6]} />)}
      <group position={[0, 0, -6]}><mesh ref={core} geometry={parts.Monolith.geometry} material={stone} /></group>
      {[-1, 1].flatMap((sx) => [0, 1, 2].map((i) => (
        <Part key={`${sx}${i}`} parts={parts} name="Column" mat={red} position={[sx * 7, 0, -i * 5]} />
      )))}
      <Figure parts={parts} pose="stand" position={[-0.9, 0, 1.6]} rotation={[0, Math.PI * 1.08, 0]} scale={1.2} />
    </group>
  );
}

/** 柱が砕けて落ちる。破片ごとに落ちる向きと始まりをずらす */
function CollapseStage({ parts }: { parts: Parts }) {
  const frags = useMemo(() => Object.values(parts).filter((m) => m.name.startsWith('Frag_')), [parts]);
  const pieces = useRef<THREE.Group[]>([]);
  const rnd = useMemo(() => frags.map((_, k) => ({
    delay: (frags.length - 1 - k) * 0.08, // 上の破片から落ちる
    dir: new THREE.Vector3((k % 2 ? 1 : -1) * (0.6 + k * 0.25), 0, 0.8 + (k % 3) * 0.4),
    spin: new THREE.Vector3(0.9 + k * 0.3, k * 0.4, (k % 2 ? -1 : 1) * (1.2 + k * 0.2)),
  })), [frags]);
  useFrame(() => {
    pieces.current.forEach((g, i) => {
      if (!g) return;
      const src = frags[i % frags.length];
      const r = rnd[i % frags.length];
      const t = THREE.MathUtils.clamp((S.collapse - r.delay) / 0.6, 0, 1);
      const fall = t * t;
      const y0 = src.position.y;
      g.position.set(src.position.x + r.dir.x * fall * 3, Math.max(y0 - fall * (y0 + 1.5), 0.6 - (1 - t) * 0), src.position.z + r.dir.z * fall * 3);
      g.rotation.set(r.spin.x * fall, r.spin.y * fall, r.spin.z * fall);
    });
  });
  return (
    <group position={[0, 0, STAGE.collapse]}>
      {[-1, 1].map((sx) => (
        <group key={sx} position={[sx * 2.6, 0, -3]}>
          {frags.map((m, k) => (
            <group key={m.name} ref={(el) => { if (el) pieces.current[(sx > 0 ? frags.length : 0) + k] = el; }}>
              <mesh geometry={m.geometry} material={stone} />
            </group>
          ))}
        </group>
      ))}
      {[-1, 1].flatMap((sx) => [0, 1, 2, 3].map((i) => (
        <Part key={`${sx}${i}`} parts={parts} name="Column" position={[sx * 6.5, 0, -6 - i * 5]} />
      )))}
    </group>
  );
}

function TempleStage({ parts }: { parts: Parts }) {
  const l = useRef<THREE.Group>(null);
  const r = useRef<THREE.Group>(null);
  useFrame(() => {
    const a = S.door * 1.7;
    if (l.current) l.current.rotation.y = a;
    if (r.current) r.current.rotation.y = -a;
  });
  const dl = parts.DoorL, dr = parts.DoorR;
  return (
    <group position={[0, 0, STAGE.temple]} rotation={[0, Math.PI, 0]}>
      <Part parts={parts} name="Temple" />
      {[-5.6, -3.4, -1.2, 1.2, 3.4, 5.6].map((x) => <Part key={x} parts={parts} name="Column" position={[x, 1.2, -3.6]} />)}
      <group ref={l} position={dl.position}><mesh geometry={dl.geometry} material={red} /></group>
      <group ref={r} position={dr.position}><mesh geometry={dr.geometry} material={red} /></group>
      {/* 扉の奥（開くと赤が覗く） */}
      <mesh position={[0, 3.8, 4.2]} material={red}><planeGeometry args={[4, 5.4]} /></mesh>
    </group>
  );
}

/** 神殿へ歩いて集まる人たち（主人公だけ黄色） */
const CROWD: { x: number; z: number; hero?: boolean }[] = [
  { x: -3.2, z: 9 }, { x: -1.4, z: 11.5 }, { x: 0.3, z: 8, hero: true }, { x: 1.9, z: 12 }, { x: 3.6, z: 10 },
];
const crowdT = (i: number) => THREE.MathUtils.clamp(S.gather * 1.3 - i * 0.06, 0, 1);
const CROWD_WALK = 4.5; // 神殿へ進む距離

function Crowd({ parts }: { parts: Parts }) {
  const g = useRef<THREE.Group[]>([]);
  useFrame(() => {
    g.current.forEach((o, i) => {
      if (!o) return;
      const c = CROWD[i];
      const t = crowdT(i);
      o.position.set(c.x * (1 - t * 0.35), 0, STAGE.temple + c.z - t * CROWD_WALK);
      o.rotation.y = Math.PI + Math.atan2(c.x * 0.35, CROWD_WALK); // 中央へ寄りながら進む向き
    });
  });
  return (
    <>
      {CROWD.map((c, i) => (
        <group key={i} ref={(el) => { if (el) g.current[i] = el; }}>
          <Walker parts={parts} distance={() => crowdT(i) * Math.hypot(CROWD_WALK, c.x * 0.35) + i * 0.37} cloak={c.hero ? yellow : stone} scale={1.15} />
        </group>
      ))}
    </>
  );
}

/* ---------- カメラと後処理 ---------- */

const look = new THREE.Vector3();
const bg = new THREE.Color();

function Director({ pass }: { pass: ComicPass }) {
  const { size, gl, scene, camera } = useThree();
  useEffect(() => {
    const dpr = gl.getPixelRatio();
    pass.setSize(Math.floor(size.width * dpr), Math.floor(size.height * dpr));
  }, [size, gl, pass]);
  useFrame(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const c = S.cam;
    cam.position.set(c.x, c.y, c.z);
    cam.lookAt(look.set(c.tx, c.ty, c.tz));
    cam.rotateZ(c.roll);
    if (cam.fov !== c.fov) { cam.fov = c.fov; cam.updateProjectionMatrix(); }
    bg.setRGB(S.bg.r, S.bg.g, S.bg.b, THREE.SRGBColorSpace); // hex 由来の値をリニアに直す
    floor.color.copy(bg);
    pass.uniforms.uBg.value.copy(bg);
    pass.uniforms.fogNear.value = S.fog.near;
    pass.uniforms.fogFar.value = S.fog.far;
    pass.render(gl, scene, cam);
  }, 1); // priority > 0 なので R3F の通常描画は止まり、こちらが描く
  return null;
}

function Scene({ pass }: { pass: ComicPass }) {
  const gltfs = useLoader(GLTFLoader, ['/models/world.glb', '/models/figures.glb'], (loader) => {
    const draco = new DRACOLoader();
    draco.setDecoderPath('/draco/'); // public/draco（three 付属のデコーダ）
    loader.setDRACOLoader(draco);
  });
  const parts = useMemo(() => {
    const out: Parts = {};
    for (const g of gltfs) g.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) out[o.name] = o as THREE.Mesh; });
    return out;
  }, [gltfs]);
  return (
    <>
      <ambientLight intensity={0.55} />
      <directionalLight position={[-6, 10, 8]} intensity={2.3} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -280]} material={floor}>
        <planeGeometry args={[400, 700]} />
      </mesh>
      <CanSatStage parts={parts} />
      <StairsStage parts={parts} />
      <Esp32Stage parts={parts} />
      <ArchesStage parts={parts} />
      <HallStage parts={parts} />
      <AltarStage parts={parts} />
      <CollapseStage parts={parts} />
      <TempleStage parts={parts} />
      <Crowd parts={parts} />
      <Director pass={pass} />
    </>
  );
}

/** 画面全体に固定する 1 枚のキャンバス。中身はスクロールの共有状態 S に従って動く */
export default function World() {
  const mobile = isMobile();
  const pass = useMemo(() => new ComicPass(mobile), [mobile]);
  useEffect(() => () => pass.dispose(), [pass]);
  return (
    <Canvas
      flat
      dpr={mobile ? [1, 1.5] : [1, 2]}
      gl={{ antialias: false, powerPreference: 'high-performance' }}
      camera={{ fov: 40, near: 0.1, far: 90, position: [0, 2, 10] }}
    >
      <Scene pass={pass} />
    </Canvas>
  );
}
