/**
 * Server-side entry used at build time by scripts/prerender.ts (never shipped to browsers).
 * It renders each page and song to HTML so search engines and link previews see real content.
 */
import prerender, { locationStub } from 'preact-iso/prerender';
import { POPULAR_SONGS, STARTER_SONGS } from './content/songs';
import { library } from './data/library';
import type { Song } from './data/types';
import { headTags, pageMeta, songMeta, SITE_URL } from './seo';
import { VIEWS, type Page } from './state/ui';
import { href } from './base';
import { artColour, labelColour } from './features/songs/colours';

export { headTags, pageMeta, songMeta, SITE_URL, VIEWS, href, artColour, labelColour };
export type { Page, Song };

/** Curated songs plus approved community songs fetched at build time. */
export function setCommunitySongs(songs: Song[]) {
  library.songs.value = songs;
}
export const curatedSongs = (): Song[] => [...POPULAR_SONGS, ...STARTER_SONGS];

/** Renders the app at a path (app path, without the base). */
export async function renderPath(path: string): Promise<string> {
  locationStub(href(path));
  const { App } = await import('./app');
  const { html } = await prerender(<App />);
  return html.replace(/<script type="isodata"><\/script>$/, '');
}
