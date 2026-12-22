// Records "How to tune your guitar" (public/videos/tuning-guide.mp4) from the real site, with an
// English voiceover made by the free Piper voice (github.com/rhasspy/piper, voice "lessac").
// The microphone hears a made-up guitar string that the "player" tunes, so the needle moves for real.
//
// Usage (see marketing/README.md, "Tuning guide video"):
//   1. Put the narration clips n0.wav … n10.wav in $NARRATION (scripts/videos/tuning-guide.txt has the words)
//   2. npm run build && npx vite preview --port 4199 &
//   3. node scripts/videos/tuning-guide.mjs
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { OVERLAY, director, startCapture } from './lib.mjs';

const BASE = process.env.VIDEO_BASE || 'http://localhost:4199';
const NARRATION = process.env.NARRATION || '/tmp/thanuwa-narration';
const TMP = process.env.VIDEO_TMP || '/tmp/thanuwa-tuning';
const OUT = 'public/videos';
const GAP = 0.6; // seconds of quiet between narration clips
mkdirSync(OUT, { recursive: true });
mkdirSync(TMP, { recursive: true });

const LINES = readFileSync('scripts/videos/tuning-guide.txt', 'utf8')
  .trim()
  .split('\n')
  .map((l) => l.split('|')[1]);
const dur = LINES.map((_, i) =>
  Number(
    execFileSync('ffprobe', [
      '-v',
      'error',
      '-show_entries',
      'format=duration',
      '-of',
      'csv=p=0',
      join(NARRATION, `n${i}.wav`),
    ])
      .toString()
      .trim(),
  ),
);

/**
 * The string the microphone hears, timed to the narration from the moment "Use mic" is tapped:
 * low E too low (segments 4–5, tightened into tune during 5), green (6), then A too high and
 * loosened into tune (7), then quiet.
 */
function micWav(path) {
  const start = [];
  let t = 0.4;
  for (let i = 4; i < LINES.length; i++) {
    start[i] = t;
    t += dur[i] + GAP;
  }
  const sr = 48000;
  const secs = Math.ceil(start[10] + 30); // quiet after the A string, so the file never loops back during the video
  const n = sr * secs;
  const data = Buffer.alloc(n * 2);
  const ramp = (x, a, b, from, to) => (x <= a ? from : x >= b ? to : from + ((x - a) / (b - a)) * (to - from));
  let phase = 0;
  let lastPluck = 0;
  for (let i = 0; i < n; i++) {
    const x = i / sr;
    let f = 0;
    if (x < start[7]) f = 82.41 * 2 ** (ramp(x, start[5] + dur[5] * 0.3, start[5] + dur[5] * 0.85, -45, 0) / 1200);
    else if (x < start[8] + 2)
      f = 110 * 2 ** (ramp(x, start[7] + dur[7] * 0.45, start[7] + dur[7] * 0.9, 40, 0) / 1200);
    if (x === 0 || x - lastPluck > 2.4 || (x >= start[7] && lastPluck < start[7])) lastPluck = x;
    const env = f ? Math.exp(-(x - lastPluck) * 0.6) : 0;
    phase += (2 * Math.PI * (f || 1)) / sr;
    const v = env * (0.5 * Math.sin(phase) + 0.25 * Math.sin(2 * phase) + 0.12 * Math.sin(3 * phase));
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

const STEP_BADGE = () => {
  window.vidStep = (n) => {
    let el = document.getElementById('vidStep');
    if (!el) {
      el = document.createElement('div');
      el.id = 'vidStep';
      el.style.cssText =
        "position:fixed;right:18px;bottom:18px;z-index:99999;pointer-events:none;font:400 30px 'Lilita One',sans-serif;" +
        'background:#ffc93c;border:3px solid #1b1b1f;border-radius:16px;padding:6px 16px;box-shadow:4px 4px 0 #1b1b1f;color:#1b1b1f';
      document.body.appendChild(el);
    }
    el.style.display = n ? 'block' : 'none';
    el.textContent = n ? `${n} / 8` : '';
  };
  window.vidRing = (sel) => {
    document.querySelectorAll('.vidRing').forEach((r) => r.remove());
    if (!sel) return;
    const t = document.querySelector(sel);
    if (!t) return;
    const r = t.getBoundingClientRect();
    const d = document.createElement('div');
    d.className = 'vidRing';
    d.style.cssText = `position:fixed;z-index:99998;pointer-events:none;left:${r.left - 8}px;top:${r.top - 8}px;width:${r.width + 16}px;height:${r.height + 16}px;border:5px solid #ff6b57;border-radius:20px;box-shadow:0 0 0 4px rgba(255,107,87,.25)`;
    document.body.appendChild(d);
  };
};

const mic = join(TMP, 'mic.wav');
micWav(mic);
const browser = await chromium.launch({
  args: [
    '--use-fake-device-for-media-stream',
    '--use-fake-ui-for-media-stream',
    `--use-file-for-fake-audio-capture=${mic}`,
    '--autoplay-policy=no-user-gesture-required',
  ],
});
const ctx = await browser.newContext({
  viewport: { width: 960, height: 540 },
  deviceScaleFactor: 2,
  permissions: ['microphone'],
});
await ctx.addInitScript(() => {
  if (sessionStorage.getItem('vid-init')) return;
  sessionStorage.setItem('vid-init', '1');
  localStorage.clear();
  localStorage.setItem('tz-prof', JSON.stringify({ lvl: 0, goal: 'both', mins: 20 }));
  localStorage.setItem('tz-tours', 'false');
  localStorage.setItem('tz-v', '2');
  localStorage.setItem('tz-lang', '"en"');
});
await ctx.addInitScript(OVERLAY);
await ctx.addInitScript(STEP_BADGE);
await ctx.addInitScript(() =>
  document.addEventListener('DOMContentLoaded', () => {
    const s = document.createElement('style');
    s.textContent = '.tg-video{display:none!important}';
    document.head.appendChild(s);
  }),
);
const page = await ctx.newPage();
await page.goto(BASE + '/tuning');
await page.waitForTimeout(800);
const cap = await startCapture(page, join(TMP, 'frames'));
const d = director(page);
const step = (n) => page.evaluate((n) => window.vidStep(n), n);
const ring = (sel) => page.evaluate((s) => window.vidRing(s), sel);
const starts = [];
const now = () => Date.now() / 1000;

/** Runs one narration segment: its actions, then waits out the rest of the clip and the gap. */
async function segment(i, actions = async () => {}) {
  const t0 = now();
  starts[i] = t0;
  await actions();
  const left = dur[i] + GAP - (now() - t0);
  if (left > 0) await d.wait(left * 1000);
}

await d.wait(500);
await segment(0, async () => {
  await step(1);
});
await segment(1, async () => {
  await step(2);
  await d.scroll(await page.evaluate(() => document.getElementById('tg-1').getBoundingClientRect().top + scrollY - 70));
  await ring('#tg-1 .tg-art');
});
await segment(2, async () => {
  await ring(null);
  await step(3);
  await d.scroll(await page.evaluate(() => document.getElementById('tg-2').getBoundingClientRect().top + scrollY - 70));
  await ring('#tg-2 .tg-art');
});
await segment(3, async () => {
  await ring(null);
  await step(4);
  await d.tap('#nav a[href$="/practice"]', { pause: 900 });
  await d.scroll(
    await page.evaluate(() => document.getElementById('tTuner').getBoundingClientRect().top + scrollY - 80),
  );
  await ring('#tTuner');
  await d.wait(dur[3] * 1000 * 0.35);
  await ring(null);
  await d.tap('#tunMic', { pause: 300 });
});
await segment(4, async () => {
  await step(5);
  await d.wait(1500);
  await ring('#tunMeter');
});
await segment(5, async () => {
  await step(6);
});
await segment(6, async () => {
  await ring('#tunMeter');
});
await segment(7, async () => {
  await step(7);
  await ring('#tunMeter');
});
await segment(8, async () => {
  await ring(null);
  await step(8);
  for (const i of [2, 3, 4, 5]) {
    const b = await page.locator(`#tunBtns button[data-i="${i}"]`).boundingBox();
    if (b) await page.evaluate(([x, y]) => window.vidTap(x, y), [b.x + b.width / 2, b.y + b.height / 2]);
    await d.wait(900);
  }
});
await segment(9, async () => {
  await d.wait(dur[9] * 1000 * 0.4);
  await d.tap('#tunMicStop', { pause: 700 });
  await d.tap('#tunBtns button[data-i="0"]', { pause: 500 });
});
await segment(10, async () => {
  await step(0);
  await ring(null);
  await d.end('Your guitar is in tune 🎸', 'Free lessons, songs and tools', 'kreatehub.github.io/thanuwa-site');
});
await d.wait(800);

const zero = cap.firstFrameTime();
const silent = join(TMP, 'silent.mp4');
await cap.stop(silent, { width: 1920, height: 1080 });
await browser.close();

// Voice + the string the microphone heard (quieter), placed where each happened.
const offsets = starts.map((s) => Math.max(0, s - zero));
const micAt = offsets[4] - 0.4;
const inputs = ['-i', silent];
for (let i = 0; i < LINES.length; i++) inputs.push('-i', join(NARRATION, `n${i}.wav`));
inputs.push('-i', mic);
const parts = LINES.map((_, i) => `[${i + 1}:a]adelay=${Math.round(offsets[i] * 1000)}:all=1[v${i}]`);
const m = LINES.length + 1;
parts.push(
  `[${m}:a]volume=0.35,atrim=0:${(offsets[9] - micAt).toFixed(2)},adelay=${Math.round(micAt * 1000)}:all=1[mic]`,
);
parts.push(`${LINES.map((_, i) => `[v${i}]`).join('')}[mic]amix=inputs=${LINES.length + 1}:normalize=0,volume=1.6[a]`);
execFileSync('ffmpeg', [
  '-y',
  '-v',
  'error',
  ...inputs,
  '-filter_complex',
  parts.join(';'),
  '-map',
  '0:v',
  '-map',
  '[a]',
  '-c:v',
  'copy',
  '-c:a',
  'aac',
  '-b:a',
  '128k',
  '-shortest',
  '-movflags',
  '+faststart',
  join(OUT, 'tuning-guide.mp4'),
]);
execFileSync('ffmpeg', [
  '-y',
  '-v',
  'error',
  '-ss',
  '3',
  '-i',
  join(OUT, 'tuning-guide.mp4'),
  '-frames:v',
  '1',
  '-vf',
  'scale=1280:-2',
  '-q:v',
  '4',
  join(OUT, 'tuning-guide.jpg'),
]);
writeFileSync(
  join(OUT, 'tuning-guide.timing.json'),
  JSON.stringify(
    LINES.map((_, i) => ({ start: offsets[i], end: offsets[i] + dur[i] })),
    null,
    1,
  ),
);
console.log('tuning-guide.mp4 written; segment starts:', offsets.map((o) => o.toFixed(1)).join(' '));
