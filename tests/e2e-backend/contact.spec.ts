import { expect, test } from '@playwright/test';
import { newEmail, setup, signInFromSettings, sql } from './helpers';

test('a visitor sends a contact message and a moderator reads and closes it', async ({ browser }) => {
  const words = `Please add Mal Pipila ${Date.now().toString(36)}`;
  const visitor = await browser.newPage();
  await setup(visitor);
  await visitor.goto('/contact');
  await visitor.locator('#ctName').fill('Kasun');
  await visitor.locator('#ctEmail').fill('kasun@example.com');
  await visitor.locator('#ctTopic').selectOption('song');
  await visitor.locator('#ctBody').fill(words);
  await visitor.locator('#ctSend').click();
  await expect(visitor.locator('#ctResult')).toContainText('Thank you');
  expect(sql(`select topic from contact_messages where body = '${words}'`)).toBe('song');

  const ctx = await browser.newContext();
  const mod = await ctx.newPage();
  const email = newEmail('msgmod');
  await setup(mod);
  await mod.goto('/');
  await signInFromSettings(mod, email);
  await mod.keyboard.press('Escape');
  sql(`update profiles set role = 'moderator' where id = (select id from auth.users where email = '${email}')`);
  await mod.goto('/admin');
  await mod.locator('#admTab-messages').click();
  const item = mod.locator('.adm-item', { hasText: words });
  await expect(item).toContainText('kasun@example.com');
  await item.locator('[data-act="handled"]').click();
  await expect(item).toHaveCount(0);
  expect(sql(`select handled from contact_messages where body = '${words}'`)).toBe('t');
});
