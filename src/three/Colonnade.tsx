import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { ComicPass } from './ComicPass';
import { Rain } from './Rain';
import { useInView } from '../hooks/useInView';
import { isMobile, reducedMotion } from '../hooks/useReducedMotion';
import { HeroSprite, type HeroSpriteHandle } from './HeroSprite';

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

const STEP_RISE = 0.42, STEP_DEPTH = 0.8, STAIRS_Z = -14, STEPS = 14;
/** 階段の上での床の高さ */
const stairY = (z: number) => {
  const i = Math.floor((STAIRS_Z + STEP_DEPTH / 2 - z) / STEP_DEPTH);
  return i < 0 ? 0 : STEP_RISE * (Math.min(i, STEPS - 1) + 1);
};

function Stairs({ steps = STEPS, position = [0, 0, STAIRS_Z] as [number, number, number] }) {
  return (
    <group position={position}>
      {Array.from({ length: steps }, (_, i) => (
        <mesh key={i} position={[0, (STEP_RISE * (i + 1)) / 2, -i * STEP_DEPTH]} material={WHITE}>
          <boxGeometry args={[4, STEP_RISE * (i + 1), STEP_DEPTH]} />
        </mesh>
      ))}
    </group>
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

const STRIDE = 1.4; // 一歩で進む距離

/** 主人公を床の上に立たせ、歩いた距離から歩行の姿勢を決める */
function placeHero(h: HeroSpriteHandle | null, x: number, z: number, height: number, cam: THREE.Camera, walked: number, amp = 1) {
  const o = h?.object;
  if (!o) return;
  o.position.set(x, stairY(z) + height / 2, z);
  o.rotation.y = Math.atan2(cam.position.x - x, cam.position.z - z); // いつもカメラの方を向く板
  h!.pose(walked / STRIDE, amp);
}

function CorridorScene({ progress, pass }: { progress: Progress; pass: ComicPass }) {
  const pillars = useMemo(() => Array.from({ length: 16 }, (_, i) => -i * 4.5), []);
  const hero = useRef<HeroSpriteHandle>(null);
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
      <mesh position={[0, 7, -82]}>
        <sphereGeometry args={[7, 32, 16]} />
        <meshBasicMaterial color={C.red} />
      </mesh>
      <HeroSprite ref={hero} outfit="uniform" flip />
      <Comic pass={pass} onFrame={(cam) => {
        const p = progress.p;
        const z = lerp(2, -54, p);
        // 主人公の斜め後ろからついていく
        cam.position.set(2.1, 1.9, z + 4.6);
        cam.lookAt(-0.2, 1.4, z - 4);
        placeHero(hero.current, 0, z, 2.4, cam, 2 - z, Math.min(1, p * 40, (1 - p) * 40));
        pass.uniforms.uBg.value.copy(bg[p < 0.34 ? 0 : p < 0.67 ? 1 : 2]);
        pass.uniforms.uAccent.value.set(p < 0.34 || p >= 0.67 ? C.red : C.ink);
      }} />
    </>
  );
}

function AmeScene({ progress, pass }: { progress: Progress; pass: ComicPass }) {
  const pillars = useMemo(() => Array.from({ length: 9 }, (_, i) => i), []);
  const hero = useRef<HeroSpriteHandle>(null);
  const rain = useRef<THREE.Group>(null);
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
      <HeroSprite ref={hero} outfit="hoodie" accent={C.ame} flip />
      <group ref={rain}><Rain count={isMobile() ? 260 : 700} area={RAIN_AREA} center={RAIN_CENTER} /></group>
      <Comic pass={pass} onFrame={(cam, ps) => {
        const p = progress.p;
        // 雨の中を歩き、階段を上っていく
        const z = lerp(-3, -22, p), y = stairY(z);
        cam.position.set(lerp(-3.2, -2.2, p), y + lerp(1.6, 2.6, p), z + lerp(6.5, 5, p));
        cam.lookAt(0, y + 1.6, z - 3);
        placeHero(hero.current, 0.2, z, 2.4, cam, -z, Math.min(1, p * 30, (1 - p) * 30));
        rain.current?.position.set(cam.position.x, y, cam.position.z); // 雨はカメラの前方 4〜24 の範囲だけに降らせる
        ps.uniforms.uBg.value.set(C.paper);
        ps.uniforms.uAccent.value.set(C.ame);
      }} />
    </>
  );
}

const RAIN_AREA: [number, number, number] = [22, 14, 20], RAIN_CENTER: [number, number, number] = [0, 6, -14];

const PEOPLE: [number, number][] = [[-1.6, -12], [2.2, -14], [-0.6, -17], [1.4, -20], [-2.4, -22], [0.4, -25]];

function GatheringScene({ progress, pass }: { progress: Progress; pass: ComicPass }) {
  const pillars = useMemo(() => Array.from({ length: 10 }, (_, i) => -i * 4.5), []);
  const hero = useRef<HeroSpriteHandle>(null);
  const people = useRef<(HeroSpriteHandle | null)[]>([]);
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
      <HeroSprite ref={hero} outfit="hoodie" accent={C.red} flip />
      {PEOPLE.map((_, i) => <HeroSprite key={i} ref={(h) => { people.current[i] = h; }} outfit="shadow" flip={i % 2 === 0} height={2.3 + (i % 3) * 0.1} />)}
      <Comic pass={pass} onFrame={(cam, ps) => {
        const p = progress.p;
        const z = lerp(0, -9, Math.min(1, p * 1.2));
        cam.position.set(2.4, 1.9, z + 5.5);
        cam.lookAt(-0.3, 1.5, z - 6);
        placeHero(hero.current, 0, z, 2.4, cam, -z, Math.min(1, p * 30, (0.83 - p) * 30));
        // 仲間が1人ずつ現れる
        PEOPLE.forEach(([x, pz], i) => {
          const h = people.current[i], o = h?.object;
          if (!o) return;
          o.visible = p * (PEOPLE.length + 1) > i + 0.6;
          placeHero(h, x, pz, 2.3 + (i % 3) * 0.1, cam, 0, 0);
        });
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
