import type { Song } from '../data/types';

// Built-in songs from the prototype. These become 'editorial' rows in the database in Phase 2,
// and stay bundled so the songbook works offline.

export const STARTER_SONGS: Song[] = [
  {
    id: 'b-grace',
    slug: 'amazing-grace',
    title: 'Amazing Grace',
    artist: 'Traditional (1779)',
    lang: 'en',
    key: 'G',
    capo: 0,
    tempo: 84,
    pattern: 'waltz',
    kind: 'lyrics',
    source: 'starter',
    pop: 50,
    body: `{c: Verse}
A[G]mazing [G7]grace, how [C]sweet the [G]sound
That saved a wretch like [D]me
I [G]once was [G7]lost, but [C]now am [G]found
Was blind but [D]now I [G]see`,
  },
  {
    id: 'b-muhudu',
    slug: 'muhudu-sulanga',
    title: 'මුහුදු සුළඟ',
    titleEn: 'Muhudu Sulanga (Sea Breeze)',
    artist: 'Thanuwa original',
    lang: 'si',
    key: 'G',
    capo: 0,
    tempo: 92,
    pattern: 'ballad-6-8',
    kind: 'lyrics',
    source: 'starter',
    pop: 48,
    body: `{c: Intro}
[G] [Em] [C] [D]
{c: Verse}
[G]මුහුදු සුළඟේ [Em]ඔබ මතකයි
[C]රන් හිරු බැසයන [D]වෙරළ අයිනේ
[G]සෙමින් ගලනා [Em]රළ හඬ අතරේ
[C]ඔබේ නමයි මා [D]හද කියන්නේ
{c: Chorus}
[C]ගිටාරයේ [D]තනුවක් [G]වී [Em]
[C]මගේ හදවත [D]ඔබට [G]ගයයි`,
  },
  {
    id: 'b-first',
    slug: 'four-little-chords',
    title: 'Four Little Chords',
    artist: 'Thanuwa original',
    lang: 'en',
    key: 'G',
    capo: 0,
    tempo: 80,
    pattern: 'pop',
    kind: 'lyrics',
    source: 'starter',
    pop: 40,
    body: `{c: Verse}
[G]Four little chords and a [Em]brand new start
[C]Fingers are sore but I'm [D]learning by heart
[G]One minute changes, [Em]counting them slow
[C]Every day better, [D]now I know
{c: Chorus}
[C]Play it a[D]gain, [G]play it a[Em]gain
[C]Rain on the roof in [D]Colombo, and [G]then`,
  },
  {
    id: 'b-baila',
    slug: 'baila-practice-groove',
    title: 'Baila Practice Groove',
    artist: 'Thanuwa original',
    lang: 'instrumental',
    key: 'C',
    capo: 0,
    tempo: 110,
    pattern: 'baila',
    kind: 'chords',
    source: 'starter',
    pop: 44,
    body: `{c: Groove}
| [C] | [C] | [G7] | [G7] |
| [C] | [C] | [G7] | [C] |

{c: Bridge}
| [F] | [C] | [G7] | [C] |`,
  },
];

export const POPULAR_SONGS: Song[] = [
  {
    id: 'p-kawada',
    slug: 'kawada-ho',
    title: 'Kawada Ho',
    artist: 'Bathiya & Santhush',
    lang: 'si',
    key: 'Ebm',
    capo: 0,
    tempo: 96,
    pattern: 'pop',
    kind: 'chords',
    source: 'editorial',
    pop: 99,
    by: 'Thanuwa editors',
    body: `{c: Intro}
| [Ebm] | [Ebm] | [C#] | [C#] |
| [B] | [B] | [C#] | [C#] |`,
  },
  {
    id: 'p-marambari',
    slug: 'marambari',
    title: 'Marambari',
    artist: 'Edward Jayakody',
    lang: 'si',
    key: 'D',
    capo: 0,
    tempo: 88,
    pattern: 'ballad-6-8',
    kind: 'chords',
    source: 'editorial',
    pop: 97,
    by: 'Thanuwa editors',
    body: `{c: Intro}
| [D] | [D] | [F#m] | [F#m] |
| [Bm] | [Bm] | [A7] | [D] |

{c: Chorus}
| [G] | [A] | [D] | [D] |
| [G] | [D] | [A] | [A7] | [D] |`,
  },
  {
    id: 'p-sithata',
    slug: 'sithata-danunu-obe-adare',
    title: 'Sithata Danunu Obe Adare',
    artist: 'Damith Asanka',
    lang: 'si',
    key: 'Am',
    capo: 0,
    tempo: 84,
    pattern: 'ballad-6-8',
    kind: 'chords',
    source: 'editorial',
    pop: 95,
    by: 'Thanuwa editors',
    body: `{c: Intro}
| [Am] | [Am] | [G] | [G] |
| [G] | [G] | [G] | [G] |
| [F] | [F] | [G] | [G] |
| [Am] | [Am] | [Dm] | [Dm] |`,
  },
  {
    id: 'p-sindu',
    slug: 'sinhala-sindu-kiyana',
    title: 'Sinhala Sindu Kiyana',
    artist: 'Gunadasa Kapuge',
    lang: 'si',
    key: 'Dm',
    capo: 0,
    tempo: 76,
    pattern: 'waltz',
    kind: 'chords',
    source: 'editorial',
    pop: 93,
    by: 'Thanuwa editors',
    body: `{c: Intro}
| [Dm] |
| [C] | [Dm] | [Dm] |
| [C] | [Dm] |

{c: Theme}
| [Dm] | [Am] | [F] | [Dm] |
| [Dm] | [C] | [Am] | [C] |`,
  },
  {
    id: 'p-letitbe',
    slug: 'let-it-be',
    title: 'Let It Be',
    artist: 'The Beatles',
    lang: 'en',
    key: 'C',
    capo: 0,
    tempo: 72,
    pattern: 'pop',
    kind: 'chords',
    source: 'editorial',
    pop: 98,
    by: 'Thanuwa editors',
    body: `{c: Verse}
| [C] | [G] | [Am] | [F] |
| [C] | [G] | [F] | [C] |

{c: Chorus}
| [Am] | [G] | [F] | [C] |
| [C] | [G] | [F] | [C] |`,
  },
  {
    id: 'p-perfect',
    slug: 'perfect',
    title: 'Perfect',
    artist: 'Ed Sheeran',
    lang: 'en',
    key: 'Ab',
    capo: 1,
    tempo: 95,
    pattern: 'ballad-6-8',
    kind: 'chords',
    source: 'editorial',
    pop: 99,
    by: 'Thanuwa editors',
    body: `{c: Verse}
| [G] | [Em] | [C] | [D] |
| [G] | [Em] | [C] | [D] |

{c: Pre-chorus}
| [Em] | [C] | [G] | [D] |
| [Em] | [C] | [D] |

{c: Chorus}
| [Em] | [C] | [G] | [D] |
| [Em] | [C] | [G] | [D] |`,
  },
  {
    id: 'p-someone',
    slug: 'someone-like-you',
    title: 'Someone Like You',
    artist: 'Adele',
    lang: 'en',
    key: 'A',
    capo: 2,
    tempo: 67,
    pattern: 'arpeggio',
    kind: 'chords',
    source: 'editorial',
    pop: 96,
    by: 'Thanuwa editors',
    body: `{c: Verse}
| [G] | [D] | [Em] | [C] |
| [G] | [D] | [Em] | [C] |

{c: Chorus}
| [G] | [D] | [Em] | [C] |
| [G] | [D] | [Em] | [C] |`,
  },
  {
    id: 'p-wonderwall',
    slug: 'wonderwall',
    title: 'Wonderwall',
    artist: 'Oasis',
    lang: 'en',
    key: 'F#m',
    capo: 2,
    tempo: 87,
    pattern: 'pop',
    kind: 'chords',
    source: 'editorial',
    pop: 97,
    by: 'Thanuwa editors',
    body: `{c: Verse}
| [Em7] | [G] | [Dsus4] | [A7sus4] |
| [Em7] | [G] | [Dsus4] | [A7sus4] |

{c: Chorus}
| [Cadd9] | [Dsus4] | [Em7] | [Em7] |
| [Cadd9] | [Dsus4] | [Em7] | [Em7] |`,
  },
  {
    id: 'p-standby',
    slug: 'stand-by-me',
    title: 'Stand By Me',
    artist: 'Ben E. King',
    lang: 'en',
    key: 'A',
    capo: 0,
    tempo: 118,
    pattern: 'folk',
    kind: 'chords',
    source: 'editorial',
    pop: 90,
    by: 'Thanuwa editors',
    body: `{c: Verse & chorus}
| [A] | [A] | [F#m] | [F#m] |
| [D] | [E] | [A] | [A] |`,
  },
  {
    id: 'p-knockin',
    slug: 'knockin-on-heavens-door',
    title: "Knockin' on Heaven's Door",
    artist: 'Bob Dylan',
    lang: 'en',
    key: 'G',
    capo: 0,
    tempo: 68,
    pattern: 'pop',
    kind: 'chords',
    source: 'editorial',
    pop: 91,
    by: 'Thanuwa editors',
    body: `{c: Verse}
| [G] | [D] | [Am] | [Am] |
| [G] | [D] | [C] | [C] |

{c: Chorus}
| [G] | [D] | [Am] | [Am] |
| [G] | [D] | [C] | [C] |`,
  },
  {
    id: 'p-count',
    slug: 'count-on-me',
    title: 'Count on Me',
    artist: 'Bruno Mars',
    lang: 'en',
    key: 'C',
    capo: 0,
    tempo: 89,
    pattern: 'reggae',
    kind: 'chords',
    source: 'editorial',
    pop: 88,
    by: 'Thanuwa editors',
    body: `{c: Verse}
| [C] | [Em] | [Am] | [G] |
| [F] | [F] | [G] | [G] |

{c: Chorus}
| [C] | [Em] | [Am] | [G] |
| [F] | [G] | [C] | [C] |`,
  },
  {
    id: 'p-imagine',
    slug: 'imagine',
    title: 'Imagine',
    artist: 'John Lennon',
    lang: 'en',
    key: 'C',
    capo: 0,
    tempo: 75,
    pattern: 'all-downs',
    kind: 'chords',
    source: 'editorial',
    pop: 87,
    by: 'Thanuwa editors',
    body: `{c: Verse}
| [C] | [Cmaj7] | [F] | [F] |
| [C] | [Cmaj7] | [F] | [F] |

{c: Pre-chorus}
| [F] | [Am] | [Dm] | [F] |
| [G] | [G] | [G7] | [G7] |

{c: Chorus}
| [F] | [G] | [C] | [E7] |
| [F] | [G] | [C] | [C] |`,
  },
  {
    id: 'p-hallelujah',
    slug: 'hallelujah',
    title: 'Hallelujah',
    artist: 'Leonard Cohen',
    lang: 'en',
    key: 'C',
    capo: 0,
    tempo: 90,
    pattern: 'waltz',
    kind: 'chords',
    source: 'editorial',
    pop: 94,
    by: 'Thanuwa editors',
    body: `{c: Verse}
| [C] | [Am] | [C] | [Am] |
| [F] | [G] | [C] | [G] |
| [C] | [F] | [G] | [Am] |
| [F] | [G] | [E7] | [Am] |

{c: Chorus}
| [F] | [Am] | [F] | [C] |
| [G] | [C] | [C] | [C] |`,
  },
  {
    id: 'p-thinking',
    slug: 'thinking-out-loud',
    title: 'Thinking Out Loud',
    artist: 'Ed Sheeran',
    lang: 'en',
    key: 'D',
    capo: 0,
    tempo: 79,
    pattern: 'ballad-6-8',
    kind: 'chords',
    source: 'editorial',
    pop: 89,
    by: 'Thanuwa editors',
    body: `{c: Verse}
| [D] | [D] |
| [F#] | [G] | [A] |
| [D] | [D] |
| [F#] | [G] | [A] |

{c: Chorus}
| [D] | [D] |
| [F#] | [G] | [A] |
| [D] | [D] |
| [F#] | [G] | [A] |`,
  },
  {
    id: 'p-shape',
    slug: 'shape-of-you',
    title: 'Shape of You',
    artist: 'Ed Sheeran',
    lang: 'en',
    key: 'C#m',
    capo: 4,
    tempo: 96,
    pattern: 'reggae',
    kind: 'chords',
    source: 'editorial',
    pop: 92,
    by: 'Thanuwa editors',
    body: `{c: Whole song loop}
| [Am] | [Dm] | [F] | [G] |
| [Am] | [Dm] | [F] | [G] |`,
  },
  {
    id: 'p-hotel',
    slug: 'hotel-california',
    title: 'Hotel California',
    artist: 'Eagles',
    lang: 'en',
    key: 'Bm',
    capo: 7,
    tempo: 74,
    pattern: 'arpeggio',
    kind: 'chords',
    source: 'editorial',
    pop: 90,
    by: 'Thanuwa editors',
    body: `{c: Verse}
| [Am] | [E] | [G] | [D] |
| [F] | [C] | [Dm] | [E] |

{c: Chorus}
| [F] | [C] | [E] | [Am] |
| [F] | [C] | [Dm] | [E] |`,
  },
];

/** Trending songs that still need chords (becomes featured requests in Phase 2). */
export const WANTED: { title: string; artist: string; tag: string }[] = [
  { title: 'Adare Wediwela', artist: 'Piyath Rajapakse', tag: 'trending' },
  { title: 'Senehe Badi Eda', artist: 'Rookantha Gunathilaka', tag: 'classic' },
  { title: 'Pamawee Pipunu Mal', artist: 'Kasun Kalhara & Uresha Ravihari', tag: 'duet' },
  { title: 'Kiri Kodu', artist: 'Bathiya & Santhush', tag: 'bilingual' },
  { title: 'Unuhuma', artist: 'Tehan Perera', tag: 'pop' },
  { title: 'Me As Diha Balan', artist: 'Radeesh Vandebona', tag: 'ballad' },
  { title: 'Chanchala Hangumaka', artist: 'Sanka Dineth', tag: 'newWave' },
  { title: 'Salli', artist: 'Sarith & Surith', tag: 'party' },
];
