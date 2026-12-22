import { IDX, NOTES } from './notes';

/** Moves every note name in a chord symbol by `semitones` (including slash bass notes). */
export const transposeChord = (chord: string, semitones: number): string =>
  chord.replace(/[A-G][#b]?/g, (r) => (IDX[r] === undefined ? r : NOTES[(IDX[r] + semitones + 120) % 12]!));
