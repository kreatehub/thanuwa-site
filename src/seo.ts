import { songChords } from './chordpro/parse';
import { LEVELS } from './content/levels';
import type { Song } from './data/types';
import { t, tx } from './i18n';
import type { Page } from './state/ui';
import { songTitle } from './features/songs/title';

/** Public address of the site, used for canonical links, sitemaps and share previews. */
export const SITE_URL = (import.meta.env.VITE_SITE_URL || 'https://thanuwa.lk').replace(/\/$/, '');

export interface PageMeta {
  title: string;
  description: string;
  path: string;
  image: string;
  type: 'website' | 'music.song';
  jsonLd: Record<string, unknown>[];
  noindex?: boolean;
}

const abs = (path: string) => SITE_URL + path;

const website = () => ({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'Thanuwa',
  alternateName: 'තනුව',
  url: abs('/'),
  inLanguage: ['en', 'si'],
  potentialAction: {
    '@type': 'SearchAction',
    target: `${abs('/songs')}?q={search_term_string}`,
    'query-input': 'required name=search_term_string',
  },
});

const course = () => ({
  '@context': 'https://schema.org',
  '@type': 'Course',
  name: 'Learn guitar with Thanuwa',
  description: tx('meta.pages.learn.description'),
  provider: { '@type': 'Organization', name: 'Thanuwa', url: abs('/') },
  isAccessibleForFree: true,
  inLanguage: 'en',
  hasCourseInstance: { '@type': 'CourseInstance', courseMode: 'online', courseWorkload: 'PT20M' },
  syllabusSections: LEVELS.map((lv) => ({ '@type': 'Syllabus', name: tx(`levels.${lv.n}.title`) })),
});

export function pageMeta(page: Page): PageMeta {
  const path = page === 'home' ? '/' : `/${page}`;
  return {
    title: tx(`meta.pages.${page}.title`),
    description: tx(`meta.pages.${page}.description`),
    path,
    image: abs('/og/default.png'),
    type: 'website',
    jsonLd: page === 'home' ? [website()] : page === 'learn' ? [course()] : [],
    noindex: page === 'me' || page === 'admin',
  };
}

export function songMeta(s: Song): PageMeta {
  const key = s.key || songChords(s.body)[0] || '';
  const title = s.artist
    ? t('meta.song.title', { title: songTitle(s), artist: s.artist })
    : t('meta.song.titleNoArtist', { title: songTitle(s) });
  const description = t('meta.song.description', {
    title: s.title,
    by: s.artist ? t('meta.song.by', { artist: s.artist }) : '',
    key,
    capo: s.capo ? t('meta.song.capo', { n: s.capo }) : '',
  });
  const path = `/songs/${s.slug}`;
  return {
    title,
    description,
    path,
    image: abs(`/og/${s.slug}.png`),
    type: 'music.song',
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'MusicComposition',
        name: s.title,
        url: abs(path),
        ...(s.artist ? { composer: { '@type': 'Person', name: s.artist } } : {}),
        ...(key ? { musicalKey: key } : {}),
        inLanguage: s.lang === 'instrumental' ? undefined : s.lang,
        isAccessibleForFree: true,
      },
    ],
  };
}

const esc = (v: string) => v.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** The <head> tags for a page (used by the pre-renderer). */
export function headTags(m: PageMeta): string {
  const url = abs(m.path);
  const tags = [
    `<title>${esc(m.title)}</title>`,
    `<meta name="description" content="${esc(m.description)}" />`,
    `<link rel="canonical" href="${esc(url)}" />`,
    m.noindex ? `<meta name="robots" content="noindex" />` : '',
    `<meta property="og:site_name" content="Thanuwa" />`,
    `<meta property="og:type" content="${m.type}" />`,
    `<meta property="og:title" content="${esc(m.title)}" />`,
    `<meta property="og:description" content="${esc(m.description)}" />`,
    `<meta property="og:url" content="${esc(url)}" />`,
    `<meta property="og:image" content="${esc(m.image)}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:locale" content="en_LK" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    ...m.jsonLd.map((j) => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, '\\u003c')}</script>`),
  ];
  return tags.filter(Boolean).join('\n    ');
}
