/** One chord and the lyric text that follows it until the next chord. */
export interface Segment {
  chord: string;
  lyric: string;
}

export type SheetLine = { type: 'section'; label: string } | { type: 'gap' } | { type: 'line'; segments: Segment[] };

export interface Sheet {
  lines: SheetLine[];
}
