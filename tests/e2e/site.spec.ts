import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { setup } from './helpers';

test('demo accounts: sign up, edit the profile, log out and log back in', async ({ page }) => {
  await setup(page);
  await page.goto('/');
  await page.locator('#setBtn').click();
  await page.locator('#setSignIn').click();
  const sheet = page.locator('#authPanel');
  await expect(sheet.locator('#auDemo')).toBeVisible();
  await expect(sheet.locator('#auGoogle')).toHaveCount(0); // Google needs the real server
  await sheet.locator('#auTo').fill('nimali@example.com');
  await sheet.locator('#auSend').click();
  const code = ((await sheet.locator('#auDemoCode').textContent()) ?? '').match(/\d{6}/)![0];
  await sheet.locator('#auCode').fill('000000');
  await sheet.locator('#auVerify').click();
  await expect(sheet.locator('#auMsg')).toBeVisible(); // wrong code refused
  await sheet.locator('#auCode').fill(code);
  await sheet.locator('#auVerify').click();
  await expect(sheet).toBeHidden();
  await expect(page.locator('#acctBtn .ini')).toHaveText('N');

  await page.goto('/me');
  await page.locator('#prName').fill('Nimali Perera');
  await page.locator('#prCity').selectOption('galle');
  await page.locator('#prBio').fill('Learning Baila');
  await page.locator('#prSave').click();
  await expect(page.locator('#toast')).toContainText('Profile saved');
  await page.reload();
  await expect(page.locator('.band h2')).toHaveText('Nimali Perera');

  await page.locator('#prSignOut').click();
  await expect(page.locator('#prSignIn')).toBeVisible();
  await expect(page.locator('#acctBtn .ini')).toHaveCount(0);

  await page.locator('#prSignIn').click();
  await sheet.locator('#auTo').fill('nimali@example.com');
  await sheet.locator('#auSend').click();
  const code2 = ((await sheet.locator('#auDemoCode').textContent()) ?? '').match(/\d{6}/)![0];
  await sheet.locator('#auCode').fill(code2);
  await sheet.locator('#auVerify').click();
  await expect(page.locator('.band h2')).toHaveText('Nimali Perera');
  await expect(page.locator('#prCity')).toHaveValue('galle');
});

for (const [path, heading] of [
  ['/about', 'About Thanuwa'],
  ['/faq', 'Questions and answers'],
  ['/contact', 'Contact us'],
  ['/privacy', 'Privacy'],
  ['/terms', 'Terms of use'],
]) {
  test(`${path} is linked from the footer and has its own title`, async ({ page }) => {
    await setup(page);
    await page.goto('/');
    await page.locator(`#footLinks a[href="${path}"]`).click();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(page.locator('.band h2')).toHaveText(heading);
    await expect(page).toHaveTitle(new RegExp(heading.split(' ')[0]!));
  });
}

test('the FAQ opens and closes answers', async ({ page }) => {
  await setup(page);
  await page.goto('/faq');
  const q = page.locator('#faq-2');
  await q.locator('summary').click();
  await expect(q.locator('p')).toContainText('6-digit code');
});

test('the contact form checks its fields, then hands the message to the email app', async ({ page }) => {
  await setup(page);
  await page.goto('/contact');
  await page.locator('#ctSend').click();
  await expect(page.locator('#ctResult')).toContainText('valid email');
  await page.locator('#ctName').fill('Kasun');
  await page.locator('#ctEmail').fill('kasun@example.com');
  await page.locator('#ctTopic').selectOption('song');
  await page.locator('#ctBody').fill('Please add chords for Mal Pipila.');
  const mailto = page.waitForEvent('request', (r) => r.url().startsWith('mailto:')).catch(() => null);
  await page.locator('#ctSend').click();
  await expect(page.locator('#ctResult')).toContainText('email app has opened');
  const req = await Promise.race([mailto, page.waitForTimeout(1000).then(() => null)]);
  if (req) expect(decodeURIComponent(req.url())).toContain('Mal Pipila');
});

test('an unknown address shows a friendly 404 page', async ({ page }) => {
  // Static hosts serve dist/404.html (with a 404 status) for unknown addresses.
  expect(readFileSync('dist/404.html', 'utf8')).toContain('id="v-notfound"');
  await setup(page);
  await page.goto('/no-such-page');
  await expect(page.locator('#v-notfound')).toBeVisible();
  await page.locator('#v-notfound a[href="/songs"]').click();
  await expect(page).toHaveURL(/\/songs$/);
});

test('sign in, profile and sign out from the top-right corner of any page', async ({ page }) => {
  await setup(page);
  await page.goto('/chords');
  await page.locator('#acctBtn').click();
  const sheet = page.locator('#authPanel');
  await sheet.locator('#auTo').fill('ruwan@example.com');
  await sheet.locator('#auSend').click();
  const code = ((await sheet.locator('#auDemoCode').textContent()) ?? '').match(/\d{6}/)![0];
  await sheet.locator('#auCode').fill(code);
  await sheet.locator('#auVerify').click();
  await expect(page.locator('#acctBtn .ini')).toHaveText('R');
  await page.goto('/practice');
  await page.locator('#acctBtn').click();
  await expect(page.locator('#acctMenu')).toContainText('ruwan@example.com');
  await page.locator('#acctProfile').click();
  await expect(page).toHaveURL(/\/me$/);
  await page.locator('#acctBtn').click();
  await page.locator('#acctOut').click();
  await expect(page.locator('#toast')).toContainText('signed out');
  await expect(page.locator('#acctBtn .ini')).toHaveCount(0);
  await expect(page.locator('#acctBtn')).toHaveAccessibleName('Sign in');
});

test('the tuner links to a step-by-step tuning guide with a narrated video', async ({ page, request }) => {
  await setup(page);
  await page.goto('/practice');
  await page.locator('#tunGuide').click();
  await expect(page).toHaveURL(/\/tuning$/);
  await expect(page.locator('#v-tuning h2')).toHaveText('How to tune your guitar');
  await expect(page.locator('.tg-steps > li')).toHaveCount(8);
  const video = page.locator('#tgVideo');
  await expect(video.locator('source')).toHaveAttribute('src', /tuning-guide\.mp4$/);
  for (const src of [
    await video.locator('source').getAttribute('src'),
    await video.getAttribute('poster'),
    ...(await video.locator('track').evaluateAll((ts) => ts.map((t) => t.getAttribute('src')))),
  ])
    expect((await request.get(src!)).status(), src!).toBe(200);
  await expect(video.locator('track[default]')).toHaveAttribute('srclang', 'en');
  // the video can play: its length is known once the metadata loads
  expect(
    await video.evaluate(
      (v: HTMLVideoElement) =>
        new Promise((r) => (v.readyState ? r(v.duration) : v.addEventListener('loadedmetadata', () => r(v.duration)))),
    ),
  ).toBeGreaterThan(60);
  await page.locator('#tgOpenTuner').click();
  await expect(page).toHaveURL(/\/practice#tTuner$/);
  await expect(page.locator('#tTuner')).toBeInViewport();
});

test('the tuning guide shows subtitles in the chosen language', async ({ page }) => {
  await setup(page, { 'tz-lang': 'si' });
  await page.goto('/tuning');
  await expect(page.locator('#tgVideo track[default]')).toHaveAttribute('srclang', 'si');
  await expect(page.locator('#v-tuning h2')).toHaveText('ගිටාරය සුසර කරන්නේ කෙසේද');
});

test('beginner path: start-here steps, short menu, word list and more tools', async ({ page }) => {
  await setup(page);
  await page.goto('/');
  await expect(page.locator('#startHere li')).toHaveCount(3);
  await expect(page.locator('#nav a')).toHaveText(['Home', 'Learn', 'Songs', 'Practice']);
  await expect(page.locator('#footLinks a', { hasText: 'Community' })).toBeVisible();
  await page.locator('#hsTune').click();
  await expect(page).toHaveURL(/\/tuning$/);
  await page.goBack();
  await page.locator('#hsSong').click();
  await expect(page.locator('#pTitle')).toHaveText('Four Little Chords');

  await page.goto('/learn');
  await page.locator('#glossary summary').click();
  await expect(page.locator('#glossary dt')).toHaveCount(8);
  await page.locator('#learnChords').click();
  await expect(page).toHaveURL(/\/chords$/);
  await expect(page.locator('#nav a.on')).toHaveText('Learn');

  await page.goto('/practice');
  await expect(page.locator('#tEar')).toBeHidden();
  await page.locator('#moreTools summary').click();
  await expect(page.locator('#tEar')).toBeVisible();
});

test('the home hero shows the realistic 3D guitar where WebGL is available', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  // Test machines have no graphics chip, so the 3D is forced on here.
  await page.addInitScript(() => localStorage.setItem('tz-3d', 'force'));
  await page.goto('/');
  const webgl = await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'));
  if (webgl) {
    await expect(page.locator('.scene.is3d canvas')).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('.scene > svg.m')).toHaveCSS('visibility', 'hidden');
  } else {
    await expect(page.locator('.scene > svg.m')).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test('every page header shows its realistic 3D scene where WebGL is available', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await setup(page);
  await page.addInitScript(() => localStorage.setItem('tz-3d', 'force'));
  const scenes = { learn: 'fretboard', songs: 'strum', practice: 'metronome', tuning: 'headstock', about: 'guitar' };
  for (const [path, kind] of Object.entries(scenes)) {
    await page.goto(`/${path}`);
    const host = page.locator(`.band3d .scene3d-host[data-scene="${kind}"]`);
    await expect(host).toBeAttached();
    const webgl = await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'));
    if (webgl) await expect(host.locator('canvas')).toBeVisible({ timeout: 15_000 });
  }
  // Leaving a page frees its 3D scene: only one canvas is ever alive in a header.
  expect(await page.locator('.band3d canvas').count()).toBeLessThanOrEqual(1);
  expect(errors).toEqual([]);
});
