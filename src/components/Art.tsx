import type { ReactNode } from 'react';
import present from 'virtual:slots';

/** docs/ASSET_PROMPTS.md の絵。public/assets/art/<name>.png があればそれ、無ければ fallback を出す */
export type ArtName =
  | 'school_hosei' | 'hero_lookup' | 'hero_profile' | 'hero_walk' | 'hero_kneel' | 'hand_reach'
  | 'hero_silhouette' | 'eyes_strip' | 'hand_pour' | 'hero_blue_splash' | 'people';

export const hasArt = (name: ArtName) => present.includes(`art/${name}`);

export function Art({ name, alt, fallback = null, className }: { name: ArtName; alt: string; fallback?: ReactNode; className?: string }) {
  if (hasArt(name)) return <img className={className} src={`/assets/art/${name}.png`} alt={alt} draggable={false} decoding="async" />;
  return <>{fallback}</>;
}
