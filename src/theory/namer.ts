import { NOTES, OPEN_STRINGS } from './notes';
import type { Shape } from './shapes';

/**
 * Interval sets (semitones above the root) for each chord quality we can name, in preference order.
 * The order matches the prototype exactly: its object literal put number-like keys ("5", "6", "7", "9") first.
 */
const QUALITIES: [string, number[]][] = [
  ['5', [0, 7]],
  ['6', [0, 4, 7, 9]],
  ['7', [0, 4, 7, 10]],
  ['9', [0, 2, 4, 7, 10]],
  ['', [0, 4, 7]],
  ['m', [0, 3, 7]],
  ['maj7', [0, 4, 7, 11]],
  ['m7', [0, 3, 7, 10]],
  ['sus2', [0, 2, 7]],
  ['sus4', [0, 5, 7]],
  ['dim', [0, 3, 6]],
  ['aug', [0, 4, 8]],
  ['m6', [0, 3, 7, 9]],
  ['add9', [0, 2, 4, 7]],
  ['madd9', [0, 2, 3, 7]],
  ['7sus4', [0, 5, 7, 10]],
  ['dim7', [0, 3, 6, 9]],
  ['m7b5', [0, 3, 6, 10]],
];

/**
 * Names the chord made by a set of frets. Returns candidate names, best first
 * (root-position names before slash chords), or null if fewer than two distinct notes sound.
 */
export function nameFromShape(frets: Shape): string[] | null {
  const pcs: number[] = [];
  const bass = frets.findIndex((x) => x >= 0);
  frets.forEach((x, i) => {
    if (x >= 0) pcs.push((OPEN_STRINGS[i]! + x) % 12);
  });
  const set = [...new Set(pcs)];
  if (set.length < 2) return null;
  const bassPc = (OPEN_STRINGS[bass]! + frets[bass]!) % 12;
  const results: { name: string; score: number }[] = [];
  for (const root of set) {
    const intervals = set
      .map((p) => (p - root + 12) % 12)
      .sort((a, b) => a - b)
      .join(',');
    QUALITIES.forEach(([q, iv], order) => {
      if (iv.join(',') === intervals) {
        const name = NOTES[root] + q + (root !== bassPc ? '/' + NOTES[bassPc] : '');
        results.push({ name, score: (root === bassPc ? 0 : 1) + order * 0.01 });
      }
    });
  }
  results.sort((a, b) => a.score - b.score);
  return results.map((r) => r.name);
}
