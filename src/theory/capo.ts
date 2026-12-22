import { isEasy } from './shapes';
import { transposeChord } from './transpose';

export interface CapoResult {
  /** Capo fret, 0–7. */
  capo: number;
  /** The shapes to play with the capo on. */
  chords: string[];
  /** How many of those shapes are easy open chords. */
  easy: number;
}

/** Number of easy shapes with the capo on each fret 0–7. */
export function capoTable(chords: string[]): { capo: number; chords: string[]; easy: number }[] {
  const rows = [];
  for (let capo = 0; capo <= 7; capo++) {
    const shapes = chords.map((c) => transposeChord(c, -capo));
    rows.push({ capo, chords: shapes, easy: shapes.filter(isEasy).length });
  }
  return rows;
}

/** The capo position that gives the most easy shapes, preferring lower frets on a tie. */
export function capoFind(chords: string[]): CapoResult {
  let best: (CapoResult & { score: number }) | null = null;
  for (const row of capoTable(chords)) {
    const score = row.easy - row.capo * 0.05;
    if (!best || score > best.score) best = { ...row, score };
  }
  return { capo: best!.capo, chords: best!.chords, easy: best!.easy };
}
