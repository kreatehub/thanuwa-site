import { defineConfig } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

/**
 * Two kinds of projects:
 *  - `prototype-*` load the original single-file prototype and record the reference screenshots
 *    (run with `npm run visual:baseline`).
 *  - `app-*` run against the production build and must match those references.
 *  - `backend-*` (only with E2E_BACKEND=1, see `npm run e2e:backend`) run the accounts, sync and
 *    moderation flows against a local Supabase stack (`npm run db:start`).
 */
const PROTO = pathToFileURL(resolve('prototype/thanuwa_index.html')).href;
const PORT = 4173;
const BACKEND_PORT = 4174;
const BACKEND = !!process.env.E2E_BACKEND;

const sizes = [
  { name: '360', viewport: { width: 360, height: 780 } },
  { name: '1280', viewport: { width: 1280, height: 860 } },
];

export default defineConfig({
  testDir: 'tests',
  testMatch: ['e2e/**/*.spec.ts', 'visual/**/*.spec.ts'],
  testIgnore: BACKEND ? [] : ['e2e-backend/**'],
  snapshotPathTemplate: '{testDir}/visual/__screenshots__/{arg}{ext}',
  fullyParallel: true,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  expect: { timeout: 15_000, toHaveScreenshot: { maxDiffPixelRatio: 0.01, animations: 'disabled', caret: 'hide' } },
  use: { reducedMotion: 'reduce', deviceScaleFactor: 1, locale: 'en-GB', timezoneId: 'Asia/Colombo' },
  webServer: [
    {
      command: `npx vite preview --port ${PORT} --strictPort`,
      port: PORT,
      reuseExistingServer: !process.env.CI,
    },
    ...(BACKEND
      ? [
          {
            command: `npx vite preview --outDir dist-backend --port ${BACKEND_PORT} --strictPort --bypass-lock`,
            port: BACKEND_PORT,
            reuseExistingServer: !process.env.CI,
          },
        ]
      : []),
  ],
  projects: [
    ...sizes.map((s) => ({
      name: `prototype-${s.name}`,
      testMatch: 'visual/**/*.spec.ts',
      use: { viewport: s.viewport, baseURL: PROTO },
      metadata: { target: 'prototype' },
    })),
    ...sizes.map((s) => ({
      name: `app-${s.name}`,
      use: { viewport: s.viewport, baseURL: `http://localhost:${PORT}` },
      metadata: { target: 'app' },
    })),
    ...(BACKEND
      ? sizes.map((s) => ({
          name: `backend-${s.name}`,
          testMatch: 'e2e-backend/**/*.spec.ts',
          use: { viewport: s.viewport, baseURL: `http://localhost:${BACKEND_PORT}` },
          // Accounts are shared through one database, so these run one at a time.
          fullyParallel: false,
        }))
      : []),
  ],
});
