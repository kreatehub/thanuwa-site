import { isChord } from '../theory/chord-name';
import type { Sheet, SheetLine, Segment } from './model';

const DIRECTIVE = /^\s*\{(\w+)(?::\s*(.*?))?\s*\}\s*$/;

/**
 * Parses a ChordPro-style sheet: `[G]lyrics` chords, `{c: Verse}` comments and
 * `{soc}`/`{sov}` section starts. Other directives are ignored. Bracketed text that
 * isn't a chord is kept as lyric text.
 */
export function parseChordPro(text: string | null | undefined): Sheet {
  const lines: SheetLine[] = [];
  for (const raw of String(text || '').split(/\r?\n/)) {
    const d = raw.match(DIRECTIVE);
    if (d) {
      const key = d[1]!.toLowerCase();
      const value = (d[2] || '').trim();
      if (['c', 'comment', 'ci'].includes(key)) lines.push({ type: 'section', label: value });
      else if (/^(soc|start_of_chorus)$/.test(key)) lines.push({ type: 'section', label: value || 'Chorus' });
      else if (/^(sov|start_of_verse)$/.test(key)) lines.push({ type: 'section', label: value || 'Verse' });
      continue;
    }
    if (!raw.trim()) {
      lines.push({ type: 'gap' });
      continue;
    }
    const parts = raw.split(/\[([^\]]+)\]/);
    const segments: Segment[] = [];
    if (parts[0]) segments.push({ chord: '', lyric: parts[0] });
    for (let i = 1; i < parts.length; i += 2) {
      const token = parts[i]!.trim();
      const after = parts[i + 1] || '';
      if (isChord(token)) segments.push({ chord: token, lyric: after });
      else segments.push({ chord: '', lyric: '[' + parts[i] + ']' + after });
    }
    lines.push({ type: 'line', segments });
  }
  return { lines };
}

/** A line with chords and nothing but bar lines, dots or dashes between them renders as a bar grid. */
export const isBarLine = (segments: Segment[]): boolean =>
  segments.some((s) => s.chord) && segments.every((s) => /^[\s|.-]*$/.test(s.lyric));

/** Unique chords in order of first appearance. */
export function songChords(body: string): string[] {
  const found = new Set<string>();
  for (const m of String(body).matchAll(/\[([^\]]+)\]/g)) {
    const token = m[1]!.trim();
    if (isChord(token)) found.add(token);
  }
  return [...found];
}
