/**
 * The home page hero in real-time 3D: the guitar mascot, the sun, clouds and floating music notes,
 * modelled from simple shapes and lit like a toy. Loaded lazily after the page has painted; the flat
 * drawing stays in place when WebGL is missing.
 */
import {
  NeutralToneMapping,
  BoxGeometry,
  CatmullRomCurve3,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  type Material,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  ShadowMaterial,
  Shape,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export interface Hero3D {
  dispose(): void;
}

const std = (color: string, roughness = 0.5, metalness = 0) =>
  new MeshStandardMaterial({ color, roughness, metalness });
const glossy = (color: string) =>
  new MeshPhysicalMaterial({ color, roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.12 });

function mesh(geo: ConstructorParameters<typeof Mesh>[0], mat: Material | Material[], shadow = true) {
  const m = new Mesh(geo, mat);
  m.castShadow = shadow;
  m.receiveShadow = shadow;
  return m;
}

/** Rounded rectangle extruded into a soft-edged slab. */
function roundedSlab(w: number, h: number, r: number, depth: number, mat: Material | Material[]) {
  const s = new Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  const g = new ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.05,
    bevelSegments: 4,
    curveSegments: 10,
  });
  g.translate(0, 0, -depth / 2);
  return mesh(g, mat);
}

/** Half-width of the guitar body at height y: two round bouts joined by a soft waist. */
function bodyHalfWidth(y: number) {
  const lower = 1.25 * 1.25 - (y + 0.9) ** 2;
  const upper = 0.98 * 0.98 - (y - 0.62) ** 2;
  const a = lower > 0 ? Math.sqrt(lower) : 0;
  const b = upper > 0 ? Math.sqrt(upper) : 0;
  // A smooth maximum keeps the waist curved instead of pinched.
  const k = 8;
  return Math.log(Math.exp(k * a) + Math.exp(k * b)) / k - Math.log(2) / k / 4;
}

const BODY_DEPTH = 0.5;
const BODY_FRONT = BODY_DEPTH / 2 + 0.2;

function guitarBody() {
  const pts: [number, number][] = [];
  const bottom = -2.14;
  const top = 1.59;
  const n = 64;
  for (let i = 0; i <= n; i++) {
    const y = bottom + ((top - bottom) * i) / n;
    pts.push([Math.max(bodyHalfWidth(y), 0.02), y]);
  }
  const s = new Shape();
  s.moveTo(0, bottom);
  for (const [x, y] of pts) s.lineTo(x, y);
  for (let i = pts.length - 1; i >= 0; i--) s.lineTo(-pts[i]![0], pts[i]![1]);
  s.closePath();
  const g = new ExtrudeGeometry(s, {
    depth: BODY_DEPTH,
    bevelEnabled: true,
    bevelThickness: 0.2,
    bevelSize: 0.16,
    bevelSegments: 8,
    curveSegments: 24,
  });
  g.translate(0, 0, -BODY_DEPTH / 2);
  return mesh(g, [glossy('#ff7418'), glossy('#d4520c')]);
}

function mascot() {
  const bot = new Group();
  const ink = std('#22201f', 0.6);
  const cream = std('#ffe9c9', 0.55);

  bot.add(guitarBody());

  // Sound hole, which is also the mouth, with a pink tongue and a wooden rim.
  const hole = mesh(new CircleGeometry(0.4, 48), std('#2b1409', 0.9), false);
  hole.position.set(0, -0.32, BODY_FRONT + 0.002);
  bot.add(hole);
  const rim = mesh(new TorusGeometry(0.42, 0.05, 12, 48), std('#8a4b22', 0.45));
  rim.position.copy(hole.position);
  bot.add(rim);
  const tongue = mesh(new SphereGeometry(0.2, 24, 12), std('#ff7d9b', 0.5), false);
  tongue.scale.set(1.1, 0.55, 0.25);
  tongue.position.set(0, -0.5, BODY_FRONT + 0.01);
  bot.add(tongue);

  // Bridge
  const bridge = roundedSlab(0.9, 0.2, 0.08, 0.06, std('#6d3a17', 0.45));
  bridge.position.set(0, -1.32, BODY_FRONT + 0.03);
  bot.add(bridge);

  // Eyes with a glint, and rosy cheeks.
  for (const side of [-1, 1]) {
    const eye = mesh(new SphereGeometry(0.2, 32, 16), std('#ffffff', 0.25));
    eye.scale.set(0.95, 1.1, 0.55);
    eye.position.set(side * 0.38, 0.6, BODY_FRONT + 0.02);
    bot.add(eye);
    const pupil = mesh(new SphereGeometry(0.12, 24, 12), std('#141414', 0.2), false);
    pupil.scale.set(1, 1.15, 0.6);
    pupil.position.set(side * 0.38, 0.58, BODY_FRONT + 0.1);
    bot.add(pupil);
    const glint = mesh(new SphereGeometry(0.035, 12, 8), new MeshBasicMaterial({ color: '#ffffff' }), false);
    glint.position.set(side * 0.38 + 0.04, 0.64, BODY_FRONT + 0.17);
    bot.add(glint);
    const cheek = mesh(
      new CircleGeometry(0.15, 32),
      new MeshBasicMaterial({ color: '#ff8fa8', transparent: true, opacity: 0.75 }),
      false,
    );
    cheek.scale.set(1.25, 0.8, 1);
    cheek.position.set(side * 0.7, 0.22, BODY_FRONT - 0.005);
    cheek.lookAt(cheek.position.clone().add(new Vector3(side * 0.25, 0, 1)));
    bot.add(cheek);
  }

  // Neck, fretboard, frets and strings.
  const neck = mesh(new BoxGeometry(0.6, 2.5, 0.26), std('#b8742f', 0.5));
  neck.position.set(0, 2.55, 0.3);
  bot.add(neck);
  const board = mesh(new BoxGeometry(0.54, 2.5, 0.06), std('#3d2414', 0.6));
  board.position.set(0, 2.55, 0.45);
  bot.add(board);
  for (let i = 0; i < 7; i++) {
    const fret = mesh(new BoxGeometry(0.54, 0.03, 0.03), std('#d9d9d9', 0.25, 0.9), false);
    fret.position.set(0, 1.5 + i * 0.32, 0.49);
    bot.add(fret);
  }
  const strings = std('#f3ead8', 0.3, 0.8);
  for (let i = 0; i < 4; i++) {
    const x = -0.18 + i * 0.12;
    const len = 5.2;
    const str = mesh(new CylinderGeometry(0.014, 0.014, len, 6), strings, false);
    str.position.set(x, -1.3 + len / 2, BODY_FRONT + 0.08);
    // Strings run from the bridge over the body, then lie on the fretboard.
    bot.add(str);
  }

  // Headstock with golden tuning pegs.
  const head = roundedSlab(0.78, 0.9, 0.18, 0.24, std('#6b3a18', 0.45));
  head.position.set(0, 4.18, 0.3);
  bot.add(head);
  const gold = std('#f5c542', 0.25, 0.85);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 2; i++) {
      const stem = mesh(new CylinderGeometry(0.035, 0.035, 0.22, 10), gold);
      stem.rotation.z = Math.PI / 2;
      stem.position.set(side * 0.5, 3.98 + i * 0.36, 0.3);
      bot.add(stem);
      const knob = mesh(new SphereGeometry(0.11, 20, 12), gold);
      knob.scale.set(0.6, 1, 1);
      knob.position.set(side * 0.66, 3.98 + i * 0.36, 0.3);
      bot.add(knob);
    }
  }

  // Arms: the left one waves.
  const arm = (pts: Vector3[]) => mesh(new TubeGeometry(new CatmullRomCurve3(pts), 24, 0.065, 10), ink);
  const waveArm = new Group();
  waveArm.position.set(-1.0, 0.25, 0);
  waveArm.add(arm([new Vector3(0, 0, 0), new Vector3(-0.45, 0.25, 0.1), new Vector3(-0.6, 0.95, 0.15)]));
  const hand1 = mesh(new SphereGeometry(0.19, 24, 16), cream);
  hand1.position.set(-0.6, 1.05, 0.15);
  waveArm.add(hand1);
  bot.add(waveArm);

  const restArm = new Group();
  restArm.position.set(1.12, -0.35, 0);
  restArm.add(arm([new Vector3(0, 0, 0), new Vector3(0.45, -0.05, 0.1), new Vector3(0.6, -0.55, 0.15)]));
  const hand2 = mesh(new SphereGeometry(0.19, 24, 16), cream);
  hand2.position.set(0.62, -0.62, 0.15);
  restArm.add(hand2);
  bot.add(restArm);

  // Feet
  for (const side of [-1, 1]) {
    const foot = mesh(new SphereGeometry(0.32, 24, 16), ink);
    foot.scale.set(1.25, 0.6, 1);
    foot.position.set(side * 0.5, -2.35, 0.15);
    bot.add(foot);
  }

  return { bot, waveArm };
}

function sun() {
  const g = new Group();
  const ball = mesh(
    new SphereGeometry(0.62, 40, 24),
    new MeshStandardMaterial({ color: '#ffc21a', emissive: '#ff9d00', emissiveIntensity: 0.35, roughness: 0.4 }),
    false,
  );
  g.add(ball);
  const ink = std('#3a2a12', 0.6);
  for (const side of [-1, 1]) {
    const eye = mesh(new SphereGeometry(0.06, 12, 8), ink, false);
    eye.position.set(side * 0.2, 0.12, 0.58);
    g.add(eye);
  }
  const smile = mesh(new TorusGeometry(0.2, 0.03, 8, 24, Math.PI), ink, false);
  smile.rotation.z = Math.PI;
  smile.position.set(0, -0.06, 0.58);
  g.add(smile);
  const rays = new Group();
  const rayMat = new MeshStandardMaterial({ color: '#ffc21a', emissive: '#ff9d00', emissiveIntensity: 0.3 });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const ray = mesh(new CylinderGeometry(0.05, 0.05, 0.32, 10), rayMat, false);
    ray.position.set(Math.cos(a) * 0.95, Math.sin(a) * 0.95, 0);
    ray.rotation.z = a - Math.PI / 2;
    rays.add(ray);
  }
  g.add(rays);
  return { sun: g, rays };
}

function cloud(scale: number) {
  const g = new Group();
  const mat = std('#ffffff', 0.85);
  const puffs: [number, number, number][] = [
    [-0.55, 0, 0.42],
    [0, 0.18, 0.55],
    [0.55, 0.02, 0.42],
    [0.25, -0.1, 0.4],
    [-0.25, -0.1, 0.4],
  ];
  for (const [x, y, r] of puffs) {
    const p = mesh(new SphereGeometry(r, 24, 16), mat, false);
    p.position.set(x, y, 0);
    g.add(p);
  }
  g.scale.setScalar(scale);
  return g;
}

function note(color: string) {
  const g = new Group();
  const mat = glossy(color);
  const head = mesh(new SphereGeometry(0.16, 20, 12), mat, false);
  head.scale.set(1.3, 0.95, 0.8);
  head.rotation.z = 0.4;
  g.add(head);
  const stem = mesh(new CylinderGeometry(0.03, 0.03, 0.62, 8), mat, false);
  stem.position.set(0.18, 0.31, 0);
  g.add(stem);
  const flag = mesh(new BoxGeometry(0.2, 0.08, 0.05), mat, false);
  flag.position.set(0.27, 0.56, 0);
  flag.rotation.z = -0.5;
  g.add(flag);
  return g;
}

export function mountHero3D(host: HTMLElement, opts: { reducedMotion: boolean }): Hero3D | null {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch {
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  renderer.domElement.className = 'scene3d';

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;
  scene.environmentIntensity = 0.45;

  const camera = new PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0.7, 15.5);
  camera.lookAt(0, 0.4, 0);

  scene.add(new HemisphereLight(new Color('#fff4e0'), new Color('#7fb8ff'), 0.9));
  const key = new DirectionalLight('#ffffff', 2.4);
  key.position.set(4, 7, 8);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -4;
  key.shadow.camera.right = 4;
  key.shadow.camera.top = 6;
  key.shadow.camera.bottom = -4;
  key.shadow.radius = 6;
  key.shadow.bias = -0.0005;
  scene.add(key);
  const rimLight = new DirectionalLight('#ffd7a8', 1.1);
  rimLight.position.set(-6, 3, -4);
  scene.add(rimLight);

  const { bot, waveArm } = mascot();
  const botRig = new Group();
  botRig.add(bot);
  bot.scale.setScalar(0.86);
  botRig.position.set(0, -0.55, 0);
  scene.add(botRig);

  const ground = new Mesh(new PlaneGeometry(12, 6), new ShadowMaterial({ opacity: 0.22 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -2.65;
  ground.receiveShadow = true;
  scene.add(ground);

  const { sun: sunG, rays } = sun();
  scene.add(sunG);
  const c1 = cloud(0.9);
  const c2 = cloud(0.6);
  scene.add(c1, c2);
  const notes = [note('#ff7eb6'), note('#19c3a6'), note('#ffc93c')];
  scene.add(...notes);

  let halfW = 5;
  const place = () => {
    const w = host.clientWidth || 1;
    const h = host.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const halfH = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
    halfW = halfH * camera.aspect;
    sunG.position.set(halfW - 1.25, 2.9, -1);
    c2.position.set(Math.min(halfW - 2.4, 2.2), 1.6, -2);
    notes[0]!.position.set(-Math.min(halfW - 0.8, 2.4), 1.6, 0.5);
    notes[1]!.position.set(Math.min(halfW - 0.7, 2.6), 0.2, 0.5);
    notes[2]!.position.set(-Math.min(halfW - 1.4, 1.6), 3.0, 0.2);
  };
  place();
  host.appendChild(renderer.domElement);

  let tiltX = 0;
  let tiltY = 0;
  const onPointer = (e: PointerEvent) => {
    const r = host.getBoundingClientRect();
    tiltY = ((e.clientX - r.left) / r.width - 0.5) * 0.7;
    tiltX = ((e.clientY - r.top) / r.height - 0.5) * 0.25;
  };
  window.addEventListener('pointermove', onPointer, { passive: true });

  const start = performance.now();
  const frame = (now: number) => {
    const t = (now - start) / 1000;
    botRig.position.y = -0.55 + Math.sin(t * 2.2) * 0.08;
    botRig.rotation.y += (tiltY + Math.sin(t * 0.6) * 0.12 - botRig.rotation.y) * 0.06;
    botRig.rotation.x += (tiltX - botRig.rotation.x) * 0.06;
    waveArm.rotation.z = Math.sin(t * 4) * 0.35 - 0.05;
    rays.rotation.z = t * 0.35;
    sunG.position.y = 2.9 + Math.sin(t * 1.3) * 0.05;
    c1.position.x = -Math.min(halfW - 1.5, 3) + Math.sin(t * 0.35) * 0.4;
    c1.position.y = 2.4 + Math.sin(t * 0.7) * 0.06;
    c2.position.x += Math.sin(t * 0.5) * 0.002;
    notes.forEach((n, i) => {
      n.position.y += Math.sin(t * 1.6 + i * 2) * 0.004;
      n.rotation.z = Math.sin(t * 1.2 + i) * 0.25;
      n.rotation.y = Math.sin(t * 0.8 + i) * 0.6;
    });
    renderer.render(scene, camera);
  };

  c1.position.set(-1.5, 2.7, -2);
  let raf = 0;
  let visible = true;
  const loop = (now: number) => {
    frame(now);
    raf = requestAnimationFrame(loop);
  };
  const run = () => {
    cancelAnimationFrame(raf);
    if (opts.reducedMotion) frame(start + 800);
    else if (visible && !document.hidden) raf = requestAnimationFrame(loop);
  };
  const io = new IntersectionObserver(([e]) => {
    visible = !!e?.isIntersecting;
    run();
  });
  io.observe(host);
  const onVis = () => run();
  document.addEventListener('visibilitychange', onVis);
  const ro = new ResizeObserver(() => {
    place();
    if (opts.reducedMotion) frame(start + 800);
  });
  ro.observe(host);
  run();

  return {
    dispose() {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('pointermove', onPointer);
      scene.traverse((o) => {
        const m = o as Mesh;
        m.geometry?.dispose();
        const mat = m.material as Material | Material[] | undefined;
        (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => x.dispose());
      });
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
