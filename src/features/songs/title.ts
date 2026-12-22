import { locale } from '../../i18n';
import type { Song } from '../../data/types';

/** A song's title for the current interface language: English mode uses the Latin-letter title when there is one. */
export const songTitle = (s: Pick<Song, 'title' | 'titleEn'>): string =>
  locale.value === 'en' && s.titleEn ? s.titleEn : s.title;
