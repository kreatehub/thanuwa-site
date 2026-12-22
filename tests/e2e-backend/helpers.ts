import { execFileSync } from 'node:child_process';
import { expect, type Page } from '@playwright/test';

const MAILPIT = 'http://127.0.0.1:54324';

/** A fresh address per test, so accounts don't clash between runs. */
export const newEmail = (tag: string) =>
  `${tag}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}@example.lk`;

/** Reads the 6-digit sign-in code from the local test mailbox (Mailpit). */
export async function emailCode(to: string): Promise<string> {
  for (let i = 0; i < 40; i++) {
    const res = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${to}"`)}`);
    const list = (await res.json()) as { messages: { ID: string }[] };
    if (list.messages.length) {
      const msg = (await (await fetch(`${MAILPIT}/api/v1/message/${list.messages[0]!.ID}`)).json()) as {
        Text: string;
        HTML: string;
      };
      const code = /\b(\d{6})\b/.exec(msg.Text || msg.HTML)?.[1];
      if (code) return code;
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`no sign-in email for ${to}`);
}

/** Runs SQL on the local database as the owner (to make a moderator, for example). */
export function sql(query: string): string {
  return execFileSync('psql', ['-h', '127.0.0.1', '-p', '54322', '-U', 'postgres', '-Atc', query], {
    env: { ...process.env, PGPASSWORD: 'postgres' },
  })
    .toString()
    .trim();
}

/** A returning learner with tours off (same as the offline e2e set-up). */
export async function setup(page: Page, extra: Record<string, unknown> = {}) {
  await page.addInitScript((extra) => {
    if (sessionStorage.getItem('e2e-init')) return;
    sessionStorage.setItem('e2e-init', '1');
    localStorage.clear();
    localStorage.setItem('tz-prof', JSON.stringify({ lvl: 0, goal: 'both', mins: 20 }));
    localStorage.setItem('tz-tours', 'false');
    localStorage.setItem('tz-v', '2');
    for (const [k, v] of Object.entries(extra)) localStorage.setItem(k, JSON.stringify(v));
  }, extra);
}

/** Signs in through the sign-in sheet with an email code. The sheet must be open. */
export async function signInWithEmail(page: Page, email: string) {
  const sheet = page.locator('#authPanel');
  await expect(sheet).toBeVisible();
  await sheet.locator('#auTo').fill(email);
  await sheet.locator('#auSend').click();
  await expect(sheet.locator('[role=status]')).toContainText(email);
  await sheet.locator('#auCode').fill(await emailCode(email));
  await sheet.locator('#auVerify').click();
  await expect(sheet).toBeHidden();
}

/** Opens the sign-in sheet from Settings and signs in. */
export async function signInFromSettings(page: Page, email: string) {
  await page.locator('#setBtn').click();
  await page.locator('#setSignIn').click();
  await signInWithEmail(page, email);
  await expect(page.locator('#acctBtn .ini')).toBeVisible();
}

export const stored = (page: Page, key: string) =>
  page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null'), key);
