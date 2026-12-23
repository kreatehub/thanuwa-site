import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mahogany, rosette, rosewood, spruce, spruceBump, tortoise } from './textures';

/**
 * A steel-string acoustic guitar with real proportions (1 unit ≈ 10 cm): spruce top,
 * mahogany back, sides and neck, rosewood fretboard and bridge, nickel frets, chrome tuners
 * and six strings that can vibrate. The neck points up the Y axis; the top faces +Z.
 */

export const DEPTH = 1.0; // body depth
const SCALE = 6.45; // nut to saddle
export const SADDLE_Y = -0.43;
export const NUT_Y = SADDLE_Y + SCALE;
const BOARD_END = NUT_Y - SCALE * (1 - 2 ** (-20 / 12));
const TOP = DEPTH; // front face of the body
const BOARD_Z = TOP + 0.03; // fretboard underside
const BOARD_T = 0.065;
const HEAD_TILT = -0.24; // the headstock leans back

const fretY = (n: number) => NUT_Y - SCALE * (1 - 2 ** (-n / 12));
const neckHalf = (y: number) => 0.22 + ((NUT_Y - y) / (NUT_Y - BOARD_END)) * 0.07;

/** Outline of the body: the right half, then mirrored, smoothed into one curve. */
function bodyOutline() {
  const half: [number, number][] = [
    [0.9, -2.47],
    [1.55, -2.15],
    [1.9, -1.6],
    [1.98, -1.1],
    [1.88, -0.5],
    [1.56, 0.12],
    [1.3, 0.55],
    [1.36, 1.0],
    [1.46, 1.48],
    [1.36, 1.98],
    [1.0, 2.32],
    [0.5, 2.45],
  ];
  const pts = [
    new THREE.Vector2(0, -2.55),
    ...half.map(([x, y]) => new THREE.Vector2(x, y)),
    new THREE.Vector2(0, 2.48),
    ...half
      .slice()
      .reverse()
      .map(([x, y]) => new THREE.Vector2(-x, y)),
  ];
  const curve = new THREE.SplineCurve([...pts, pts[0]!]);
  return curve.getSpacedPoints(220).slice(0, -1);
}

export interface GuitarString {
  mesh: THREE.Mesh;
  /** Start a vibration of this size. */
  pluck(amount: number): void;
  /** Move the string for time t (seconds). */
  update(t: number, dt: number): void;
}

export interface Guitar {
  group: THREE.Group;
  strings: GuitarString[];
  /** The six tuning keys, to turn for the tuning page. */
  keys: THREE.Object3D[];
  /** The headstock, for camera framing. */
  head: THREE.Object3D;
  dispose(): void;
}

export function buildGuitar(): Guitar {
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const keep = <T extends THREE.BufferGeometry>(g: T) => (geos.push(g), g);
  const mat = <T extends THREE.Material>(m: T) => (mats.push(m), m);
  const add = (g: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D = group) => {
    const mesh = new THREE.Mesh(keep(g), m);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // ── Materials ──
  const topTex = spruce().clone();
  topTex.repeat.set(0.26, 0.2);
  topTex.needsUpdate = true;
  const bumpTex = spruceBump().clone();
  bumpTex.repeat.copy(topTex.repeat);
  bumpTex.needsUpdate = true;
  const mTop = mat(
    new THREE.MeshPhysicalMaterial({
      map: topTex,
      bumpMap: bumpTex,
      bumpScale: 0.6,
      roughness: 0.42,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
    }),
  );
  const mahTex = mahogany().clone();
  mahTex.repeat.set(0.25, 0.25);
  mahTex.needsUpdate = true;
  const mMah = mat(
    new THREE.MeshPhysicalMaterial({ map: mahTex, roughness: 0.4, clearcoat: 0.9, clearcoatRoughness: 0.1 }),
  );
  const neckTex = mahogany().clone();
  neckTex.repeat.set(0.6, 0.18);
  neckTex.needsUpdate = true;
  const mNeck = mat(
    new THREE.MeshPhysicalMaterial({ map: neckTex, roughness: 0.5, clearcoat: 0.5, clearcoatRoughness: 0.25 }),
  );
  const rwTex = rosewood().clone();
  rwTex.repeat.set(1.6, 0.22);
  rwTex.needsUpdate = true;
  const mRose = mat(new THREE.MeshStandardMaterial({ map: rwTex, roughness: 0.62 }));
  const mBone = mat(new THREE.MeshStandardMaterial({ color: 0xf1e8d4, roughness: 0.35 }));
  const mCream = mat(new THREE.MeshPhysicalMaterial({ color: 0xf3e9d2, roughness: 0.3, clearcoat: 1 }));
  const mNickel = mat(new THREE.MeshStandardMaterial({ color: 0xd8d8d8, metalness: 1, roughness: 0.22 }));
  const mChrome = mat(new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.08 }));
  const mPearl = mat(new THREE.MeshPhysicalMaterial({ color: 0xf4f1ff, roughness: 0.2, iridescence: 1, clearcoat: 1 }));
  const mDark = mat(new THREE.MeshStandardMaterial({ color: 0x120a05, roughness: 1 }));
  const mBronze = mat(new THREE.MeshStandardMaterial({ color: 0xc99a5b, metalness: 1, roughness: 0.3 }));
  const mSteel = mat(new THREE.MeshStandardMaterial({ color: 0xe6e6e6, metalness: 1, roughness: 0.18 }));
  const tortTex = tortoise().clone();
  tortTex.repeat.set(0.6, 0.6);
  tortTex.needsUpdate = true;
  const mTort = mat(
    new THREE.MeshPhysicalMaterial({ map: tortTex, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.05 }),
  );
  const rosTex = rosette();
  const mRosette = mat(new THREE.MeshStandardMaterial({ map: rosTex, transparent: true, roughness: 0.4 }));

  // ── Body ──
  const outline = bodyOutline();
  const HOLE_Y = 1.05;
  const HOLE_R = 0.5;
  const shape = new THREE.Shape(outline);
  const hole = new THREE.Path();
  hole.absarc(0, HOLE_Y, HOLE_R, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  add(new THREE.ExtrudeGeometry(shape, { depth: DEPTH, bevelEnabled: false, curveSegments: 48 }), mMah);
  const topMesh = add(new THREE.ShapeGeometry(shape, 48), mTop);
  topMesh.position.z = TOP + 0.002;
  // The dark inside of the guitar, seen through the sound hole.
  const inside = add(new THREE.CircleGeometry(HOLE_R, 40), mDark);
  inside.position.set(0, HOLE_Y, 0.04);
  // Cream binding around the front and back edges.
  const edge = new THREE.CatmullRomCurve3(
    outline.map((p) => new THREE.Vector3(p.x, p.y, 0)),
    true,
  );
  for (const z of [TOP, 0]) {
    const b = add(new THREE.TubeGeometry(edge, 260, 0.035, 8, true), mCream);
    b.position.z = z;
  }
  // Rosette around the sound hole.
  const ros = add(new THREE.RingGeometry(HOLE_R + 0.02, HOLE_R + 0.17, 64), mRosette);
  ros.position.set(0, HOLE_Y, TOP + 0.004);
  // Remap the ring's UVs so the round rosette texture lines up.
  {
    const uv = ros.geometry.attributes.uv as THREE.BufferAttribute;
    const pos = ros.geometry.attributes.position as THREE.BufferAttribute;
    const R = (HOLE_R + 0.17) / 0.94;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + pos.getX(i) / (2 * R), 0.5 + pos.getY(i) / (2 * R));
  }
  // Pickguard: a teardrop beside and below the sound hole.
  {
    const pg = new THREE.Shape();
    pg.moveTo(0.25, 0.42);
    pg.bezierCurveTo(0.9, 0.15, 1.25, 0.6, 1.12, 1.05);
    pg.bezierCurveTo(1.0, 1.5, 0.7, 1.6, 0.5, 1.48);
    pg.absarc(0, HOLE_Y, HOLE_R + 0.19, 0.78, -1.05, true);
    const m = add(new THREE.ShapeGeometry(pg, 32), mTort);
    m.position.z = TOP + 0.005;
  }
  // Bridge, saddle and pins.
  const bridge = add(new RoundedBoxGeometry(1.55, 0.34, 0.09, 3, 0.04), mRose);
  bridge.position.set(0, SADDLE_Y - 0.06, TOP + 0.045);
  const saddle = add(new RoundedBoxGeometry(0.66, 0.035, 0.07, 2, 0.012), mBone);
  saddle.position.set(0, SADDLE_Y, TOP + 0.11);
  const pinGeo = keep(new THREE.CylinderGeometry(0.03, 0.026, 0.05, 14));
  const stringX = (i: number, y: number) => {
    const t = (y - SADDLE_Y) / SCALE;
    const spread = 0.27 * (1 - t) + 0.175 * t;
    return -spread + (i * 2 * spread) / 5;
  };
  for (let i = 0; i < 6; i++) {
    const pin = new THREE.Mesh(pinGeo, mCream);
    pin.rotation.x = Math.PI / 2;
    pin.position.set(stringX(i, SADDLE_Y) * 0.95, SADDLE_Y - 0.15, TOP + 0.1);
    pin.castShadow = true;
    group.add(pin);
  }

  // ── Neck ──
  const neckLen = NUT_Y - 2.35;
  const neckGeo = new THREE.CylinderGeometry(
    neckHalf(NUT_Y),
    neckHalf(2.35),
    neckLen,
    28,
    1,
    false,
    Math.PI / 2,
    Math.PI,
  );
  const neck = add(neckGeo, mNeck);
  neck.scale.z = 0.55;
  neck.position.set(0, 2.35 + neckLen / 2, BOARD_Z);
  // Heel where the neck meets the body.
  const heel = add(new RoundedBoxGeometry(0.56, 0.5, 0.5, 3, 0.12), mNeck);
  heel.position.set(0, 2.55, TOP - 0.12);

  // Fretboard: a tapered board from the nut to the 20th fret.
  {
    const s = new THREE.Shape();
    s.moveTo(-neckHalf(BOARD_END), BOARD_END);
    s.lineTo(neckHalf(BOARD_END), BOARD_END);
    s.lineTo(neckHalf(NUT_Y), NUT_Y);
    s.lineTo(-neckHalf(NUT_Y), NUT_Y);
    s.closePath();
    const fb = add(new THREE.ExtrudeGeometry(s, { depth: BOARD_T, bevelEnabled: false }), mRose);
    fb.position.z = BOARD_Z;
  }
  const boardTop = BOARD_Z + BOARD_T;
  const fretGeo = keep(new THREE.CylinderGeometry(0.014, 0.014, 1, 8));
  for (let n = 1; n <= 20; n++) {
    const y = fretY(n);
    const f = new THREE.Mesh(fretGeo, mNickel);
    f.rotation.z = Math.PI / 2;
    f.scale.y = neckHalf(y) * 2 - 0.01;
    f.position.set(0, y, boardTop + 0.004);
    f.castShadow = true;
    group.add(f);
  }
  const dotGeo = keep(new THREE.CircleGeometry(0.042, 24));
  const dot = (x: number, n: number) => {
    const d = new THREE.Mesh(dotGeo, mPearl);
    d.position.set(x, (fretY(n - 1) + fretY(n)) / 2, boardTop + 0.002);
    group.add(d);
  };
  for (const n of [3, 5, 7, 9, 15, 17]) dot(0, n);
  dot(-0.11, 12);
  dot(0.11, 12);
  const nut = add(new RoundedBoxGeometry(neckHalf(NUT_Y) * 2, 0.06, 0.07, 2, 0.015), mBone);
  nut.position.set(0, NUT_Y + 0.02, boardTop + 0.02);

  // ── Headstock ──
  const head = new THREE.Group();
  head.position.set(0, NUT_Y + 0.05, BOARD_Z);
  head.rotation.x = HEAD_TILT;
  group.add(head);
  {
    const s = new THREE.Shape();
    s.moveTo(-0.27, 0);
    s.lineTo(0.27, 0);
    s.bezierCurveTo(0.36, 0.6, 0.4, 1.2, 0.42, 1.68);
    s.quadraticCurveTo(0.2, 1.84, 0, 1.78);
    s.quadraticCurveTo(-0.2, 1.84, -0.42, 1.68);
    s.bezierCurveTo(-0.4, 1.2, -0.36, 0.6, -0.27, 0);
    const back = add(
      new THREE.ExtrudeGeometry(s, {
        depth: 0.13,
        bevelEnabled: true,
        bevelSize: 0.02,
        bevelThickness: 0.02,
        bevelSegments: 2,
      }),
      mNeck,
      head,
    );
    back.position.z = -0.15;
    const face = add(new THREE.ShapeGeometry(s, 24), mRose, head);
    face.position.z = 0.002;
  }
  const keys: THREE.Object3D[] = [];
  const postGeo = keep(new THREE.CylinderGeometry(0.03, 0.03, 0.14, 16));
  const bushGeo = keep(new THREE.CylinderGeometry(0.055, 0.055, 0.025, 20));
  const caseGeo = keep(new RoundedBoxGeometry(0.17, 0.2, 0.12, 3, 0.04));
  const shaftGeo = keep(new THREE.CylinderGeometry(0.018, 0.018, 0.16, 10));
  const buttonGeo = keep(new RoundedBoxGeometry(0.06, 0.22, 0.15, 3, 0.03));
  const posts: THREE.Vector3[] = [];
  for (let i = 0; i < 6; i++) {
    const side = i < 3 ? -1 : 1; // three each side, low strings on the left
    const row = i < 3 ? 2 - i : i - 3;
    const y = 0.45 + row * 0.47;
    const x = side * 0.24;
    const post = new THREE.Mesh(postGeo, mChrome);
    post.rotation.x = Math.PI / 2;
    post.position.set(x, y, 0.07);
    head.add(post);
    const bush = new THREE.Mesh(bushGeo, mChrome);
    bush.rotation.x = Math.PI / 2;
    bush.position.set(x, y, 0.012);
    head.add(bush);
    posts.push(new THREE.Vector3(x, y, 0.1));
    const housing = new THREE.Mesh(caseGeo, mChrome);
    housing.position.set(side * 0.3, y, -0.24);
    housing.castShadow = true;
    head.add(housing);
    const key = new THREE.Group();
    key.position.set(side * 0.38, y, -0.24);
    const shaft = new THREE.Mesh(shaftGeo, mChrome);
    shaft.rotation.z = Math.PI / 2;
    shaft.position.x = side * 0.08;
    key.add(shaft);
    const button = new THREE.Mesh(buttonGeo, mChrome);
    button.position.x = side * 0.19;
    button.castShadow = true;
    key.add(button);
    head.add(key);
    keys.push(key);
  }

  // ── Strings ──
  const strings: GuitarString[] = [];
  const gauges = [0.0115, 0.0095, 0.0078, 0.0062, 0.0048, 0.004];
  const nutTop = boardTop + 0.05;
  const saddleTop = TOP + 0.145;
  group.updateMatrixWorld(true);
  for (let i = 0; i < 6; i++) {
    const a = new THREE.Vector3(stringX(i, SADDLE_Y), SADDLE_Y, saddleTop);
    const b = new THREE.Vector3(stringX(i, NUT_Y), NUT_Y + 0.02, nutTop);
    const len = a.distanceTo(b);
    const g = keep(new THREE.CylinderGeometry(gauges[i]!, gauges[i]!, len, 6, 48, true));
    const m = new THREE.Mesh(g, i < 4 ? mBronze : mSteel);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    m.castShadow = true;
    group.add(m);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const base = Float32Array.from(pos.array as Float32Array);
    let amp = 0;
    const freq = [82, 110, 147, 196, 247, 330][i]! / 9;
    strings.push({
      mesh: m,
      pluck(amount) {
        amp = Math.max(amp, amount);
      },
      update(t, dt) {
        amp *= Math.exp(-dt * 1.6);
        const arr = pos.array as Float32Array;
        if (amp < 0.0004) {
          if (arr[0] !== base[0]) {
            arr.set(base);
            pos.needsUpdate = true;
          }
          return;
        }
        const wobble = amp * Math.sin(t * freq * Math.PI * 2);
        for (let v = 0; v < pos.count; v++) {
          const y = base[v * 3 + 1]!;
          const u = y / len + 0.5;
          arr[v * 3] = base[v * 3]! + wobble * Math.sin(Math.PI * u);
        }
        pos.needsUpdate = true;
      },
    });
    // The short, still piece of string from the nut to its tuning post.
    const post = head.localToWorld(posts[i]!.clone());
    group.worldToLocal(post);
    const tail = b.distanceTo(post);
    const tg = keep(new THREE.CylinderGeometry(gauges[i]!, gauges[i]!, tail, 6, 1, true));
    const tm = new THREE.Mesh(tg, i < 4 ? mBronze : mSteel);
    tm.position.copy(b).add(post).multiplyScalar(0.5);
    tm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), post.clone().sub(b).normalize());
    group.add(tm);
  }

  return {
    group,
    strings,
    keys,
    head,
    dispose() {
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
      for (const tx of [topTex, bumpTex, mahTex, neckTex, rwTex, tortTex]) tx.dispose();
    },
  };
}
