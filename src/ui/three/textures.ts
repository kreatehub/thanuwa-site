import * as THREE from 'three';

/**
 * Wood and other surface textures, painted on a canvas so nothing extra is downloaded. Each is
 * made once and shared by every scene.
 */

type Paint = (g: CanvasRenderingContext2D, w: number, h: number, rnd: () => number) => void;

const cache = new Map<string, THREE.CanvasTexture>();

/** Small seeded random numbers, so the grain looks the same on every visit. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function make(key: string, w: number, h: number, seed: number, paint: Paint, colour = true) {
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  paint(g, w, h, seeded(seed));
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  if (colour) tex.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, tex);
  return tex;
}

/** Long wood fibres running down the canvas, with gentle waves and colour changes. */
function grain(
  g: CanvasRenderingContext2D,
  w: number,
  h: number,
  rnd: () => number,
  base: [number, number, number],
  dark: [number, number, number],
  lines: number,
  waviness: number,
  alpha: number,
) {
  g.fillStyle = `rgb(${base.join(',')})`;
  g.fillRect(0, 0, w, h);
  // Broad bands of slightly lighter and darker wood.
  for (let i = 0; i < 14; i++) {
    const x = rnd() * w;
    const bw = 20 + rnd() * 90;
    const grad = g.createLinearGradient(x - bw, 0, x + bw, 0);
    const k = rnd() < 0.5 ? 'rgba(255,240,210,' : `rgba(${dark.join(',')},`;
    grad.addColorStop(0, k + '0)');
    grad.addColorStop(0.5, k + (0.06 + rnd() * 0.08) + ')');
    grad.addColorStop(1, k + '0)');
    g.fillStyle = grad;
    g.fillRect(x - bw, 0, bw * 2, h);
  }
  // Fine grain lines.
  for (let i = 0; i < lines; i++) {
    const x = rnd() * w;
    const a = alpha * (0.35 + rnd() * 0.9);
    const lw = 0.6 + rnd() * (rnd() < 0.15 ? 3 : 1.2);
    const phase = rnd() * Math.PI * 2;
    const freq = 1 + rnd() * 3;
    g.strokeStyle = `rgba(${dark.join(',')},${a})`;
    g.lineWidth = lw;
    g.beginPath();
    for (let y = 0; y <= h; y += 8) {
      const xx = x + Math.sin((y / h) * Math.PI * 2 * freq + phase) * waviness;
      if (y === 0) g.moveTo(xx, y);
      else g.lineTo(xx, y);
    }
    g.stroke();
  }
}

/** Pale spruce for the guitar top: tight, straight grain. */
export const spruce = () =>
  make('spruce', 1024, 1024, 7, (g, w, h, r) => grain(g, w, h, r, [212, 162, 96], [138, 84, 36], 260, 2.5, 0.38));

/** Matching bump texture for the spruce, so the grain catches the light. */
export const spruceBump = () =>
  make(
    'spruceBump',
    1024,
    1024,
    7,
    (g, w, h, r) => grain(g, w, h, r, [200, 200, 200], [40, 40, 40], 260, 2.5, 0.5),
    false,
  );

/** Warm reddish mahogany for the back, sides and neck. */
export const mahogany = () =>
  make('mahogany', 1024, 1024, 21, (g, w, h, r) => grain(g, w, h, r, [122, 52, 26], [52, 18, 8], 180, 6, 0.4));

/** Dark rosewood for the fretboard, bridge and headstock face. */
export const rosewood = () =>
  make('rosewood', 512, 1024, 33, (g, w, h, r) => grain(g, w, h, r, [58, 32, 22], [18, 8, 5], 160, 4, 0.55));

/** Light walnut for the metronome case. */
export const walnut = () =>
  make('walnut', 1024, 1024, 45, (g, w, h, r) => grain(g, w, h, r, [128, 78, 42], [60, 30, 12], 200, 9, 0.38));

/** Tortoiseshell for the pickguard and the pick. */
export const tortoise = () =>
  make('tortoise', 512, 512, 57, (g, w, h, r) => {
    g.fillStyle = '#3a1a08';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) {
      const x = r() * w;
      const y = r() * h;
      const rad = 8 + r() * 46;
      const grad = g.createRadialGradient(x, y, 0, x, y, rad);
      const c = r() < 0.55 ? '170,80,20' : r() < 0.5 ? '210,130,40' : '20,8,2';
      grad.addColorStop(0, `rgba(${c},${0.35 + r() * 0.4})`);
      grad.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = grad;
      g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
  });

/** The decorated ring around the sound hole: thin black, cream and pearl circles. */
export const rosette = () =>
  make('rosette', 512, 512, 69, (g, w, h, r) => {
    const cx = w / 2;
    const cy = h / 2;
    g.clearRect(0, 0, w, h);
    const ring = (r0: number, r1: number, style: string | CanvasGradient) => {
      g.beginPath();
      g.arc(cx, cy, r1, 0, Math.PI * 2);
      g.arc(cx, cy, r0, 0, Math.PI * 2, true);
      g.fillStyle = style;
      g.fill();
    };
    ring(200, 256, 'rgba(0,0,0,0)');
    ring(206, 214, '#1a0f08');
    ring(214, 218, '#efe3c8');
    ring(218, 236, '#1a0f08');
    // A band of pearl-like flecks.
    for (let i = 0; i < 260; i++) {
      const a = (i / 260) * Math.PI * 2;
      const rr = 222 + r() * 10;
      g.fillStyle = `hsl(${150 + r() * 120},55%,${65 + r() * 25}%)`;
      g.fillRect(cx + Math.cos(a) * rr - 2, cy + Math.sin(a) * rr - 2, 4, 4);
    }
    ring(236, 240, '#efe3c8');
    ring(240, 246, '#1a0f08');
  });
