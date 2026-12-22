import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { Resvg } from '@resvg/resvg-js';
import satori from 'satori';

const require = createRequire(import.meta.url);
const font = (pkg: string, file: string) => readFileSync(require.resolve(`@fontsource/${pkg}/files/${file}`));
const FONTS = [
  { name: 'Lilita One', data: font('lilita-one', 'lilita-one-latin-400-normal.woff'), weight: 400 as const },
  { name: 'Nunito', data: font('nunito', 'nunito-latin-800-normal.woff'), weight: 800 as const },
  {
    name: 'Noto Sans Sinhala',
    data: font('noto-sans-sinhala', 'noto-sans-sinhala-sinhala-700-normal.woff'),
    weight: 700 as const,
  },
];

/** The mascot from the page's sprite, as a standalone SVG image. */
function mascotDataUri(indexHtml: string): string {
  const m = /<symbol id="mascot" viewBox="([^"]+)">([\s\S]*?)<\/symbol>/.exec(indexHtml);
  if (!m) return '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${m[1]}">${m[2]}</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}

type Node = { type: string; props: Record<string, unknown> };
const h = (type: string, style: Record<string, unknown>, ...children: (Node | string)[]): Node => ({
  type,
  props: { style: { display: 'flex', ...style }, children },
});

export interface OgCard {
  title: string;
  subtitle: string;
  footer: string;
  bg: string;
  label: string;
}

/** A 1200×630 share image in the vinyl-card style of the song cards. */
export async function ogImage(card: OgCard, indexHtml: string): Promise<Buffer> {
  const mascot = mascotDataUri(indexHtml);
  const tree = h(
    'div',
    {
      width: 1200,
      height: 630,
      background: '#fff8ec',
      padding: 48,
      fontFamily: 'Nunito, Noto Sans Sinhala',
      color: '#1b1b1f',
    },
    h(
      'div',
      {
        flex: 1,
        background: card.bg,
        border: '6px solid #1b1b1f',
        borderRadius: 40,
        boxShadow: '12px 12px 0 #1b1b1f',
        padding: 56,
        position: 'relative',
        overflow: 'hidden',
      },
      h(
        'div',
        {
          position: 'absolute',
          right: -120,
          top: 40,
          width: 520,
          height: 520,
          borderRadius: 999,
          background: '#1b1b1f',
          alignItems: 'center',
          justifyContent: 'center',
        },
        h('div', { width: 180, height: 180, borderRadius: 999, background: card.label, border: '6px solid #fff8ec' }),
      ),
      h(
        'div',
        { flexDirection: 'column', justifyContent: 'space-between', width: 720 },
        h(
          'div',
          { flexDirection: 'column' },
          h('div', { fontFamily: 'Lilita One, Noto Sans Sinhala', fontSize: 84, lineHeight: 1.05 }, card.title),
          h('div', { fontSize: 40, marginTop: 16 }, card.subtitle),
        ),
        h(
          'div',
          { alignItems: 'center', gap: 20 },
          ...(mascot ? [{ type: 'img', props: { src: mascot, width: 96, height: 128 } } as Node] : []),
          h('div', { fontSize: 34, fontWeight: 800 }, card.footer),
        ),
      ),
    ),
  );
  const svg = await satori(tree as unknown as Parameters<typeof satori>[0], { width: 1200, height: 630, fonts: FONTS });
  return new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } }).render().asPng();
}
