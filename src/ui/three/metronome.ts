import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { walnut } from './textures';

/** A classic wooden pyramid metronome with a swinging steel pendulum (1 unit ≈ 5 cm). */
export interface Metronome {
  group: THREE.Group;
  /** The pendulum, to swing around its pivot. */
  arm: THREE.Object3D;
  dispose(): void;
}

export function buildMetronome(): Metronome {
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const add = (g: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D = group) => {
    geos.push(g);
    const mesh = new THREE.Mesh(g, m);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const tex = walnut().clone();
  tex.repeat.set(0.35, 0.35);
  tex.needsUpdate = true;
  const wood = new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.07 });
  const steel = new THREE.MeshStandardMaterial({ color: 0xeeeeee, metalness: 1, roughness: 0.15 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xd9a84a, metalness: 1, roughness: 0.22 });
  const face = new THREE.MeshStandardMaterial({ color: 0xf2e6c9, roughness: 0.55 });
  const ink = new THREE.MeshStandardMaterial({ color: 0x2a1a10, roughness: 0.8 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1a0d06, roughness: 0.9 });
  mats.push(wood, steel, brass, face, ink, dark);

  // Pyramid case: a four-sided frustum, wider at the bottom.
  const H = 4.2;
  const caseGeo = new THREE.CylinderGeometry(0.55, 1.6, H, 4, 1);
  caseGeo.rotateY(Math.PI / 4);
  caseGeo.scale(1, 1, 0.62);
  const body = add(caseGeo, wood);
  body.position.y = H / 2 + 0.35;
  // Plinth and top cap.
  add(new RoundedBoxGeometry(2.6, 0.38, 1.75, 4, 0.08), wood).position.y = 0.19;
  add(new RoundedBoxGeometry(0.9, 0.18, 0.62, 3, 0.06), wood).position.y = H + 0.42;

  // The recessed front panel with its tempo scale.
  const slope = Math.atan((0.7 - 0.241) / H);
  const panelShape = new THREE.Shape();
  panelShape.moveTo(-0.55, 0.9);
  panelShape.lineTo(0.55, 0.9);
  panelShape.lineTo(0.3, H - 0.15);
  panelShape.lineTo(-0.3, H - 0.15);
  panelShape.closePath();
  const panel = add(new THREE.ShapeGeometry(panelShape), dark);
  // Tilt the panel to lie on the sloping front of the case.
  panel.rotation.x = -slope;
  panel.position.set(0, 0, 0.745);
  const scale = add(new THREE.PlaneGeometry(0.22, H - 1.3), face, panel);
  scale.position.set(0, (H + 0.75) / 2, 0.01);
  for (let i = 0; i < 16; i++) {
    const tick = add(new THREE.PlaneGeometry(i % 4 === 0 ? 0.16 : 0.09, 0.018), ink, scale);
    tick.position.set(0, -((H - 1.3) / 2) + 0.15 + i * ((H - 1.6) / 15), 0.002);
  }

  // Pendulum: pivots low on the front, with a sliding brass weight.
  const armBase = new THREE.Group();
  armBase.position.set(0, 1.15, 0.7);
  armBase.rotation.x = -slope;
  group.add(armBase);
  const arm = new THREE.Group();
  armBase.add(arm);
  const rod = add(new THREE.CylinderGeometry(0.035, 0.035, 3.3, 12), steel, arm);
  rod.position.y = 1.55;
  const weight = add(new THREE.CylinderGeometry(0.2, 0.26, 0.32, 6), brass, arm);
  weight.position.y = 2.1;
  const tip = add(new THREE.SphereGeometry(0.07, 16, 12), steel, arm);
  tip.position.y = 3.2;
  const pivot = add(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 20), brass);
  pivot.rotation.x = Math.PI / 2;
  pivot.position.set(0, 1.15, 0.68);
  // Winding key on the side.
  const keyGeo = new RoundedBoxGeometry(0.08, 0.38, 0.28, 3, 0.04);
  const winder = add(keyGeo, brass);
  winder.position.set(1.15, 1.2, 0);

  return {
    group,
    arm,
    dispose() {
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
      tex.dispose();
    },
  };
}
