import { describe, expect, it } from 'vitest';
import { isBarLine, parseChordPro, songChords } from './parse';
import { convertChordsAbove, snapToGrapheme } from './convert-above';
import { fileName, toChordPro, toText } from './export';

describe('parseChordPro', () => {
  it('splits lyric lines into chord + syllable segments', () => {
    expect(parseChordPro('A[G]mazing [G7]grace').lines).toEqual([
      {
        type: 'line',
        segments: [
          { chord: '', lyric: 'A' },
          { chord: 'G', lyric: 'mazing ' },
          { chord: 'G7', lyric: 'grace' },
        ],
      },
    ]);
  });
  it('reads section directives and blank lines', () => {
    expect(parseChordPro('{c: Verse}\n\n{soc}\n{sov: Two}').lines).toEqual([
      { type: 'section', label: 'Verse' },
      { type: 'gap' },
      { type: 'section', label: 'Chorus' },
      { type: 'section', label: 'Two' },
    ]);
  });
  it('ignores unknown directives and keeps non-chord brackets as text', () => {
    expect(parseChordPro('{title: X}\n[Chorus]').lines).toEqual([
      { type: 'line', segments: [{ chord: '', lyric: '[Chorus]' }] },
    ]);
  });
  it('handles Sinhala lyrics', () => {
    const [line] = parseChordPro('[G]මුහුදු සුළඟේ [Em]ඔබ').lines;
    expect(line).toEqual({
      type: 'line',
      segments: [
        { chord: 'G', lyric: 'මුහුදු සුළඟේ ' },
        { chord: 'Em', lyric: 'ඔබ' },
      ],
    });
  });
  it('detects bar-grid lines', () => {
    const grid = parseChordPro('| [G] | [Em] |').lines[0];
    const lyric = parseChordPro('[G]la la').lines[0];
    expect(grid?.type === 'line' && isBarLine(grid.segments)).toBe(true);
    expect(lyric?.type === 'line' && isBarLine(lyric.segments)).toBe(false);
  });
  it('lists unique chords in order', () => {
    expect(songChords('[G]a [C]b [G]c [Nope] [D/F#]')).toEqual(['G', 'C', 'D/F#']);
  });
});

describe('convertChordsAbove', () => {
  it('moves chords into the lyric line at their column', () => {
    expect(convertChordsAbove('G             Em\nFirst line of words')).toBe('[G]First line of [Em]words');
  });
  it('brackets chord-only lines and turns [Verse] headings into comments', () => {
    expect(convertChordsAbove('[Verse]\n| G | Em |')).toBe('{c: Verse}\n| [G] | [Em] |');
  });
  it('pads short lyric lines', () => {
    expect(convertChordsAbove('G      D\nHi')).toBe('[G]Hi     [D]');
  });
  it('never splits a Sinhala consonant from its vowel sign', () => {
    // column 1 falls between ම and its vowel sign ු
    expect(convertChordsAbove(' G\nමුහුදු')).toBe('[G]මුහුදු');
  });
  it('keeps ZWJ conjuncts such as ප්‍ර together', () => {
    const word = 'ප්‍රේමය'; // ප ් ZWJ ර ේ ම ය
    expect(snapToGrapheme(word, 3)).toBe(0);
    expect(convertChordsAbove('   C\n' + word)).toBe('[C]' + word);
  });
});

describe('export', () => {
  const song = {
    title: 'Four Little Chords',
    artist: 'Thanuwa',
    key: 'G',
    capo: 0,
    tempo: 80,
    body: '{c: Verse}\n[G]Four little [Em]chords',
  };
  it('writes chords above lyrics in .txt', () => {
    expect(toText(song, 2)).toBe(
      'Four Little Chords\nThanuwa\nKey: A  Capo: 0\n\n[Verse]\nA           F#m\nFour little chords\n\n— from thanuwa.lk\n',
    );
  });
  it('writes metadata and transposed chords in .cho', () => {
    expect(toChordPro(song, -2)).toBe(
      '{title: Four Little Chords}\n{artist: Thanuwa}\n{key: F}\n{capo: 0}\n{tempo: 80}\n\n{c: Verse}\n[F]Four little [Dm]chords\n',
    );
  });
  it('makes safe file names that keep Sinhala vowel signs', () => {
    expect(fileName("Knockin' on Heaven's Door")).toBe('Knockin_on_Heavens_Door');
    expect(fileName('මුහුදු සුළඟ')).toBe('මුහුදු_සුළඟ');
    expect(fileName('???')).toBe('song');
  });
});
