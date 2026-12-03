import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { ComicPass } from './ComicPass';
import { Rain } from './Rain';
import { useInView } from '../hooks/useInView';
import { isMobile, reducedMotion } from '../hooks/useReducedMotion';
import { cloakDataUrl } from '../components/Cloak';
import { probeSlot, type SlotId } from '../assets/manifest';

export type Progress = { p: number };
export type Variant = 'corridor' | 'ame' | 'gathering';

const C = { ink: '#0b0b0d', paper: '#f3efe6', red: '#d4121e', ame: '#3aa7e8', yellow: '#e0a526' };
const WHITE = new THREE.MeshLambertMaterial({ color: '#ffffff' });

/* ---------- プリミティブ ---------- */

function Pillar({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.2, 0]} material={WHITE}><boxGeometry args={[1.2, 0.4, 1.2]} /></mesh>
      <mesh position={[0, 3.4, 0]} material={WHITE}><cylinderGeometry args={[0.36, 0.42, 6, 14]} /></mesh>
      <mesh position={[0, 6.55, 0]} material={WHITE}><boxGeometry args={[1.1, 0.3, 1.1]} /></mesh>
    </group>
  );
}

function Floor({ color = '#9a9a9a' }) {
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, 0, -30]}>
      <planeGeometry args={[60, 140]} />
      <meshLambertMaterial color={color} />
    </mesh>
  );
}

function Stairs({ steps = 12, position = [0, 0, -14] as [number, number, number] }) {
  return (
    <group position={position}>
      {Array.from({ length: steps }, (_, i) => (
        <mesh key={i} position={[0, 0.25 + i * 0.5, -i * 0.8]} material={WHITE}>
          <boxGeometry args={[4, 0.5 + i * 1.0, 0.8]} />
        </mesh>
      ))}
    </group>
  );
}

/** 素材スロットに画像があればそれを、無ければ旅人 SVG を貼った板ポリ */
function Billboard({ slot, color, position, height = 2.2, staff = true, name }: {
  slot: SlotId; color: string; position: [number, number, number]; height?: number; staff?: boolean; name?: string;
}) {
  const ref = useRef<THREE.Mesh>(null);
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    let alive = true;
    probeSlot(slot).then((url) => {
      new THREE.TextureLoader().load(url ?? cloakDataUrl(color, C.ink, staff), (t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        if (alive) setTex(t);
      });
    });
    return () => { alive = false; };
  }, [slot, color, staff]);
  useLayoutEffect(() => { ref.current?.layers.set(ComicPass.OVERLAY); }, [tex]);
  if (!tex) return null;
  return (
    <mesh ref={ref} name={name} position={[position[0], position[1] + height / 2, position[2]]}>
      <planeGeometry args={[height * 0.625, height]} />
      <meshBasicMaterial map={tex} transparent alphaTest={0.4} />
    </mesh>
  );
}

/* ---------- 後処理とカメラ ---------- */

function Comic({ pass, onFrame }: { pass: ComicPass; onFrame: (cam: THREE.PerspectiveCamera, pass: ComicPass) => void }) {
  const { size, gl, scene, camera } = useThree();
  useEffect(() => {
    const dpr = gl.getPixelRatio();
    pass.setSize(Math.floor(size.width * dpr), Math.floor(size.height * dpr));
  }, [size, gl, pass]);
  useFrame(() => {
    onFrame(camera as THREE.PerspectiveCamera, pass);
    pass.render(gl, scene, camera as THREE.PerspectiveCamera);
  }, 1); // priority > 0 なので R3F の通常描画は止まり、こちらが描く
  return null;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/* ---------- 章ごとのシーン ---------- */

function CorridorScene({ progress, pass }: { progress: Progress; pass: ComicPass }) {
  const pillars = useMemo(() => Array.from({ length: 16 }, (_, i) => -i * 4.5), []);
  const sun = useRef<THREE.Mesh>(null);
  const bg = useMemo(() => [new THREE.Color(C.paper), new THREE.Color(C.red), new THREE.Color(C.ink)], []);
  return (
    <>
      <ambientLight intensity={0.55} />
      <directionalLight position={[6, 9, 4]} intensity={2.2} />
      <Floor />
      {pillars.map((z) => (
        <group key={z}>
          <Pillar position={[-3.2, 0, z]} />
          <Pillar position={[3.2, 0, z]} />
        </group>
      ))}
      <mesh ref={sun} position={[0, 7, -82]}>
        <sphereGeometry args={[7, 32, 16]} />
        <meshBasicMaterial color={C.red} />
      </mesh>
      <Comic pass={pass} onFrame={(cam) => {
        const p = progress.p;
        cam.position.set(Math.sin(p * 9) * 0.4, 1.7 + Math.sin(p * 30) * 0.06, lerp(6, -58, p));
        cam.lookAt(0, 2.4, cam.position.z - 10);
        // 柱を抜けるたびに背景が 白 → 赤 → 黒
        pass.uniforms.uBg.value.copy(bg[p < 0.34 ? 0 : p < 0.67 ? 1 : 2]);
        pass.uniforms.uAccent.value.set(p < 0.34 || p >= 0.67 ? C.red : C.ink);
      }} />
    </>
  );
}

function AmeScene({ progress, pass }: { progress: Progress; pass: ComicPass }) {
  const pillars = useMemo(() => Array.from({ length: 9 }, (_, i) => i), []);
  return (
    <>
      <ambientLight intensity={0.6} />
      <directionalLight position={[-5, 10, 6]} intensity={2.1} />
      <Floor color="#b4b4b4" />
      {pillars.map((i) => <Pillar key={i} position={[-6 + (i % 2) * -1.5, 0, -2 - i * 5]} />)}
      {pillars.map((i) => <Pillar key={`r${i}`} position={[6 + (i % 2) * 1.5, 0, -4 - i * 5]} />)}
      <Stairs />
      <mesh position={[0, 15, -40]}>
        <sphereGeometry args={[4, 32, 16]} />
        <meshBasicMaterial color={C.ame} />
      </mesh>
      <Billboard slot="ch6/traveler" color={C.ame} position={[0, 0, -11]} height={2.6} />
      <Rain count={isMobile() ? 260 : 700} />
      <Comic pass={pass} onFrame={(cam, ps) => {
        const p = progress.p;
        cam.position.set(lerp(-2.5, 1.2, p), lerp(1.4, 3.2, p), lerp(4, -3, p));
        cam.lookAt(0, lerp(2.2, 5, p), -14);
        ps.uniforms.uBg.value.set(C.paper);
        ps.uniforms.uAccent.value.set(C.ame);
      }} />
    </>
  );
}

const PEOPLE: [number, number, number][] = [[0.6, 0, -6], [-1.6, 0, -9], [2.2, 0, -12], [-0.4, 0, -15], [1.4, 0, -19], [-2.4, 0, -22], [0.2, 0, -26]];

function GatheringScene({ progress, pass }: { progress: Progress; pass: ComicPass }) {
  const pillars = useMemo(() => Array.from({ length: 10 }, (_, i) => -i * 4.5), []);
  const group = useRef<THREE.Group>(null);
  return (
    <>
      <ambientLight intensity={0.6} />
      <directionalLight position={[5, 9, 5]} intensity={2} />
      <Floor color="#a8a8a8" />
      {pillars.map((z) => (
        <group key={z}>
          <Pillar position={[-3.6, 0, z]} />
          <Pillar position={[3.6, 0, z]} />
        </group>
      ))}
      <group ref={group}>
        {PEOPLE.map((pos, i) => <Billboard key={i} slot="ch7/person" color={i === 0 ? C.red : C.ink} position={pos} staff={i === 0} name={String(i)} />)}
      </group>
      <Comic pass={pass} onFrame={(cam, ps) => {
        const p = progress.p;
        // 人影が1人ずつ増える
        group.current?.children.forEach((c) => { c.visible = p * (PEOPLE.length + 0.5) > Number(c.name); });
        cam.position.set(0, 1.8, lerp(4, 0, p));
        cam.lookAt(0, 1.9, -20);
        ps.uniforms.uBg.value.set(C.paper);
        ps.uniforms.uAccent.value.set(C.red);
      }} />
    </>
  );
}

/** 3D 線画ステージ。章のピン中は progress.p (0..1) を GSAP が書き換える */
export default function ComicStage({ variant, progress }: { variant: Variant; progress: Progress }) {
  const wrap = useRef<HTMLDivElement>(null);
  const inView = useInView(wrap, '100px');
  const mobile = isMobile();
  const pass = useMemo(() => new ComicPass(mobile), [mobile]);
  useEffect(() => () => pass.dispose(), [pass]);
  const Scene = variant === 'corridor' ? CorridorScene : variant === 'ame' ? AmeScene : GatheringScene;

  return (
    <div ref={wrap} style={{ position: 'absolute', inset: 0 }} aria-hidden="true">
      <Canvas
        flat
        dpr={mobile ? [1, 1.5] : [1, 2]}
        frameloop={!inView ? 'never' : reducedMotion ? 'demand' : 'always'}
        gl={{ antialias: false, powerPreference: 'high-performance' }}
        camera={{ fov: 55, near: 0.1, far: 140, position: [0, 1.7, 6] }}
      >
        <Scene progress={progress} pass={pass} />
      </Canvas>
    </div>
  );
}
