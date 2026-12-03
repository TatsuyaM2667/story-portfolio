import { useEffect, useState, type ReactNode } from 'react';
import { probeSlot, slots, type SlotId } from '../assets/manifest';

/** 素材画像があれば <img>、無ければ fallback（SVG など）を描く */
export function Slot({ id, fallback, className }: { id: SlotId; fallback: ReactNode; className?: string }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    probeSlot(id).then((u) => alive && setUrl(u));
    return () => { alive = false; };
  }, [id]);
  return url ? <img src={url} alt={slots[id].alt} className={className} /> : <>{fallback}</>;
}
