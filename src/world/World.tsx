import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { ComicPass } from '../three/ComicPass';
import { Rain } from '../three/Rain';
import { isMobile, reducedMotion } from '../hooks/useReducedMotion';
import { S, STAGE, COLORS } from './state';

/* Blender（blender/build_assets.py）で作ったモデル。名前で取り出す */
type Parts = Record<string, THREE.Mesh>;

const stone = new THREE.MeshLambertMaterial({ color: '#ffffff' });
const red = new THREE.MeshLambertMaterial({ color: COLORS.red });
const ame = new THREE.MeshBasicMaterial({ color: COLORS.ame });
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
    </group>
  );
}

function StairsStage({ parts }: { parts: Parts }) {
  return (
    <group position={[0, 0, STAGE.stairs]}>
      <Part parts={parts} name="Stairs" rotation={[0, Math.PI, 0]} />
      {[-1, 1].flatMap((sx) => [0, 1, 2, 3].map((i) => (
        <Part key={`${sx}${i}`} parts={parts} name="Column" position={[sx * 5.2, i * 0.32 * 3.5, -1 - i * 3]} />
      )))}
      <Part parts={parts} name="Sun" mat={red} position={[0, 10, -42]} scale={3.2} />
    </group>
  );
}

function Esp32Stage({ parts }: { parts: Parts }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (g.current) g.current.rotation.y = S.spin * 0.6 + (reducedMotion ? 0 : Math.sin(clock.elapsedTime * 0.5) * 0.25);
  });
  return (
    <group position={[0, 1.2, STAGE.esp32]}>
      <group ref={g} rotation={[0.9, 0, 0]}>
        <Part parts={parts} name="ESP32" scale={1.6} />
      </group>
    </group>
  );
}

function ArchesStage({ parts }: { parts: Parts }) {
  return (
    <group position={[0, 0, STAGE.arches]}>
      {Array.from({ length: 8 }, (_, i) => <Part key={i} parts={parts} name="Arch" position={[0, 0, -i * 5.5]} />)}
    </group>
  );
}

function HallStage({ parts }: { parts: Parts }) {
  return (
    <group position={[0, 0, STAGE.hall]}>
      {Array.from({ length: 6 }, (_, r) => [-3, -1, 1, 3].map((c) => (
        <Part key={`${r}${c}`} parts={parts} name="Column" mat={red} position={[c * 3.4 + (r % 2) * 0.6, 0, -r * 4.8]} scale={[1, 1.3, 1]} />
      )))}
    </group>
  );
}

function AltarStage({ parts }: { parts: Parts }) {
  return (
    <group position={[0, 0, STAGE.altar]}>
      <Part parts={parts} name="Altar" position={[0, 0, -2]} />
      {[-3, 0, 3].map((x) => <Part key={x} parts={parts} name="Monolith" position={[x, 0, -6]} />)}
      {[-1, 1].flatMap((sx) => [0, 1, 2].map((i) => (
        <Part key={`${sx}${i}`} parts={parts} name="Column" mat={red} position={[sx * 7, 0, -i * 5]} />
      )))}
    </group>
  );
}

function PourStage({ parts }: { parts: Parts }) {
  const can = useRef<THREE.Group>(null);
  const stream = useRef<THREE.Mesh>(null);
  const water = useRef<THREE.Mesh>(null);
  useFrame(() => {
    const p = S.pour;
    if (can.current) can.current.rotation.z = Math.min(p * 2.2, 1) * 2.0; // 缶が傾く
    const flowing = THREE.MathUtils.clamp((p - 0.4) / 0.1, 0, 1);
    if (stream.current) stream.current.scale.set(flowing, 1, flowing);
    const fill = THREE.MathUtils.clamp((p - 0.45) / 0.5, 0, 1);
    if (water.current) {
      water.current.scale.y = Math.max(fill, 0.001);
      water.current.position.y = 0.12 + fill * 0.8;
    }
  });
  return (
    <group position={[0, 0, STAGE.pour]}>
      <group ref={can} position={[0.55, 2.5, 0]}>
        <Part parts={parts} name="CanSat" position={[0, -0.05, 0]} rotation={[0, 0, 0]} scale={1.2} />
      </group>
      {/* 傾いた缶の口（x≈-0.4, y≈2.05）からグラスの底へ */}
      <mesh ref={stream} material={ame} position={[-0.4, 1.2, 0]}>
        <cylinderGeometry args={[0.045, 0.07, 1.7, 12]} />
      </mesh>
      <Part parts={parts} name="Glass" position={[-0.4, 0, 0]} scale={[1.6, 1.8, 1.6]} />
      <mesh ref={water} material={ame} position={[-0.4, 0.5, 0]}>
        <cylinderGeometry args={[0.58, 0.56, 1.6, 32]} />
      </mesh>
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

/* ---------- カメラと後処理 ---------- */

const look = new THREE.Vector3();
const bg = new THREE.Color();

function Director({ pass }: { pass: ComicPass }) {
  const { size, gl, scene, camera } = useThree();
  const rain = useRef<THREE.Group>(null);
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
    if (rain.current) {
      rain.current.visible = S.rain > 0.01;
      rain.current.position.set(c.x, c.y - 6, c.z);
      rain.current.scale.setScalar(1);
    }
    pass.render(gl, scene, cam);
  }, 1); // priority > 0 なので R3F の通常描画は止まり、こちらが描く
  return (
    <group ref={rain}>
      <Rain count={isMobile() ? 300 : 900} area={[26, 16, 22]} center={[0, 6, -14]} />
    </group>
  );
}

function Scene({ pass }: { pass: ComicPass }) {
  const gltf = useLoader(GLTFLoader, '/models/world.glb');
  const parts = useMemo(() => {
    const out: Parts = {};
    gltf.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) out[o.name] = o as THREE.Mesh; });
    return out;
  }, [gltf]);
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
      <PourStage parts={parts} />
      <CollapseStage parts={parts} />
      <TempleStage parts={parts} />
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
