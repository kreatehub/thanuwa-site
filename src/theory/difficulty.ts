import { songChords } from '../chordpro/parse';
import { isHard } from './shapes';

export type Difficulty = 'beginner' | 'intermediate' | 'advanced';

/** Beginner: only open chords (at most six). Intermediate: up to two harder chords. */
export function difficultyOf(body: string): Difficulty {
  const chords = songChords(body);
  const hard = chords.filter(isHard).length;
  if (!hard && chords.length <= 6) return 'beginner';
  if (hard <= 2) return 'intermediate';
  return 'advanced';
}
