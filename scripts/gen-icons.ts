/** Draws the app icons from the mascot in index.html. Run with `npm run icons`; the output is committed. */
import { readFileSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';

const html = readFileSync('index.html', 'utf8');
const m = /<symbol id="mascot" viewBox="([^"]+)">([\s\S]*?)<\/symbol>/.exec(html);
if (!m) throw new Error('mascot symbol not found in index.html');
const body = m[2]!;

/** The mascot on a mango tile; `pad` is the share of the tile kept clear (maskable icons need 20%). */
function svg(pad: number, round: boolean): string {
  const s = 512;
  const h = s * (1 - pad * 2);
  const w = (h * 210) / 280;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s} ${s}">
<rect width="${s}" height="${s}" rx="${round ? 112 : 0}" fill="#ffc93c"/>
<svg x="${(s - w) / 2}" y="${(s - h) / 2}" width="${w}" height="${h}" viewBox="${m![1]}">${body}</svg></svg>`;
}
const png = (src: string, size: number) => new Resvg(src, { fitTo: { mode: 'width', value: size } }).render().asPng();

writeFileSync('public/favicon.svg', svg(0.08, true));
writeFileSync('public/icons/icon-192.png', png(svg(0.1, true), 192));
writeFileSync('public/icons/icon-512.png', png(svg(0.1, true), 512));
writeFileSync('public/icons/maskable-512.png', png(svg(0.2, false), 512));
writeFileSync('public/icons/apple-touch-icon.png', png(svg(0.14, false), 180));
console.log('icons written to public/');
