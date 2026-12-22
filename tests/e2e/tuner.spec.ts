import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { setup } from './helpers';

/** A 16-bit mono WAV of a slightly flat A string (110 Hz − 20 cents) with harmonics. */
function wav(path: string) {
  const sr = 48000;
  const n = sr * 4;
  const f = 110 * 2 ** (-20 / 1200);
  const data = Buffer.alloc(n * 2);
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const v =
      0.5 * Math.sin(2 * Math.PI * f * t) + 0.25 * Math.sin(4 * Math.PI * f * t) + 0.1 * Math.sin(6 * Math.PI * f * t);
    data.writeInt16LE(Math.round(v * 0.8 * 32767), i * 2);
  }
  const h = Buffer.alloc(44);
  h.write('RIFF', 0);
  h.writeUInt32LE(36 + data.length, 4);
  h.write('WAVEfmt ', 8);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20);
  h.writeUInt16LE(1, 22);
  h.writeUInt32LE(sr, 24);
  h.writeUInt32LE(sr * 2, 28);
  h.writeUInt16LE(2, 32);
  h.writeUInt16LE(16, 34);
  h.write('data', 36);
  h.writeUInt32LE(data.length, 40);
  writeFileSync(path, Buffer.concat([h, data]));
}

const tone = join(process.cwd(), 'tests', 'e2e', '.tuner-a-flat.wav');
wav(tone); // written before the browser starts, which reads it as the microphone
test.use({
  permissions: ['microphone'],
  launchOptions: {
    args: [
      '--use-fake-device-for-media-stream',
      '--use-fake-ui-for-media-stream',
      `--use-file-for-fake-audio-capture=${tone}`,
      '--autoplay-policy=no-user-gesture-required',
    ],
  },
});

test('the microphone tuner hears a flat A string', async ({ page }) => {
  await setup(page);
  await page.goto('/practice');
  await page.locator('#tunMic').click();
  const meter = page.locator('#tunMeter');
  await expect(meter.locator('.mt-note')).toHaveText('A', { timeout: 8000 });
  await expect(meter.locator('.cents')).toContainText(/^-(1[5-9]|2[0-5]) cents/);
  await expect(meter).toHaveClass(/flat/);
  await expect(page.locator('#tunBtns button[data-i="1"]')).toHaveClass(/on/);
  // Calibration: with A = 432 Hz, the same note is now sharp (+12 cents).
  await page.locator('#tunA4').selectOption('432');
  await expect(meter).toHaveClass(/sharp/, { timeout: 4000 });
  await page.locator('#tunMicStop').click();
  await expect(meter).toHaveCount(0);
  await expect(page.locator('#tunMic')).toBeVisible();
});
