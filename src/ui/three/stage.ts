import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildGuitar, NUT_Y, SADDLE_Y, DEPTH } from './guitar';
import { buildMetronome } from './metronome';
import { tortoise } from './textures';

/**
 * Realistic 3D scenes for the page headers and the home hero. Each one is a lit, shaded model
 * with soft shadows and studio reflections, animated gently. They pause off screen and stay
 * still when the visitor prefers less motion.
 */
export type SceneKind = 'hero' | 'guitar' | 'fretboard' | 'headstock' | 'strum' | 'metronome';

export interface Mounted {
  dispose(): void;
}

const fretY = (n: number) => NUT_Y - (NUT_Y - SADDLE_Y) * (1 - 2 ** (-n / 12));
const stringX = (i: number, y: number) => {
  const t = (y - SADDLE_Y) / (NUT_Y - SADDLE_Y);
  const spread = 0.27 * (1 - t) + 0.175 * t;
  return -spread + (i * 2 * spread) / 5;
};

/**
 * True when the browser draws 3D without a graphics chip. That is far too slow for animation,
 * so those visitors get the normal drawings instead.
 */
function softwareOnly(gl: WebGLRenderingContext | WebGL2RenderingContext) {
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const name = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
  return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
}

export function mountScene(host: HTMLElement, kind: SceneKind, opts: { reducedMotion: boolean }): Mounted | null {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch {
    return null;
  }
  const gl = renderer.getContext();
  if (!gl || (softwareOnly(gl) && localStorage.getItem('tz-3d') !== 'force')) {
    renderer.dispose();
    renderer.forceContextLoss();
    return null;
  }
  const big = kind === 'hero';
  renderer.setPixelRatio(Math.min(devicePixelRatio, big ? 2 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.03);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.75;

  // Studio lights: a warm key with soft shadows, a cool fill and a bright rim from behind.
  const key = new THREE.DirectionalLight(0xfff1dc, 2.6);
  key.position.set(6, 9, 10);
  key.castShadow = true;
  key.shadow.mapSize.set(big ? 2048 : 1024, big ? 2048 : 1024);
  key.shadow.radius = 6;
  key.shadow.bias = -0.0004;
  const sc = key.shadow.camera;
  sc.left = sc.bottom = -8;
  sc.right = sc.top = 8;
  sc.near = 1;
  sc.far = 40;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xcfe2ff, 0.7);
  fill.position.set(-8, 2, 6);
  scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffffff, 1.6);
  rim.position.set(-3, 6, -8);
  scene.add(rim);

  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 200);
  const rig = new THREE.Group(); // turned gently by the pointer
  scene.add(rig);
  const disposers: (() => void)[] = [];
  let focus = new THREE.Vector3();
  let frame = new THREE.Vector2(4, 4); // world size to keep in view
  let tick: (t: number, dt: number) => void = () => {};

  // A soft contact shadow under floating objects.
  const ground = (y: number, size = 30) => {
    const g = new THREE.PlaneGeometry(size, size);
    const m = new THREE.ShadowMaterial({ opacity: 0.22 });
    const mesh = new THREE.Mesh(g, m);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = y;
    mesh.receiveShadow = true;
    scene.add(mesh);
    disposers.push(() => (g.dispose(), m.dispose()));
  };

  if (kind === 'metronome') {
    const m = buildMetronome();
    disposers.push(m.dispose);
    rig.add(m.group);
    m.group.rotation.y = -0.45;
    ground(0);
    focus = new THREE.Vector3(0, 2.4, 0);
    frame = new THREE.Vector2(3.0, 4.9);
    tick = (t) => {
      // 96 beats a minute: one full swing every two beats.
      m.arm.rotation.z = Math.sin(t * Math.PI * (96 / 60)) * 0.42;
      m.group.rotation.y = -0.45 + Math.sin(t * 0.3) * 0.25;
    };
  } else {
    const g = buildGuitar();
    disposers.push(g.dispose);
    const holder = new THREE.Group();
    holder.add(g.group);
    rig.add(holder);
    const boardTop = DEPTH + 0.03 + 0.065;
    /** A downstroke every `period` seconds: each string sounds a moment after the one above. */
    const strummer = (first: number, period: number, amount: number) => {
      let start = first;
      let done = 0;
      return (t: number) => {
        while (done < 6 && t >= start + done * 0.035) g.strings[done++]!.pluck(amount);
        if (done === 6 && t >= start + period) {
          start += period;
          done = 0;
        }
      };
    };

    if (kind === 'hero' || kind === 'guitar') {
      g.group.position.y = -(NUT_Y + 1.8 - 2.55) / 2 + 0.6;
      holder.rotation.z = -0.42;
      holder.rotation.x = -0.12;
      focus = new THREE.Vector3(0, kind === 'hero' ? -0.45 : 0, 0.5);
      frame = kind === 'hero' ? new THREE.Vector2(5.6, 9.9) : new THREE.Vector2(5.6, 8.4);
      if (kind === 'hero') ground(-4.9);
      const strum = strummer(1.2, 3.2, 0.035);
      tick = (t, dt) => {
        holder.rotation.y = Math.sin(t * 0.35) * 0.42;
        holder.position.y = Math.sin(t * 1.1) * 0.12;
        strum(t);
        for (const s of g.strings) s.update(t, dt);
      };
    } else if (kind === 'fretboard') {
      // Looking along the first frets with a C chord shown by glowing finger spots.
      holder.rotation.z = Math.PI / 2;
      holder.rotation.x = -0.95;
      holder.rotation.y = 0.3;
      const glow = new THREE.MeshStandardMaterial({
        color: 0xff7a1a,
        emissive: 0xff5a00,
        emissiveIntensity: 1.6,
        roughness: 0.3,
      });
      const dot = new THREE.SphereGeometry(0.075, 24, 16);
      disposers.push(() => (glow.dispose(), dot.dispose()));
      const spots = (
        [
          [1, 3],
          [2, 2],
          [4, 1],
        ] as const
      ).map(([s, f]) => {
        const y = (fretY(f - 1) + fretY(f)) / 2 + 0.06;
        const m = new THREE.Mesh(dot, glow);
        m.position.set(stringX(s, y), y, boardTop + 0.09);
        m.castShadow = true;
        g.group.add(m);
        return m;
      });
      const mid = new THREE.Vector3(0, fretY(2.5), boardTop);
      g.group.position.copy(mid).multiplyScalar(-1);
      focus = new THREE.Vector3(0, 0, 0);
      frame = new THREE.Vector2(2.1, 1.5);
      const strum = strummer(1, 2.6, 0.012);
      tick = (t, dt) => {
        holder.rotation.x = -0.95 + Math.sin(t * 0.4) * 0.08;
        holder.rotation.y = 0.3 + Math.sin(t * 0.3) * 0.12;
        spots.forEach((s, i) => s.scale.setScalar(1 + 0.18 * Math.max(0, Math.sin(t * 2.2 - i * 0.8))));
        strum(t);
        for (const s of g.strings) s.update(t, dt);
      };
    } else if (kind === 'headstock') {
      // The headstock up close, with one tuning key turning slowly.
      g.group.updateMatrixWorld(true);
      const hp = g.head.getWorldPosition(new THREE.Vector3());
      g.group.position.set(-hp.x, -hp.y - 0.85, -hp.z);
      holder.rotation.set(0.25, -0.55, -0.15);
      focus = new THREE.Vector3(0, 0, 0);
      frame = new THREE.Vector2(1.9, 2.3);
      let next = 0.8;
      tick = (t, dt) => {
        holder.rotation.y = -0.55 + Math.sin(t * 0.35) * 0.3;
        g.keys[0]!.rotation.x = t * 1.4;
        if (t > next) {
          g.strings[0]!.pluck(0.03);
          next += 2.4;
        }
        for (const s of g.strings) s.update(t, dt);
      };
    } else {
      // 'strum': the sound hole and strings, with a pick strumming across them.
      const yHit = 0.4;
      g.group.position.set(0, -0.6, 0);
      holder.rotation.set(-0.35, 0.3, -0.25);
      const pickTex = tortoise().clone();
      pickTex.repeat.set(0.8, 0.8);
      pickTex.needsUpdate = true;
      const pickMat = new THREE.MeshPhysicalMaterial({
        map: pickTex,
        roughness: 0.25,
        clearcoat: 1,
        clearcoatRoughness: 0.04,
      });
      const ps = new THREE.Shape();
      ps.moveTo(0, -0.2);
      ps.bezierCurveTo(0.12, -0.08, 0.2, 0.08, 0.17, 0.16);
      ps.quadraticCurveTo(0, 0.26, -0.17, 0.16);
      ps.bezierCurveTo(-0.2, 0.08, -0.12, -0.08, 0, -0.2);
      const pickGeo = new THREE.ExtrudeGeometry(ps, {
        depth: 0.012,
        bevelEnabled: true,
        bevelSize: 0.006,
        bevelThickness: 0.006,
        bevelSegments: 2,
      });
      disposers.push(() => (pickTex.dispose(), pickMat.dispose(), pickGeo.dispose()));
      const pick = new THREE.Mesh(pickGeo, pickMat);
      pick.castShadow = true;
      pick.scale.setScalar(1.25);
      g.group.add(pick);
      focus = new THREE.Vector3(0, 0.1, 0.9);
      frame = new THREE.Vector2(2.6, 2.0);
      const hitIdx = new Set<number>();
      tick = (t, dt) => {
        // One down-up strum every 1.2 seconds.
        const cycle = (t % 1.2) / 1.2;
        const down = cycle < 0.5;
        const p = down ? cycle / 0.5 : 1 - (cycle - 0.5) / 0.5;
        const x = 0.55 - p * 1.1;
        pick.position.set(x, yHit + Math.sin(p * Math.PI) * 0.08, DEPTH + 0.2);
        pick.rotation.set(-0.2, down ? 0.35 : -0.35, 0.5);
        if (cycle < 0.02 || Math.abs(cycle - 0.5) < 0.02) hitIdx.clear();
        g.strings.forEach((s, i) => {
          const sx = stringX(i, yHit);
          if (!hitIdx.has(i) && (down ? x <= sx : x >= sx)) {
            hitIdx.add(i);
            s.pluck(0.03);
          }
        });
        holder.rotation.y = 0.3 + Math.sin(t * 0.3) * 0.12;
        for (const s of g.strings) s.update(t, dt);
      };
    }
  }

  // Keep the important part in view for whatever shape the box has.
  const resize = () => {
    const w = Math.max(1, host.clientWidth);
    const h = Math.max(1, host.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const vfov = (camera.fov * Math.PI) / 180;
    const needH = Math.max(frame.y, frame.x / camera.aspect);
    const dist = needH / 2 / Math.tan(vfov / 2) + 1;
    camera.position.set(focus.x, focus.y + dist * 0.08, focus.z + dist);
    camera.lookAt(focus);
    camera.updateProjectionMatrix();
  };
  resize();

  // Pointer tilt.
  let tx = 0;
  let ty = 0;
  const onMove = (e: PointerEvent) => {
    const r = host.getBoundingClientRect();
    tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
  };
  window.addEventListener('pointermove', onMove, { passive: true });

  let raf = 0;
  let running = false;
  let last = performance.now();
  let t = 0;
  const render = () => renderer.render(scene, camera);
  // Header scenes run at 30 frames a second; the home guitar at the screen's full rate.
  const minGap = big ? 0 : 1000 / 30 - 2;
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    if (now - last < minGap) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    t += dt;
    tick(t, dt);
    rig.rotation.y += (Math.max(-1, Math.min(1, tx)) * 0.18 - rig.rotation.y) * 0.05;
    rig.rotation.x += (Math.max(-1, Math.min(1, ty)) * 0.08 - rig.rotation.x) * 0.05;
    render();
  };
  const start = () => {
    if (running || opts.reducedMotion || document.hidden) return;
    running = true;
    last = performance.now();
    raf = requestAnimationFrame(loop);
  };
  const stop = () => {
    running = false;
    cancelAnimationFrame(raf);
  };
  tick(0.6, 0);
  render();

  let visible = true;
  const io = new IntersectionObserver(([e]) => {
    visible = !!e?.isIntersecting;
    if (visible) start();
    else stop();
  });
  io.observe(host);
  const onVis = () => (document.hidden || !visible ? stop() : start());
  document.addEventListener('visibilitychange', onVis);
  const ro = new ResizeObserver(() => {
    resize();
    if (!running) render();
  });
  ro.observe(host);

  return {
    dispose() {
      stop();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('pointermove', onMove);
      for (const d of disposers) d();
      envRT.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
