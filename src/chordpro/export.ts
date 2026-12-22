import { isChord } from '../theory/chord-name';
import { transposeChord } from '../theory/transpose';
import { parseChordPro } from './parse';

export interface ExportableSong {
  title: string;
  artist?: string;
  key?: string;
  capo?: number;
  tempo?: number;
  body: string;
}

/** Plain text with chords above the lyrics, transposed by `tr` semitones. */
export function toText(s: ExportableSong, tr: number): string {
  let o = `${s.title}\n${s.artist || ''}\nKey: ${transposeChord(s.key || '', tr)}  Capo: ${s.capo || 0}\n\n`;
  for (const line of parseChordPro(s.body).lines) {
    if (line.type === 'section') {
      o += `[${line.label}]\n`;
      continue;
    }
    if (line.type === 'gap') {
      o += '\n';
      continue;
    }
    let chordLine = '';
    let lyricLine = '';
    for (const g of line.segments) {
      const c = g.chord ? transposeChord(g.chord, tr) : '';
      if (chordLine.length < lyricLine.length) chordLine = chordLine.padEnd(lyricLine.length);
      if (lyricLine.length < chordLine.length && c) lyricLine = lyricLine.padEnd(chordLine.length);
      chordLine += c ? c + ' ' : '';
      lyricLine += g.lyric;
    }
    o += (chordLine.trim() ? chordLine.trimEnd() + '\n' : '') + (lyricLine.trim() ? lyricLine + '\n' : '');
  }
  return o + '\n— from thanuwa.lk\n';
}

/** A ChordPro (.cho) file with metadata directives, transposed by `tr` semitones. */
export function toChordPro(s: ExportableSong, tr: number): string {
  const body = String(s.body).replace(/\[([^\]]+)\]/g, (m, t: string) =>
    isChord(t.trim()) ? '[' + transposeChord(t.trim(), tr) + ']' : m,
  );
  return (
    `{title: ${s.title}}\n{artist: ${s.artist || ''}}\n{key: ${transposeChord(s.key || '', tr)}}\n{capo: ${s.capo || 0}}\n` +
    `${s.tempo ? `{tempo: ${s.tempo}}\n` : ''}\n${body}\n`
  );
}

/** A safe file name from a song title (keeps Sinhala letters with their vowel signs). */
export const fileName = (title: string): string =>
  (title.replace(/[^\p{L}\p{M}\p{N} _-]/gu, '').trim() || 'song').replace(/\s+/g, '_');
