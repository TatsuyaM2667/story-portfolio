const query =
  typeof window !== "undefined"
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null;

/** 初回の値で固定する（途中で切り替わったら再読み込みで反映。演出の作り直しを避けるため） */
export const reducedMotion = query?.matches ?? false;
export const useReducedMotion = () => reducedMotion;

export const isMobile = () =>
  typeof window !== "undefined" && window.innerWidth < 768;
