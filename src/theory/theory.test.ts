import { describe, expect, it } from 'vitest';
import { transposeChord } from './transpose';
import { capoFind, capoTable } from './capo';
import { nameFromShape } from './namer';
import { isEasy, shapeFor } from './shapes';
import { isChord } from './chord-name';
import { difficultyOf } from './difficulty';

describe('transposeChord', () => {
  it('moves roots and slash bass notes', () => {
    expect(transposeChord('G', 2)).toBe('A');
    expect(transposeChord('D/F#', 2)).toBe('E/Ab');
    expect(transposeChord('Am7', -2)).toBe('Gm7');
  });
  it('wraps around the octave in both directions', () => {
    expect(transposeChord('B', 1)).toBe('C');
    expect(transposeChord('C', -1)).toBe('B');
    expect(transposeChord('E', 24)).toBe('E');
  });
  it('spells black keys as the prototype does (C#, Eb, F#, Ab, Bb)', () => {
    expect(['C', 'D', 'F', 'G', 'A'].map((c) => transposeChord(c, 1))).toEqual(['C#', 'Eb', 'F#', 'Ab', 'Bb']);
  });
  it('accepts enharmonic input', () => {
    expect(transposeChord('Db', 0)).toBe('C#');
    expect(transposeChord('A#m', 0)).toBe('Bbm');
  });
});

describe('capo finder', () => {
  it('turns Kawada Ho (Ebm C# B) into mostly open shapes at the lowest useful fret', () => {
    // capo 1 (Dm C Bb) and capo 6 (Am G F) both give 3 of 4 easy shapes; the lower fret wins
    expect(capoFind(['Ebm', 'C#', 'B', 'C#'])).toEqual({ capo: 1, chords: ['Dm', 'C', 'Bb', 'C'], easy: 3 });
  });
  it('needs no capo when everything is already open', () => {
    expect(capoFind(['G', 'C', 'D', 'Em'])).toEqual({ capo: 0, chords: ['G', 'C', 'D', 'Em'], easy: 4 });
  });
  it('prefers the lowest fret on a tie', () => {
    expect(capoFind(['Ab', 'Db', 'Eb']).capo).toBe(1);
  });
  it('reports every fret 0–7', () => {
    expect(capoTable(['F']).map((r) => r.easy)).toEqual([0, 1, 0, 1, 0, 1, 0, 0]);
  });
});

describe('chord namer', () => {
  it('names open chords', () => {
    expect(nameFromShape([-1, 3, 2, 0, 1, 0])?.[0]).toBe('C');
    expect(nameFromShape([0, 2, 2, 0, 0, 0])?.[0]).toBe('Em');
    expect(nameFromShape([-1, -1, 0, 2, 3, 2])?.[0]).toBe('D');
    expect(nameFromShape([3, 2, 0, 0, 0, 1])?.[0]).toBe('G7');
  });
  it('names slash chords and offers alternatives', () => {
    expect(nameFromShape([0, 3, 2, 0, 1, 0])?.[0]).toBe('C/E');
    expect(nameFromShape([-1, 0, 2, 2, 1, 3])).toEqual(['Am7', 'C6/A']);
  });
  it('returns null for fewer than two notes', () => {
    expect(nameFromShape([-1, -1, -1, -1, -1, -1])).toBeNull();
    expect(nameFromShape([0, -1, -1, -1, -1, 0])).toBeNull();
  });
});

describe('shapes', () => {
  it('uses hand-picked shapes and easy alternatives', () => {
    expect(shapeFor('F')).toEqual([1, 3, 3, 2, 1, 1]);
    expect(shapeFor('F', true)).toEqual([-1, -1, 3, 2, 1, 1]);
  });
  it('builds movable barre shapes for anything else', () => {
    expect(shapeFor('Ebm')).toEqual([-1, 6, 8, 8, 7, 6]);
    expect(shapeFor('G#7')).toEqual([4, 6, 4, 5, 4, 4]);
  });
  it('falls back to the major shape for qualities without a template, as the prototype did', () => {
    expect(shapeFor('Caug')).toEqual([-1, 3, 5, 5, 5, 3]);
  });
  it('returns null for names that are not chords', () => {
    expect(shapeFor('H7')).toBeNull();
  });
  it('judges easiness by the chord before the slash', () => {
    expect(isEasy('D/F#')).toBe(true);
    expect(isEasy('Bm')).toBe(false);
  });
  it('recognises chord symbols', () => {
    expect(['G', 'F#m7b5', 'Cadd9', 'D/F#', 'Bbmaj7'].every(isChord)).toBe(true);
    expect(['Verse', 'H7', 'x'].some(isChord)).toBe(false);
  });
});

describe('difficulty', () => {
  it('rates songs by their hardest chords', () => {
    expect(difficultyOf('[G][C][D][Em]')).toBe('beginner');
    expect(difficultyOf('[G][Bm]')).toBe('intermediate');
    expect(difficultyOf('[Ebm][C#][Ab]')).toBe('advanced');
  });
});
