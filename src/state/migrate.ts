import { store } from './storage';

/**
 * The prototype stored English display labels as data. Translation would break those,
 * so on first load we convert them to stable ids. `tz-v` records the schema version.
 */
export const STORAGE_VERSION = 2;

const PATTERN_IDS: Record<string, string> = {
  'All downs (4/4)': 'all-downs',
  'Pop D-DU-UDU (4/4)': 'pop',
  'Folk D-DUD-DU (4/4)': 'folk',
  'Waltz (3/4)': 'waltz',
  'Ballad 6/8': 'ballad-6-8',
  'Baila 6/8 with mute': 'baila',
  'Reggae off-beat (4/4)': 'reggae',
  'Arpeggio (4/4)': 'arpeggio',
};
const LANG_IDS: Record<string, string> = { Sinhala: 'si', English: 'en', Tamil: 'ta', Instrumental: 'instrumental' };
const GOAL_IDS: Record<string, string> = { Sinhala: 'si', English: 'en', Both: 'both', Fingerstyle: 'fingerstyle' };
const FILTER_IDS: Record<string, string> = {
  All: 'all',
  Sinhala: 'si',
  English: 'en',
  Beginner: 'beginner',
  'Chords only': 'chords',
  Community: 'community',
  'My songbook ★': 'fav',
};
const MODE_IDS: Record<string, string> = { Physical: 'physical', Online: 'online', Both: 'both' };
const LEVEL_IDS: Record<string, string> = {
  Beginner: 'beginner',
  'All levels': 'all',
  Intermediate: 'intermediate',
  Advanced: 'advanced',
};

const map = (m: Record<string, string>, v: unknown, fallback: string) =>
  typeof v === 'string' ? (m[v] ?? (Object.values(m).includes(v) ? v : fallback)) : fallback;

type Obj = Record<string, unknown>;

export function migrateStorage(): void {
  if (store.get<number>('tz-v', 1) >= STORAGE_VERSION) return;

  const prof = store.get<Obj | null>('tz-prof', null);
  if (prof) store.set('tz-prof', { ...prof, goal: map(GOAL_IDS, prof.goal, 'both') });

  const filter = store.get<string | null>('tz-sfilter', null);
  if (filter !== null) store.set('tz-sfilter', map(FILTER_IDS, filter, 'all'));

  const mine = store.get<Obj[]>('tz-mysongs', []);
  if (mine.length)
    store.set(
      'tz-mysongs',
      mine.map((s) => ({
        ...s,
        slug: String(s.id),
        lang: map(LANG_IDS, s.lang, 'en'),
        pattern: map(PATTERN_IDS, s.pattern ?? s.pat, ''),
        kind: 'community',
        source: 'community',
      })),
    );

  const classes = store.get<Obj[]>('tz-classes', []);
  if (classes.length)
    store.set(
      'tz-classes',
      classes.map((c) => ({
        ...c,
        city: String(c.city ?? '').toLowerCase(),
        mode: map(MODE_IDS, c.mode, 'physical'),
        level: map(LEVEL_IDS, c.level, 'beginner'),
      })),
    );

  const reqs = store.get<Obj[]>('tz-reqs', []);
  if (reqs.length)
    store.set(
      'tz-reqs',
      reqs.map((r) => ({ id: r.id, title: r.title ?? r.t, votes: r.votes })),
    );

  store.set('tz-v', STORAGE_VERSION);
}
