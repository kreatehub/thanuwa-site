/** A strum pattern: one character per eighth-note slot. D down, U up, X muted chuk, . miss. */
export interface Pattern {
  id: string;
  steps: string;
  beats: number;
}

export const PATTERNS: Pattern[] = [
  { id: 'all-downs', steps: 'D.D.D.D.', beats: 4 },
  { id: 'pop', steps: 'D.DU.UDU', beats: 4 },
  { id: 'folk', steps: 'D.DUD.DU', beats: 4 },
  { id: 'waltz', steps: 'D.DUDU', beats: 3 },
  { id: 'ballad-6-8', steps: 'D..DUD', beats: 6 },
  { id: 'baila', steps: 'DXUDXU', beats: 6 },
  { id: 'reggae', steps: '.X.X.X.X', beats: 4 },
  { id: 'arpeggio', steps: 'D.D.D.D.', beats: 4 },
];

export const patternById = (id: string | undefined): Pattern | undefined => PATTERNS.find((p) => p.id === id);

export const PROGRESSIONS: string[][] = [
  ['G', 'Em', 'C', 'D'],
  ['C', 'G', 'Am', 'F'],
  ['Am', 'F', 'C', 'G'],
  ['G', 'C', 'D', 'G'],
  ['Am', 'F', 'G', 'Am'],
  ['C', 'G7', 'C', 'G7'],
  ['Em', 'C', 'G', 'D'],
  ['D', 'A', 'Bm', 'G'],
];

/** Chords offered by the one-minute changes drill. */
export const CHANGE_CHORDS = ['Em', 'Am', 'E', 'A', 'D', 'G', 'C', 'Dm', 'F', 'Bm', 'Fmaj7'];

/** Ear trainer pools for levels 1 and 2 (level 0 is major/minor). */
export const EAR_POOLS: string[][] = [
  ['G', 'Am', 'C', 'Em', 'D', 'Dm', 'A', 'E'],
  ['G', 'C', 'D', 'Em', 'Am'],
  ['C', 'D', 'E', 'G', 'A', 'Em', 'Am', 'Dm', 'E7', 'A7', 'D7', 'G7'],
];

/** Chords on the home page guitar neck, with their quality hint key. */
export const HERO_CHORDS: { chord: string; hint: 'major' | 'minor' | 'barre' }[] = [
  { chord: 'G', hint: 'major' },
  { chord: 'C', hint: 'major' },
  { chord: 'D', hint: 'major' },
  { chord: 'Em', hint: 'minor' },
  { chord: 'Am', hint: 'minor' },
  { chord: 'E', hint: 'major' },
  { chord: 'A', hint: 'major' },
  { chord: 'F', hint: 'barre' },
];

export const CHORD_COLLECTIONS: { id: string; chords: string[] }[] = [
  { id: 'beginner', chords: ['C', 'D', 'E', 'G', 'A', 'Em', 'Am', 'Dm'] },
  {
    id: 'colour',
    chords: [
      'A7',
      'B7',
      'C7',
      'D7',
      'E7',
      'G7',
      'Am7',
      'Em7',
      'Dm7',
      'Cmaj7',
      'Fmaj7',
      'Gmaj7',
      'Dsus2',
      'Dsus4',
      'Asus2',
      'Asus4',
      'Cadd9',
      'A7sus4',
    ],
  },
  { id: 'barre', chords: ['F', 'Fm', 'Bm', 'B', 'Bb', 'F#m', 'C#m', 'Gm', 'Cm', 'F#'] },
  { id: 'sinhala-keys', chords: ['Ebm', 'Eb', 'Ab', 'C#', 'Bbm', 'G#m', 'Db', 'F#m'] },
];
