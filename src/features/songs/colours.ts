import { IDX } from '../../theory/notes';

const PALETTE = ['#ffc93c', '#ff8a3d', '#ff6b57', '#ff7eb6', '#b49cff', '#4da8ff', '#19c3a6', '#7ed957'];
const rootIndex = (key: string | undefined) => {
  const r = String(key || 'C').match(/^[A-G][#b]?/);
  return r && IDX[r[0]] !== undefined ? IDX[r[0]]! : 0;
};
/** Card background colour, derived from the song's key. */
export const artColour = (key: string | undefined) => PALETTE[(rootIndex(key) * 7) % 8]!;
/** Vinyl label colour, a contrasting palette entry. */
export const labelColour = (key: string | undefined) => PALETTE[(rootIndex(key) * 7 + 3) % 8]!;
