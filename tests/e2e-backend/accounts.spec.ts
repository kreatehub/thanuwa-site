import { expect, test } from '@playwright/test';
import { emailCode, newEmail, setup, signInFromSettings, signInWithEmail, sql, stored } from './helpers';

test.describe.configure({ mode: 'serial' });

test('the shared library loads from the database', async ({ page }) => {
  await setup(page);
  await page.goto('/songs');
  await expect(page.locator('#dbState')).toContainText('20');
  await page.goto('/songs/kawada-ho');
  await expect(page.locator('#pLike')).toBeVisible();
});

test('sign in with an email code, then edit the profile', async ({ page }) => {
  const email = newEmail('profile');
  await setup(page);
  await page.goto('/');
  await signInFromSettings(page, email);
  await page.locator('#setBtn').click();
  await expect(page.locator('#setAccount')).toContainText('Signed in as profile');
  await page.locator('#setProfile').click();
  await expect(page).toHaveURL(/\/me$/);
  await page.locator('#prName').fill('Nimali Perera');
  await page.locator('#prCity').selectOption('galle');
  await page.locator('#prBio').fill('Learning Baila on weekends');
  await page.locator('#prSave').click();
  await expect(page.locator('#toast')).toContainText('Profile saved');
  await expect(page.locator('#acctBtn .ini')).toHaveText('N');
  await page.reload();
  await expect(page.locator('.band h2')).toHaveText('Nimali Perera');
  await expect(page.locator('#prCity')).toHaveValue('galle');
  expect(
    sql(
      `select display_name || '|' || city from profiles p join auth.users u on u.id = p.id where u.email = '${email}'`,
    ),
  ).toBe('Nimali Perera|galle');
});

test('a wrong code is refused with a clear message', async ({ page }) => {
  const email = newEmail('wrong');
  await setup(page);
  await page.goto('/me');
  await page.locator('#prSignIn').click();
  await page.locator('#auTo').fill(email);
  await page.locator('#auSend').click();
  await emailCode(email);
  await page.locator('#auCode').fill('000000');
  await page.locator('#auVerify').click();
  await expect(page.locator('#auMsg')).toContainText('That code didn’t work');
});

test('sign in with a mobile number (local test number)', async ({ page }) => {
  await setup(page);
  await page.goto('/me');
  await page.locator('#prSignIn').click();
  await page.locator('#auSwitch').click();
  await page.locator('#auTo').fill('077 000 0000');
  await page.locator('#auSend').click();
  await expect(page.locator('#authPanel [role=status]')).toContainText('+94770000000');
  await page.locator('#auCode').fill('123456');
  await page.locator('#auVerify').click();
  await expect(page.locator('#prAccount')).toContainText('+94770000000');
});

test('sharing a song asks to sign in, then sends it for review', async ({ page }) => {
  const email = newEmail('share');
  await setup(page);
  await page.goto('/songs');
  await page.locator('#openAdd').click();
  await page.locator('#fTitle').fill('Review Me');
  await page.locator('#fBody').fill('[G]Hello [C]world');
  await page.locator('#fRights').check();
  await page.locator('#fSave').click();
  await expect(page.locator('#auTitle')).toBeVisible();
  await expect(page.locator('#authPanel')).toContainText('Sign in to share your song');
  await signInWithEmail(page, email);
  await expect(page.locator('#toast')).toContainText('Sent for review');
  await expect(page.locator('#pTitle')).toHaveText('Review Me');
  await expect(page.locator('#player .chip.st-pending')).toHaveText('Pending review');
  await expect(page.locator('#xpN')).toHaveText('30');
  expect(
    sql(
      `select status from songs where title = 'Review Me' and owner_id = (select id from auth.users where email = '${email}')`,
    ),
  ).toBe('pending');

  // Pending songs are hidden from everyone else.
  const other = await page.context().browser()!.newContext();
  const p2 = await other.newPage();
  await setup(p2);
  await p2.goto('/songs');
  await p2.locator('#sQ').fill('Review Me');
  await expect(p2.locator('#sGrid .scard')).toHaveCount(0);
  await other.close();

  await page.goto('/me');
  await expect(page.locator('#prSongs')).toContainText('Review Me');
  await expect(page.locator('#prSongs .chip.st-pending')).toBeVisible();
});

test('"Save on this device only" still works without an account', async ({ page }) => {
  await setup(page);
  await page.goto('/songs');
  await page.locator('#openAdd').click();
  await page.locator('#fTitle').fill('Just For Me');
  await page.locator('#fBody').fill('[G]Mine');
  await page.locator('#fRights').check();
  await page.locator('#fSave').click();
  await page.locator('#auSkip').click();
  await expect(page.locator('#toast')).toContainText('Saved on this device');
  await expect(page.locator('#pTitle')).toHaveText('Just For Me');
});

test('progress follows you to another device, and sign-out clears this one', async ({ browser }) => {
  const email = newEmail('sync');
  const a = await browser.newContext();
  const pa = await a.newPage();
  await setup(pa);
  await pa.goto('/learn');
  await pa.getByRole('button', { name: 'Mark “Choose or fix your guitar” as done' }).click();
  await expect(pa.locator('#xpN')).toHaveText('20');
  await signInFromSettings(pa, email);
  await pa.keyboard.press('Escape');
  await expect
    .poll(() => sql(`select xp from user_progress p join auth.users u on u.id = p.user_id where u.email = '${email}'`))
    .toBe('20');

  // A second device with its own progress: both are combined on sign-in.
  const b = await browser.newContext();
  const pb = await b.newPage();
  await setup(pb, { 'tz-done': ['0b'], 'tz-xp': 5 });
  await pb.goto('/learn');
  await pb.waitForTimeout(1200); // one code per address per second
  await signInFromSettings(pb, email);
  await expect(pb.locator('#xpN')).toHaveText('20');
  await expect(pb.getByRole('button', { name: 'Mark “Choose or fix your guitar” as done' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect.poll(async () => (await stored(pb, 'tz-done')).sort()).toEqual(['0a', '0b']);

  // A change on the second device reaches the first after a reload.
  await pb.keyboard.press('Escape');
  await pb.getByRole('button', { name: 'Mark “Tune up every time” as done' }).click();
  await expect(pb.locator('#xpN')).toHaveText('40');
  await expect
    .poll(() => sql(`select xp from user_progress p join auth.users u on u.id = p.user_id where u.email = '${email}'`))
    .toBe('40');
  await pa.reload();
  await expect(pa.locator('#xpN')).toHaveText('40');

  // Signing out keeps the progress in the account and clears it from this device.
  await pa.goto('/me');
  await pa.locator('#prSignOut').click();
  await expect(pa.locator('#toast')).toContainText('Signed out');
  await expect(pa.locator('#xpN')).toHaveText('0');
  await a.close();
  await b.close();
});

test('likes and votes need an account and count once', async ({ page }) => {
  const email = newEmail('like');
  await setup(page);
  await page.goto('/songs/kawada-ho');
  const before = Number(sql(`select like_count from songs where legacy_id = 'p-kawada'`));
  await page.locator('#pLike').click();
  await expect(page.locator('#authPanel')).toContainText('Sign in to like songs');
  await signInWithEmail(page, email);
  await expect(page.locator('#pLike')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#pLike')).toContainText(String(before + 1));
  await page.locator('#pLike').click();
  await expect.poll(() => Number(sql(`select like_count from songs where legacy_id = 'p-kawada'`))).toBe(before + 1);

  await page.goto('/community');
  const title = `Backend Request ${Date.now().toString(36)} – Tester`;
  await page.locator('#reqT').fill(title);
  await page.getByRole('button', { name: 'Ask' }).click();
  await expect(page.locator('#reqList')).toContainText(title);
  expect(sql(`select vote_count from song_requests where title = '${title}'`)).toBe('1');
});

test('deleting the account removes it', async ({ page }) => {
  const email = newEmail('delete');
  await setup(page);
  await page.goto('/');
  await signInFromSettings(page, email);
  await page.keyboard.press('Escape');
  await page.goto('/me');
  await page.locator('#prDelete').click();
  await page.locator('#prDeleteTxt').fill('DELETE');
  await page.locator('#prDeleteGo').click();
  await expect(page.locator('#toast')).toContainText('Your account was deleted');
  expect(sql(`select count(*) from auth.users where email = '${email}'`)).toBe('0');
});
