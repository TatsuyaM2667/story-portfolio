import { useEffect, useState, type RefObject } from 'react';

/** 画面内（＋余白）にある間だけ true。3D や Canvas の描画停止に使う */
export function useInView(ref: RefObject<Element>, rootMargin = '200px') {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, rootMargin]);
  return inView;
}
