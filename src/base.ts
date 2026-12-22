/**
 * The site can live under a sub-path (GitHub Pages serves it at /thanuwa/). Everything inside
 * the app uses root paths such as /songs; these helpers add or remove the prefix at the edges.
 *
 * A build with a relative base (`--base ./`, used for private previews) works the prefix out
 * from the address it was loaded at.
 */
const ROUTE_TAIL = /\/(learn|songs(\/[^/]*)?|chords|practice|community)\/?$/;

function detectBase(): string {
  const configured = import.meta.env.BASE_URL;
  if (!configured.startsWith('.')) return configured.replace(/\/$/, '');
  if (typeof location === 'undefined') return '';
  return location.pathname
    .replace(/\/index\.html$/, '')
    .replace(ROUTE_TAIL, '')
    .replace(/\/$/, '');
}

export const BASE = detectBase();

/** App path → real URL path, e.g. /songs → /thanuwa/songs. */
export const href = (path: string) => (BASE && path === '/' ? `${BASE}/` : BASE + path);

/** Real URL path → app path, e.g. /thanuwa/songs → /songs. */
export function appPath(path: string = location.pathname): string {
  if (!BASE) return path;
  if (path === BASE || path.startsWith(`${BASE}/`)) return path.slice(BASE.length) || '/';
  if (path === `${BASE}/index.html`) return '/';
  return path;
}
