import { useEffect, useRef } from 'preact/hooks';

/**
 * Hosts the 3D hero scene. The flat drawing beside it stays until the 3D scene is ready, and
 * remains as the fallback where WebGL is unavailable.
 */
export function Hero3D() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = ref.current;
    if (!host) return;
    let alive = true;
    let dispose: (() => void) | undefined;
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = () =>
      import('./scene3d').then(({ mountHero3D }) => {
        if (!alive) return;
        const h = mountHero3D(host, { reducedMotion });
        if (!h) return;
        dispose = h.dispose;
        host.parentElement?.classList.add('is3d');
      });
    const idle = window.requestIdleCallback ?? ((cb: () => void) => setTimeout(cb, 200));
    idle(() => void start().catch(() => {}));
    return () => {
      alive = false;
      dispose?.();
      host.parentElement?.classList.remove('is3d');
    };
  }, []);
  return <div class="scene3d-host" ref={ref} />;
}
