import { useEffect, useRef } from 'preact/hooks';
import type { SceneKind } from './three/stage';

/**
 * A realistic 3D scene (guitar, fretboard, headstock, strumming or metronome). It loads just
 * after the page appears, so the page itself is never slower. Where 3D is not available, the
 * box simply stays empty, or the drawing beside it (class `has-fallback` on the parent) stays.
 */
export function Scene3D({ kind, class: cls = '' }: { kind: SceneKind; class?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = ref.current;
    if (!host) return;
    let alive = true;
    let dispose: (() => void) | undefined;
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = () =>
      import('./three/stage').then(({ mountScene }) => {
        if (!alive) return;
        const m = mountScene(host, kind, { reducedMotion });
        if (!m) return;
        dispose = m.dispose;
        host.classList.add('ready');
        host.parentElement?.classList.add('is3d');
      });
    const idle = window.requestIdleCallback ?? ((cb: () => void) => setTimeout(cb, 200));
    const id = idle(() => void start().catch(() => {}));
    return () => {
      alive = false;
      if (window.cancelIdleCallback && typeof id === 'number') window.cancelIdleCallback(id);
      dispose?.();
      host.classList.remove('ready');
      host.parentElement?.classList.remove('is3d');
    };
  }, [kind]);
  return <div class={`scene3d-host ${cls}`.trim()} data-scene={kind} ref={ref} aria-hidden="true" />;
}
