import { expect, test } from '@playwright/test';

test('pages arrive pre-rendered with their own title, description and share tags', async ({ request }) => {
  const html = await (await request.get('/songs/kawada-ho')).text();
  expect(html).toContain('<title>Kawada Ho chords');
  expect(html).toContain('property="og:image"');
  expect(html).toContain('"@type":"MusicComposition"');
  expect(html).toMatch(/<div id="app"><header>/);
  const learn = await (await request.get('/learn')).text();
  expect(learn).toContain('rel="canonical" href="https://thanuwa.lk/learn"');
  expect(await (await request.get('/me')).text()).toContain('noindex');
});

test('sitemap, robots, share images and the web app manifest exist', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(sitemap).toContain('<loc>https://thanuwa.lk/songs/hallelujah</loc>');
  expect(await (await request.get('/robots.txt')).text()).toContain('Disallow: /admin');
  const og = await request.get('/og/kawada-ho.png');
  expect(og.headers()['content-type']).toBe('image/png');
  const manifest = await (await request.get('/manifest.webmanifest')).json();
  expect(manifest.short_name).toBe('Thanuwa');
});

test('the tab title follows the page', async ({ page }) => {
  await page.goto('/songs');
  await expect(page).toHaveTitle(/songs/i);
  await page.goto('/learn');
  await expect(page).toHaveTitle(/Learn guitar/);
});

test('the privacy page explains what is kept on the device', async ({ page }) => {
  await page.goto('/privacy');
  await expect(page.locator('#pv-device')).toBeVisible();
  await expect(page.locator('#pv-mic')).toBeVisible();
  // Services that are switched off in this build are not described.
  await expect(page.locator('#pv-analytics')).toHaveCount(0);
});
