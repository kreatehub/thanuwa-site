import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { setup } from './helpers';

const PAGES = [
  '/',
  '/learn',
  '/songs',
  '/songs/kawada-ho',
  '/chords',
  '/practice',
  '/community',
  '/privacy',
  '/about',
  '/faq',
  '/contact',
  '/terms',
  '/tuning',
  '/me',
];

for (const path of PAGES) {
  test(`no accessibility violations on ${path}`, async ({ page }) => {
    await setup(page);
    await page.goto(path);
    await page.waitForTimeout(700); // reveal-on-scroll and fonts
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    const summary = violations.map(
      (v) =>
        `${v.id}: ${v.nodes
          .map((n) => n.target.join(' '))
          .slice(0, 4)
          .join(' | ')}`,
    );
    expect(summary).toEqual([]);
  });
}

for (const [name, open] of [
  ['settings', (p) => p.locator('#setBtn').click()],
  ['add song', (p) => p.goto('/songs').then(() => p.locator('#openAdd').click())],
  ['welcome', (p) => p.evaluate(() => localStorage.removeItem('tz-prof')).then(() => p.reload())],
] as const satisfies readonly [string, (p: import('@playwright/test').Page) => Promise<unknown>][]) {
  test(`no accessibility violations in the ${name} dialog`, async ({ page }) => {
    await setup(page);
    await page.goto('/');
    await open(page);
    await page.waitForTimeout(600);
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(
      violations.map(
        (v) =>
          `${v.id}: ${v.nodes
            .map((n) => n.target.join(' '))
            .slice(0, 4)
            .join(' | ')}`,
      ),
    ).toEqual([]);
  });
}
