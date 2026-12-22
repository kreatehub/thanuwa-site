import type { Page } from '@playwright/test';

/** A returning learner with tours off, optionally with extra stored values. */
export async function setup(page: Page, extra: Record<string, unknown> = {}, opts: { fresh?: boolean } = {}) {
  await page.addInitScript(
    ({ extra, fresh }) => {
      if (sessionStorage.getItem('e2e-init')) return;
      sessionStorage.setItem('e2e-init', '1');
      localStorage.clear();
      if (!fresh) {
        localStorage.setItem('tz-prof', JSON.stringify({ lvl: 0, goal: 'both', mins: 20 }));
        localStorage.setItem('tz-tours', 'false');
        localStorage.setItem('tz-v', '2');
      }
      for (const [k, v] of Object.entries(extra)) localStorage.setItem(k, JSON.stringify(v));
    },
    { extra, fresh: !!opts.fresh },
  );
}

export const stored = (page: Page, key: string) =>
  page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null'), key);
