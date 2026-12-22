/**
 * Build step after `vite build` and the SSR build: writes one HTML file per page and per song, with
 * its own title, description, canonical link, share tags and structured data, plus share images,
 * sitemap.xml and robots.txt.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { ogImage } from './og';

const DIST = 'dist';
const ssr = (await import(new URL('../dist-ssr/ssr.js', import.meta.url).href)) as typeof import('../src/ssr');

const template = readFileSync(join(DIST, 'index.html'), 'utf8');

/** Approved community songs, when the build has a Supabase project. */
async function communitySongs() {
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) return [];
  try {
    const res = await fetch(
      `${url}/rest/v1/songs?select=id,slug,title,artist,lang,key,capo,tempo,strum_pattern,body,credit_name,like_count,created_at&source=eq.community&status=eq.approved&limit=2000`,
      { headers: { apikey: key, Authorization: `Bearer ${key}` } },
    );
    if (!res.ok) throw new Error(String(res.status));
    const rows = (await res.json()) as Record<string, string & number>[];
    return rows.map((r) => ({
      id: r.id,
      uuid: r.id,
      slug: r.slug,
      title: r.title,
      artist: r.artist,
      lang: r.lang,
      key: r.key ?? '',
      capo: r.capo,
      tempo: r.tempo ?? 0,
      pattern: r.strum_pattern ?? 'pop',
      kind: 'community' as const,
      source: 'community' as const,
      pop: r.like_count,
      by: r.credit_name ?? undefined,
      body: r.body,
      likes: r.like_count,
      remote: true,
      status: 'approved' as const,
      created: Date.parse(r.created_at),
    }));
  } catch (e) {
    console.warn(`prerender: could not load community songs (${String(e)}); continuing with curated songs`);
    return [];
  }
}

function write(path: string, html: string) {
  // /learn → dist/learn.html, which static hosts (and vite preview) serve at /learn
  const file = path === '/' ? join(DIST, 'index.html') : join(DIST, `${path.slice(1)}.html`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}

function page(appHtml: string, head: string) {
  return template
    .replace(/<title>[\s\S]*?<\/title>\s*<meta\s+name="description"[\s\S]*?\/>/, head)
    .replace('<div id="app"></div>', `<div id="app">${appHtml}</div>`);
}

const community = await communitySongs();
ssr.setCommunitySongs(community as Parameters<typeof ssr.setCommunitySongs>[0]);
const songs = [...community, ...ssr.curatedSongs()];

const urls: string[] = [];
for (const view of ssr.VIEWS) {
  const meta = ssr.pageMeta(view);
  write(meta.path, page(await ssr.renderPath(meta.path), ssr.headTags(meta)));
  urls.push(meta.path);
}
for (const p of ['about', 'faq', 'contact', 'privacy', 'terms', 'tuning'] as const) {
  const meta = ssr.pageMeta(p);
  write(meta.path, page(await ssr.renderPath(meta.path), ssr.headTags(meta)));
  urls.push(meta.path);
}
// A real "page not found" page. Hosts serve it for unknown addresses; the app then shows the right
// page if the address is a song shared after the last build.
{
  const html = await ssr.renderPath('/this-page-does-not-exist');
  const meta = { ...ssr.pageMeta('home'), title: 'Page not found · Thanuwa', noindex: true };
  writeFileSync(join(DIST, '404.html'), page(html, ssr.headTags(meta)));
}
for (const s of songs) {
  const meta = ssr.songMeta(s);
  write(meta.path, page(await ssr.renderPath(meta.path), ssr.headTags(meta)));
  urls.push(meta.path);
}
// Pages that only make sense in the browser still get their title and a noindex tag.
for (const p of ['me', 'admin'] as const) {
  const meta = ssr.pageMeta(p);
  write(
    meta.path,
    template.replace(/<title>[\s\S]*?<\/title>\s*<meta\s+name="description"[\s\S]*?\/>/, ssr.headTags(meta)),
  );
}

// Share images
mkdirSync(join(DIST, 'og'), { recursive: true });
writeFileSync(
  join(DIST, 'og', 'default.png'),
  await ogImage(
    {
      title: 'Thanuwa · තනුව',
      subtitle: 'Free guitar lessons, Sinhala and English songs with chords',
      footer: 'thanuwa.lk',
      bg: '#ffc93c',
      label: '#ff6b57',
    },
    template,
  ),
);
for (const s of songs) {
  const key = s.key || '';
  writeFileSync(
    join(DIST, 'og', `${s.slug}.png`),
    await ogImage(
      {
        title: s.title,
        subtitle: s.artist || 'Guitar chords',
        footer: `Chords${key ? ` · Key ${key}` : ''}${s.capo ? ` · Capo ${s.capo}` : ''} · thanuwa.lk`,
        bg: ssr.artColour(key),
        label: ssr.labelColour(key),
      },
      template,
    ),
  );
}

const today = new Date().toISOString().slice(0, 10);
writeFileSync(
  join(DIST, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${ssr.SITE_URL}${u}</loc><lastmod>${today}</lastmod></url>`).join('\n')}
</urlset>
`,
);
writeFileSync(
  join(DIST, 'robots.txt'),
  `User-agent: *
Allow: /
Disallow: /me
Disallow: /admin

Sitemap: ${ssr.SITE_URL}/sitemap.xml
`,
);
console.log(`prerender: ${urls.length} pages, ${songs.length + 1} share images, sitemap.xml, robots.txt`);
