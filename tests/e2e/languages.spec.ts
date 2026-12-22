import { expect, test } from '@playwright/test';
import { setup } from './helpers';

// Each language shows only its own words: English pages carry no Sinhala or Tamil letters, and
// Sinhala or Tamil pages carry no English words. Song titles and artists (marked translate="no"),
// chord names and email addresses are content, not interface text.
const PAGES = ['/', '/learn', '/songs', '/chords', '/practice', '/community', '/me', '/about', '/faq', '/contact'];
const PAGES_MORE = ['/privacy', '/terms', '/tuning', '/no-such-page', '/songs/amazing-grace'];
const CHORD = /^[A-G](#|b|♭)?(m|maj|min|dim|aug|sus|add)?\d*(sus\d|maj\d|add\d)?(\/[A-G])?$/;

async function visibleText(page: import('@playwright/test').Page): Promise<string[]> {
  return page.evaluate(() => {
    const out: string[] = [];
    const walk = (n: Node) => {
      if (n.nodeType === Node.TEXT_NODE) {
        const s = n.textContent?.trim();
        if (s) out.push(s);
        return;
      }
      if (!(n instanceof Element) || ['SCRIPT', 'STYLE', 'svg', 'NOSCRIPT'].includes(n.tagName)) return;
      if (n.closest('[translate="no"]')) return;
      for (const a of ['aria-label', 'placeholder', 'title', 'alt']) {
        const v = n.getAttribute(a);
        if (v) out.push(v);
      }
      n.childNodes.forEach(walk);
    };
    walk(document.body);
    out.push(document.title);
    return out;
  });
}

const latinWords = (s: string) =>
  (s.replace(/\S+@\S+/g, '').match(/[A-Za-z][A-Za-z#♭0-9/]*/g) ?? []).filter(
    (w) => !CHORD.test(w) && !['I', 'IV', 'V', 'vi', 'e'].includes(w),
  );

for (const lang of ['en', 'si', 'ta'] as const) {
  test(`${lang}: every page is in one language`, async ({ page }) => {
    test.setTimeout(90_000);
    await setup(page, { 'tz-lang': lang });
    const bad: string[] = [];
    for (const path of [...PAGES, ...PAGES_MORE]) {
      await page.goto(path);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await page.waitForTimeout(300);
      for (const s of await visibleText(page)) {
        if (path.startsWith('/songs/') && s === (await page.title())) continue;
        const wrong = lang === 'en' ? (/[\u0D80-\u0DFF\u0B80-\u0BFF]/.test(s) ? [s] : []) : latinWords(s);
        if (wrong.length) bad.push(`${path}: ${s.slice(0, 60)} → ${wrong.join(' ')}`);
      }
    }
    expect(bad).toEqual([]);
  });
}
