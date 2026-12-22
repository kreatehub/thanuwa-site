import { expect, test } from '@playwright/test';
import { open, prepare, size, type PageName } from './helpers';

const PAGES: PageName[] = ['home', 'learn', 'songs', 'chords', 'practice', 'community'];

for (const name of PAGES) {
  test(`page ${name}`, async ({ page }, info) => {
    await prepare(page);
    await open(page, info, name);
    // Our own Sinhala song shows a Latin-letter title in English (no Sinhala in English mode).
    await expect(page).toHaveScreenshot(`${name}-${size(info)}.png`, {
      fullPage: true,
      mask: [page.locator('[data-open="b-muhudu"]')],
    });
  });
}

test('song player', async ({ page }, info) => {
  await prepare(page);
  await open(page, info, 'songs');
  await page.locator('[data-open="b-grace"]').first().click();
  await page.waitForTimeout(400);
  await expect(page).toHaveScreenshot(`player-${size(info)}.png`);
});

test('add song panel', async ({ page }, info) => {
  await prepare(page);
  await open(page, info, 'songs');
  await page.locator('#openAdd').click();
  await page.waitForTimeout(400);
  await expect(page).toHaveScreenshot(`add-${size(info)}.png`);
});

test('settings', async ({ page }, info) => {
  await prepare(page);
  await open(page, info, 'home');
  await page.locator('#setBtn').click();
  await expect(page).toHaveScreenshot(`settings-${size(info)}.png`);
});

test('welcome', async ({ page }, info) => {
  await prepare(page, { welcome: true });
  await open(page, info, 'home');
  await page.locator('#welcome.on').waitFor();
  // Overlays are laid out before the prototype's icons are hidden, so allow a little more drift.
  await expect(page).toHaveScreenshot(`welcome-${size(info)}.png`, { maxDiffPixelRatio: 0.03 });
});
