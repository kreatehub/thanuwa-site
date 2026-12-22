import { expect, test } from '@playwright/test';
import { setup } from './helpers';

const PAGES = ['/', '/learn', '/songs', '/chords', '/practice', '/community'];

for (const [lang, songs] of [
  ['si', 'ගීත'],
  ['ta', 'பாடல்கள்'],
] as const) {
  test(`the interface switches to ${lang} and stays that way`, async ({ page }) => {
    await setup(page);
    await page.goto('/');
    await page.locator('#setBtn').click();
    await page.locator(`#setLang [data-lang="${lang}"]`).click();
    await expect(page.locator('#setLang [aria-checked="true"]')).toHaveAttribute('data-lang', lang);
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await page.keyboard.press('Escape');
    await expect(page.locator('#nav a[href="/songs"]')).toHaveText(songs);
    for (const path of PAGES) {
      await page.goto(path);
      await expect(page.locator('#nav a[href="/songs"]')).toHaveText(songs);
      // No sideways scrolling: longer words must still fit a 360 px phone.
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(overflow, `page ${path} overflows by ${overflow}px`).toBeLessThanOrEqual(0);
    }
  });
}

test('back to English', async ({ page }) => {
  await setup(page, { 'tz-lang': 'si' });
  await page.goto('/practice');
  await expect(page.locator('h1, h2').first()).toContainText('පුහුණු');
  await page.locator('#setBtn').click();
  await page.locator('#setLang [data-lang="en"]').click();
  await expect(page.locator('#nav a[href="/songs"]')).toHaveText('Songs');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});
