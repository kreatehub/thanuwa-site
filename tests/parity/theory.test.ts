import { describe, expect, it } from 'vitest';
import { proto } from './prototype';
import { isChord } from '../../src/theory/chord-name';
import { shapeFor, isEasy } from '../../src/theory/shapes';
import { transposeChord } from '../../src/theory/transpose';
import { capoFind } from '../../src/theory/capo';
import { nameFromShape } from '../../src/theory/namer';
import { difficultyOf } from '../../src/theory/difficulty';
import { parseChordPro, songChords } from '../../src/chordpro/parse';
import { toChordPro, toText } from '../../src/chordpro/export';
import { convertChordsAbove } from '../../src/chordpro/convert-above';
import { STARTER_BODIES } from './fixtures';

const call = (name: string, ...args: unknown[]) => (proto[name] as (...a: unknown[]) => unknown)(...args);

const ROOTS = [
  'C',
  'C#',
  'Db',
  'D',
  'D#',
  'Eb',
  'E',
  'F',
  'F#',
  'Gb',
  'G',
  'G#',
  'Ab',
  'A',
  'A#',
  'Bb',
  'B',
  'Cb',
  'E#',
];
const QUALS = [
  '',
  'm',
  'min',
  'maj',
  'M',
  '7',
  'm7',
  'maj7',
  'dim',
  'dim7',
  'aug',
  'sus2',
  'sus4',
  'sus',
  'add9',
  'madd9',
  '6',
  'm6',
  '9',
  '5',
  'm7b5',
  '7sus4',
  'maj9',
  '11',
  '13',
  'mmaj7',
  '7#9',
];
const CHORDS = ROOTS.flatMap((r) => QUALS.flatMap((q) => [r + q, `${r}${q}/E`, `${r}${q}/F#`]));
const NOT_CHORDS = ['H', 'Cx', 'Verse', 'x', 'N.C.', 'Am/', '[G]', 'g', 'Gmaj', 'Dsus24'];

describe('prototype parity: theory', () => {
  it('recognises the same chord names', () => {
    for (const c of [...CHORDS, ...NOT_CHORDS]) expect(isChord(c), c).toBe(call('isChord', c));
  });

  it('draws the same shapes (normal and easy)', () => {
    for (const c of CHORDS)
      for (const easy of [false, true])
        expect(shapeFor(c, easy), `${c} easy=${easy}`).toEqual(call('shapeFor', c, easy));
  });

  it('transposes the same way in every direction', () => {
    for (const c of CHORDS)
      for (let n = -14; n <= 14; n++) expect(transposeChord(c, n)).toBe(call('transposeChord', c, n));
  });

  it('agrees on which chords are easy', () => {
    for (const c of CHORDS) expect(isEasy(c), c).toBe(call('isEasy', c));
  });

  it('finds the same capo position', () => {
    const progressions = [
      ['Ebm', 'C#', 'B', 'C#'],
      ['Ab', 'Fm', 'Db', 'Eb'],
      ['F#m', 'D', 'A', 'E'],
      ['G', 'C', 'D'],
      ['Bb', 'Gm', 'Eb', 'F'],
      ['C#m', 'A', 'E', 'B'],
      ['Bm', 'G', 'D', 'A'],
      ['Dm', 'Bb', 'F', 'C'],
    ];
    for (const p of progressions) {
      const mine = capoFind(p);
      const theirs = call('capoFind', p) as { c: number; t: string[]; e: number };
      expect([mine.capo, mine.chords, mine.easy], p.join(' ')).toEqual([theirs.c, theirs.t, theirs.e]);
    }
  });

  it('names every fret combination identically', () => {
    // every shape over frets 0–3 with a muted bass option: 5^6 = 15,625 shapes
    const vals = [-1, 0, 1, 2, 3];
    let checked = 0;
    const f = [0, 0, 0, 0, 0, 0];
    const rec = (i: number) => {
      if (i === 6) {
        expect(nameFromShape(f), f.join(',')).toEqual(call('nameFromShape', [...f]));
        checked++;
        return;
      }
      for (const v of vals) {
        f[i] = v;
        rec(i + 1);
      }
    };
    rec(0);
    expect(checked).toBe(15625);
  });
});

describe('prototype parity: ChordPro', () => {
  const samples = [
    ...STARTER_BODIES,
    '{soc}\n[G]la [Bogus]la\n{eoc}\n{sov: V2}\n\n[Am7/G]x',
    '',
    'no chords here',
    '| [G] | [C] |',
  ];

  it('parses sheets into the same structure', () => {
    for (const b of samples) {
      const theirs = call('parseCP', b) as { lines: { t: string; v?: string; segs?: { c: string; l: string }[] }[] };
      const expected = theirs.lines.map((l) =>
        l.t === 'sec'
          ? { type: 'section', label: l.v }
          : l.t === 'gap'
            ? { type: 'gap' }
            : { type: 'line', segments: l.segs!.map((s) => ({ chord: s.c, lyric: s.l })) },
      );
      expect(parseChordPro(b).lines).toEqual(expected);
      expect(songChords(b)).toEqual(call('songChords', b));
    }
  });

  it('rates difficulty the same', () => {
    for (const b of samples) expect(difficultyOf(b)).toBe(String(call('levelOf', b)).toLowerCase());
  });

  it('exports identical .txt and .cho files', () => {
    for (const body of samples)
      for (const tr of [-3, 0, 2]) {
        const song = { title: 'T', artist: 'A', key: 'G', capo: 2, tempo: 90, body };
        expect(toText(song, tr)).toBe(call('toText', song, tr));
        expect(toChordPro(song, tr)).toBe(call('toCho', song, tr));
      }
  });

  it('converts chords-above-lyrics identically for Latin text', () => {
    const inputs = [
      'G          Em\nFirst line of words\nC        D\nSecond line here',
      '[Verse]\nAm   F    C   G\n\nAm        F\nI walked along the beach',
      '| G | Em | C | D |\nG\nShort\n         C\nx',
      'Intro: G D Em C\n(G)   (D)\nla la la la la',
      'G  D\n[G]already bracketed',
    ];
    for (const t of inputs) expect(convertChordsAbove(t), t).toBe(call('convertAbove', t));
  });
});
