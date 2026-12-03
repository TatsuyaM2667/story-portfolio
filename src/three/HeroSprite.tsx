import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { heroFrameUrls, SPRITE_FRAMES, type Outfit } from '../components/heroArt';
import { probeSlot, slotUrl } from '../assets/manifest';
import { ComicPass } from './ComicPass';

export type HeroSpriteHandle = {
  /** phase = 歩数、amp = 0 で直立 */
  pose: (phase: number, amp: number) => void;
  object: THREE.Mesh | null;
};

/**
 * 3D 空間を歩く主人公（板ポリ）。ComicPass の上書きレイヤーに描く。
 * hero/walk のスプライトシートがあればそれを、無ければ SVG から作ったコマを使う。
 */
export const HeroSprite = forwardRef<HeroSpriteHandle, { outfit: Outfit; accent?: string; height?: number; flip?: boolean }>(
  ({ outfit, accent, height = 2.4, flip = false }, ref) => {
    const mesh = useRef<THREE.Mesh>(null);
    const [frames, setFrames] = useState<THREE.Texture[] | null>(null);
    const sheet = useRef(false);

    useEffect(() => {
      let alive = true;
      const loader = new THREE.TextureLoader();
      const load = (u: string) => new Promise<THREE.Texture>((res) => loader.load(u, (t) => { t.colorSpace = THREE.SRGBColorSpace; res(t); }));
      probeSlot('hero/walk').then(async (url) => {
        let tex: THREE.Texture[];
        if (url) {
          sheet.current = true;
          const base = await load(slotUrl('hero/walk'));
          base.repeat.set(1 / SPRITE_FRAMES, 1);
          tex = [base];
        } else {
          tex = await Promise.all(heroFrameUrls(outfit, accent).map(load));
        }
        if (alive) setFrames(tex);
      });
      return () => { alive = false; };
    }, [outfit, accent]);

    useLayoutEffect(() => { mesh.current?.layers.set(ComicPass.OVERLAY); }, [frames]);

    useImperativeHandle(ref, () => ({
      object: mesh.current,
      pose(phase, amp) {
        const m = mesh.current, f = frames;
        if (!m || !f) return;
        const mat = m.material as THREE.MeshBasicMaterial;
        const walking = amp > 0.05;
        const k = Math.floor((((phase % 1) + 1) % 1) * SPRITE_FRAMES);
        if (sheet.current) f[0].offset.x = (walking ? k : 0) / SPRITE_FRAMES;
        else if (mat.map !== f[walking ? k + 1 : 0]) { mat.map = f[walking ? k + 1 : 0]; mat.needsUpdate = true; }
      },
    }), [frames]);

    if (!frames) return null;
    return (
      <mesh ref={mesh} scale={[flip ? -1 : 1, 1, 1]}>
        <planeGeometry args={[height * (140 / 300), height]} />
        <meshBasicMaterial map={frames[0]} transparent alphaTest={0.4} side={THREE.DoubleSide} />
      </mesh>
    );
  },
);
