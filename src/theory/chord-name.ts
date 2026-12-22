/** Accepts chord symbols such as G, Am7, Cmaj7, Dsus4, F#m7b5, Cadd9, D/F#. */
export const CHORD_RE = /^[A-G][#b]?(m|min|maj|M|dim|aug|sus|add)?\d*(sus\d|add\d|maj\d|[b#]\d)*(\/[A-G][#b]?)?$/;

export const isChord = (token: string): boolean => CHORD_RE.test(token);

/** The part before a slash: "D/F#" → "D". */
export const baseChord = (name: string): string => String(name).split('/')[0] ?? '';
