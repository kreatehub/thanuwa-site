import { isChord } from '../theory/chord-name';

const stripMarks = (t: string) => t.replace(/[|()]/g, '');
const tokens = (line: string) =>
  line
    .trim()
    .split(/\s+/)
    .filter((t) => !/^[|\-/.x0-9]+$/i.test(t))
    .map(stripMarks);
const isChordLine = (line: string) => {
  if (!line.trim()) return false;
  const t = tokens(line).filter(Boolean);
  return t.length > 0 && t.every(isChord);
};

let segmenter: Intl.Segmenter | null | undefined;
/**
 * Moves an insert position back to a safe place in the lyric, so a chord never splits a
 * Sinhala consonant from its vowel sign (one grapheme cluster), nor a conjunct such as ප්‍ර,
 * whose halves are joined with a zero-width joiner across two clusters.
 */
export function snapToGrapheme(text: string, pos: number): number {
  if (pos <= 0 || pos >= text.length) return pos;
  if (segmenter === undefined) segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter() : null;
  if (!segmenter) return pos;
  const starts: number[] = [];
  for (const g of segmenter.segment(text)) starts.push(g.index);
  let k = 0;
  while (k + 1 < starts.length && starts[k + 1]! <= pos) k++;
  while (k > 0 && text[starts[k]! - 1] === '\u200d') k--;
  return starts[k]!;
}

/**
 * Converts "chords written above the lyrics" into inline ChordPro.
 *
 *     G          Em            →   [G]First line of [Em]words
 *     First line of words
 *
 * Chord-only lines become bracketed chords, and `[Verse]` style headings become `{c: Verse}`.
 */
export function convertChordsAbove(text: string): string {
  const lines = text.split(/\r?\n/);
  const out: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    if (isChordLine(line)) {
      const next = lines[i + 1];
      if (next !== undefined && next.trim() && !isChordLine(next) && !/^\s*[[{]/.test(next)) {
        let lyric = next;
        const positions: [number, string][] = [];
        line.replace(/\S+/g, (m, offset: number) => {
          const c = stripMarks(m);
          if (isChord(c)) positions.push([offset, c]);
          return m;
        });
        for (const [offset, chord] of positions.reverse()) {
          if (lyric.length < offset) lyric = lyric.padEnd(offset);
          const at = snapToGrapheme(lyric, offset);
          lyric = lyric.slice(0, at) + '[' + chord + ']' + lyric.slice(at);
        }
        out.push(lyric.replace(/\s+$/, ''));
        i++;
      } else {
        out.push(
          line.replace(/\S+/g, (m) => {
            const c = stripMarks(m);
            return isChord(c) ? m.replace(c, '[' + c + ']') : m;
          }),
        );
      }
    } else {
      const heading = line.match(/^\s*\[([^\]]+)\]\s*$/);
      out.push(heading && !isChord(heading[1]!.trim()) ? '{c: ' + heading[1]!.trim() + '}' : line);
    }
  }
  return out.join('\n');
}
