// Generated from the prototype's LEVELS. Text lives in i18n under levels.* and lessons.*.
export interface Lesson {
  id: string;
  chords?: string[];
  link?: string;
  song?: string;
}
export interface Level {
  n: number;
  lessons: Lesson[];
}

export const LEVELS: Level[] = [
  { n: 0, lessons: [{ id: '0a' }, { id: '0b' }, { id: '0c', link: '/tuning' }, { id: '0d' }] },
  {
    n: 1,
    lessons: [
      { id: '1a', chords: ['Em', 'Am'] },
      { id: '1b', chords: ['E', 'A', 'D'] },
      { id: '1c', chords: ['G', 'C'] },
      { id: '1d', link: '/practice' },
      { id: '1e', song: 'b-grace' },
    ],
  },
  {
    n: 2,
    lessons: [
      { id: '2a', link: '/practice' },
      { id: '2b', link: '/practice' },
      { id: '2c' },
      { id: '2d', song: 'b-baila' },
      { id: '2e', link: '/practice' },
    ],
  },
  {
    n: 3,
    lessons: [
      { id: '3a', chords: ['Fmaj7', 'F'] },
      { id: '3b', chords: ['Bm', 'F#m'] },
      { id: '3c', link: '/chords' },
      { id: '3d', chords: ['Dsus4', 'Dsus2', 'Cmaj7', 'Am7'] },
      { id: '3e' },
    ],
  },
  { n: 4, lessons: [{ id: '4a' }, { id: '4b' }, { id: '4c' }, { id: '4d' }, { id: '4e' }] },
  { n: 5, lessons: [{ id: '5a' }, { id: '5b', link: '/practice' }, { id: '5c' }, { id: '5d' }, { id: '5e' }] },
];

export const LESSON_COUNT = LEVELS.reduce((a, l) => a + l.lessons.length, 0);
export const PROBLEM_COUNT = 10;
