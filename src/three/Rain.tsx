import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ComicPass } from './ComicPass';

/** 水色の雨。細い縦線の InstancedMesh（ComicPass の上書きレイヤーに描く） */
export function Rain({ count = 600, color = '#3aa7e8', area = [24, 14, 24] as [number, number, number], center = [0, 6, -17] as [number, number, number], speed = 14 }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const drops = useMemo(
    () => Array.from({ length: count }, () => new THREE.Vector3(
      center[0] + (Math.random() - 0.5) * area[0],
      center[1] + (Math.random() - 0.5) * area[1],
      center[2] + (Math.random() - 0.5) * area[2],
    )),
    [count, area, center],
  );
  const m = useMemo(() => new THREE.Matrix4(), []);

  useLayoutEffect(() => { ref.current?.layers.set(ComicPass.OVERLAY); }, []);

  useFrame((_, dt) => {
    const mesh = ref.current;
    if (!mesh) return;
    const bottom = center[1] - area[1] / 2;
    drops.forEach((d, i) => {
      d.y -= speed * Math.min(dt, 0.05);
      if (d.y < bottom) d.y += area[1];
      mesh.setMatrixAt(i, m.makeTranslation(d.x, d.y, d.z));
    });
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} frustumCulled={false}>
      <boxGeometry args={[0.018, 0.7, 0.018]} />
      <meshBasicMaterial color={color} />
    </instancedMesh>
  );
}
