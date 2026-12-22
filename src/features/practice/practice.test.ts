import { describe, expect, it } from 'vitest';
import { tapTempo } from './Metronome';
import { bestPerPair } from './Changes';
import { slugify } from '../songs/AddSong';

describe('practice helpers', () => {
  it('tap tempo averages intervals and clamps to 40–200', () => {
    expect(tapTempo([0])).toBeNull();
    expect(tapTempo([0, 500, 1000, 1500])).toBe(120);
    expect(tapTempo([0, 100])).toBe(200);
    expect(tapTempo([0, 2900])).toBe(40);
  });
  it('keeps the best score per chord pair, highest first', () => {
    expect(bestPerPair({ 'Em↔Am': [{ n: 12 }, { n: 30 }], 'G↔C': [{ n: 18 }] })).toEqual([
      ['Em↔Am', 30],
      ['G↔C', 18],
    ]);
  });
  it('makes URL slugs from titles', () => {
    expect(slugify("Knockin' on Heaven's Door")).toBe('knockin-on-heaven-s-door');
    expect(slugify('මුහුදු සුළඟ')).toBe('song');
  });
});
