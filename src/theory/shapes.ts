import { IDX, NOTES, SHARPS } from './notes';
import { baseChord } from './chord-name';

/** Six fret numbers, low E string first. -1 = muted, 0 = open. */
export type Shape = number[];

/** Hand-picked fingerings. Strings are written low E → high e, "x" = muted. */
export const CHORD_SHAPES: Readonly<Record<string, string>> = {
  C: 'x32010',
  C7: 'x32310',
  Cmaj7: 'x32000',
  Cadd9: 'x32033',
  D: 'xx0232',
  Dm: 'xx0231',
  D7: 'xx0212',
  Dm7: 'xx0211',
  Dsus2: 'xx0230',
  Dsus4: 'xx0233',
  Dmaj7: 'xx0222',
  E: '022100',
  Em: '022000',
  E7: '020100',
  Em7: '022030',
  Esus4: '022200',
  A: 'x02220',
  Am: 'x02210',
  A7: 'x02020',
  Am7: 'x02010',
  Asus2: 'x02200',
  Asus4: 'x02230',
  A7sus4: 'x02030',
  Amaj7: 'x02120',
  G: '320003',
  G7: '320001',
  Gmaj7: '320002',
  F: '133211',
  Fmaj7: 'xx3210',
  B7: 'x21202',
  Bm: 'x24432',
  Bb: 'x13331',
  'F#m': '244222',
  'C#m': 'x46654',
  B: 'x24442',
  Gm: '355333',
  Cm: 'x35543',
  Fm: '133111',
  'F#': '244322',
};

/** Simpler four-string versions of barre chords, used by "Easy shapes". */
export const EASY_SHAPES: Readonly<Record<string, string>> = {
  F: 'xx3211',
  Bm: 'xx4432',
  B: 'xx4442',
  Bb: 'xx3331',
  'F#m': 'xx4222',
  Gm: 'xx0333',
  Fm: 'xx3111',
  'F#': 'xx4322',
};

/** Chords a beginner can play with open shapes. */
export const EASY_CHORDS: ReadonlySet<string> = new Set([
  'C',
  'D',
  'Dm',
  'E',
  'Em',
  'G',
  'A',
  'Am',
  'E7',
  'A7',
  'D7',
  'G7',
  'B7',
  'C7',
  'Am7',
  'Em7',
  'Dm7',
  'Dsus2',
  'Dsus4',
  'Asus2',
  'Asus4',
  'A7sus4',
  'Fmaj7',
  'Cmaj7',
  'Cadd9',
  'Gmaj7',
  'Esus4',
  'Amaj7',
  'Dmaj7',
]);

export const parseShape = (s: string): Shape => s.split('').map((c) => (c === 'x' ? -1 : +c));

/** Movable barre templates relative to the open E and A shapes. */
const E_TEMPLATES: Record<string, Shape> = {
  '': [0, 2, 2, 1, 0, 0],
  m: [0, 2, 2, 0, 0, 0],
  '7': [0, 2, 0, 1, 0, 0],
  m7: [0, 2, 0, 0, 0, 0],
  sus4: [0, 2, 2, 2, 0, 0],
};
const A_TEMPLATES: Record<string, Shape> = {
  '': [-1, 0, 2, 2, 2, 0],
  m: [-1, 0, 2, 2, 1, 0],
  '7': [-1, 0, 2, 0, 2, 0],
  m7: [-1, 0, 2, 0, 1, 0],
  maj7: [-1, 0, 2, 1, 2, 0],
  sus2: [-1, 0, 2, 2, 0, 0],
  sus4: [-1, 0, 2, 2, 3, 0],
  dim: [-1, 0, 1, 2, 1, -1],
};

/** Reduces any chord quality to one we have a movable template for. */
export function normalizeQuality(q: string): string {
  if (q === '' || q === 'maj' || q === 'M') return '';
  if (q === 'min') return 'm';
  if (['m', '7', 'm7', 'maj7', 'sus2', 'sus4', 'dim'].includes(q)) return q;
  if (/^m(?!aj)/.test(q)) return q.includes('7') ? 'm7' : 'm';
  if (q.includes('maj7')) return 'maj7';
  if (q.includes('7')) return '7';
  if (q.startsWith('sus')) return 'sus4';
  return '';
}

/** Finds a fingering for any chord name, or null if we can't draw one. */
export function shapeFor(name: string, easy = false): Shape | null {
  const base = baseChord(name);
  if (easy && EASY_SHAPES[base]) return parseShape(EASY_SHAPES[base]);
  if (CHORD_SHAPES[base]) return parseShape(CHORD_SHAPES[base]);
  const m = base.match(/^([A-G][#b]?)(.*)$/);
  if (!m || IDX[m[1]!] === undefined) return null;
  const root = IDX[m[1]!]!;
  const quality = m[2]!;
  for (const r of [NOTES[root], SHARPS[root]]) {
    const k = r + quality;
    const known = CHORD_SHAPES[k];
    if (known) return parseShape(easy && EASY_SHAPES[k] ? EASY_SHAPES[k] : known);
  }
  const q = normalizeQuality(quality);
  const candidates: { fret: number; template: Shape }[] = [];
  if (E_TEMPLATES[q]) candidates.push({ fret: (root - 4 + 12) % 12, template: E_TEMPLATES[q] });
  if (A_TEMPLATES[q]) candidates.push({ fret: (root - 9 + 12) % 12, template: A_TEMPLATES[q] });
  if (!candidates.length) return null;
  candidates.sort((a, b) => a.fret - b.fret);
  const best = candidates[0]!;
  return best.template.map((f) => (f < 0 ? -1 : f + best.fret));
}

export const isEasy = (chord: string): boolean => EASY_CHORDS.has(baseChord(chord));
export const isHard = (chord: string): boolean => !isEasy(chord);
