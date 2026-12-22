import { describe, expect, it } from 'vitest';
import { POPULAR_SONGS } from '../../content/songs';
import { lyricLines } from './Admin';

describe('lyricLines (same rule as the database check)', () => {
  it('counts only lines with words', () => {
    expect(lyricLines('{c: Verse}\n[G] [C] | [D] [G]\n\n[Em]  .  .  [C]')).toBe(0);
    expect(lyricLines('[G]Hello [C]world\nSecond line\n{c: Chorus}\n[D]')).toBe(2);
    expect(lyricLines('[G]මුහුදු [C]සුළඟ')).toBe(1);
  });
  it('finds no lyrics in the curated chords-only songs', () => {
    for (const s of POPULAR_SONGS.filter((x) => x.kind === 'chords')) expect(lyricLines(s.body), s.title).toBe(0);
  });
});
