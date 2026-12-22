import { expect, test, type Browser } from '@playwright/test';
import { newEmail, setup, signInFromSettings, sql } from './helpers';

test.describe.configure({ mode: 'serial' });

async function signedIn(browser: Browser, tag: string, role?: 'moderator' | 'admin') {
  const email = newEmail(tag);
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await setup(page);
  await page.goto('/');
  await signInFromSettings(page, email);
  await page.keyboard.press('Escape');
  if (role) sql(`update profiles set role = '${role}' where id = (select id from auth.users where email = '${email}')`);
  return { ctx, page, email };
}

test('a moderator approves a shared song, then everyone sees it', async ({ browser }) => {
  const title = `Moderated ${Date.now().toString(36)}`;
  const author = await signedIn(browser, 'author');
  await author.page.goto('/songs');
  await author.page.locator('#openAdd').click();
  await author.page.locator('#fTitle').fill(title);
  await author.page.locator('#fBody').fill('{c: Verse}\n[G]Our own [C]words\n[D]Line two');
  await author.page.locator('#fRights').check();
  await author.page.locator('#fSave').click();
  await expect(author.page.locator('#toast')).toContainText('Sent for review');

  const mod = await signedIn(browser, 'mod', 'moderator');
  await mod.page.goto('/admin');
  const item = mod.page.locator('.adm-item', { hasText: title });
  await expect(item).toBeVisible();
  await expect(item).toContainText('2 lyric lines');
  await expect(item.locator('.sheet .c').first()).toHaveText('G');
  await item.locator('input').fill('Thanks, looks great');
  await item.locator('[data-act="approve"]').click();
  await expect(mod.page.locator('#toast')).toContainText('Approved');
  await expect(item).toBeHidden();

  const visitor = await browser.newContext();
  const vp = await visitor.newPage();
  await setup(vp);
  await vp.goto('/songs');
  await vp.locator('#sQ').fill(title);
  await expect(vp.locator('#sGrid .scard')).toHaveCount(1);

  await author.page.goto('/me');
  await expect(author.page.locator('#prSongs .chip.st-approved')).toBeVisible();
  for (const c of [author.ctx, mod.ctx, visitor]) await c.close();
});

test('people can report a song, and a moderator takes it down', async ({ browser }) => {
  const title = `Reported ${Date.now().toString(36)}`;
  sql(`insert into songs (slug, title, lang, body, rights_confirmed, status, source)
       values ('${title.toLowerCase().replace(/ /g, '-')}', '${title}', 'en', '[G]la [C]la', true, 'approved', 'community')`);

  const reporter = await signedIn(browser, 'reporter');
  await reporter.page.goto('/songs');
  await reporter.page.locator('#sQ').fill(title);
  await reporter.page.locator('#sGrid .scard').first().click();
  await reporter.page.locator('[data-report]').click();
  const dlg = reporter.page.getByRole('dialog', { name: 'Report a problem' });
  await dlg.getByLabel('It copies lyrics or music without permission').check();
  await dlg.locator('#repDetails').fill('This is from a commercial songbook');
  await dlg.locator('#repSend').click();
  await expect(reporter.page.locator('#toast')).toContainText('A moderator will look at it');

  const mod = await signedIn(browser, 'mod2', 'moderator');
  await mod.page.goto('/admin');
  await mod.page.locator('#admTab-reports').click();
  const item = mod.page.locator('.adm-item', { hasText: title });
  await expect(item).toContainText('This is from a commercial songbook');
  await item.locator('[data-act="take_down"]').click();
  await expect(mod.page.locator('#toast')).toContainText('Taken down');
  expect(sql(`select status from songs where title = '${title}'`)).toBe('taken_down');
  for (const c of [reporter.ctx, mod.ctx]) await c.close();
});

test('reporting asks visitors to sign in first', async ({ page }) => {
  const title = `Visitor ${Date.now().toString(36)}`;
  sql(`insert into songs (slug, title, lang, body, rights_confirmed, status, source)
       values ('${title.toLowerCase().replace(/ /g, '-')}', '${title}', 'en', '[G]la', true, 'approved', 'community')`);
  await setup(page);
  await page.goto('/songs');
  await page.locator('#sQ').fill(title);
  await page.locator('#sGrid .scard').first().click();
  await page.locator('[data-report]').click();
  await page.locator('#repSend').click();
  await expect(page.locator('#authPanel')).toContainText('Sign in to report a problem');
});

test('the moderation page is closed to ordinary users', async ({ browser }) => {
  const user = await signedIn(browser, 'plain');
  await user.page.goto('/admin');
  await expect(user.page.locator('#v-admin')).toContainText('Only moderators can open this page');
  await user.ctx.close();
});

test('admins can ban a user, who then cannot share', async ({ browser }) => {
  const victim = await signedIn(browser, 'spammer');
  const admin = await signedIn(browser, 'admin', 'admin');
  await admin.page.goto('/admin');
  await admin.page.locator('#admTab-users').click();
  await admin.page.getByLabel('Search by name or email').fill(victim.email.split('@')[0]!);
  const row = admin.page.locator('.adm-item', { hasText: victim.email });
  await row.getByRole('button', { name: 'Ban' }).click();
  await expect(row.locator('.chip.st-rejected')).toHaveText('Banned');

  await victim.page.goto('/community');
  await victim.page.locator('#reqT').fill('Banned request');
  await victim.page.getByRole('button', { name: 'Ask' }).click();
  await expect.poll(() => sql(`select count(*) from song_requests where title = 'Banned request'`)).toBe('0');
  for (const c of [victim.ctx, admin.ctx]) await c.close();
});
