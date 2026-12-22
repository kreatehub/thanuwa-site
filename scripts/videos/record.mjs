// Records the marketing videos from the real site (see marketing/README.md).
// Usage: npm run build && npx vite preview --port 4199 & node scripts/videos/record.mjs [name…]
import { writeFileSync, mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
import { DEMO_USER, OVERLAY, director, startCapture } from './lib.mjs';

const BASE = process.env.VIDEO_BASE || 'http://localhost:4199';
const URL_LABEL = process.env.VIDEO_URL || 'kreatehub.github.io/thanuwa-site';
const OUT = 'marketing/videos';
const TMP = process.env.VIDEO_TMP || '/tmp/thanuwa-frames';
mkdirSync(OUT, { recursive: true });

/** A slightly flat A string that the player tunes up to pitch: 110 Hz −30 cents → in tune. */
function tunerWav(path) {
  const sr = 48000,
    secs = 12,
    n = sr * secs,
    data = Buffer.alloc(n * 2);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const cents = t < 2 ? -30 : t < 6 ? -30 + ((t - 2) / 4) * 30 : 0;
    const f = 110 * 2 ** (cents / 1200);
    phase += (2 * Math.PI * f) / sr;
    const pluck = Math.exp(-((t % 4) * 0.35));
    const v = pluck * (0.5 * Math.sin(phase) + 0.25 * Math.sin(2 * phase) + 0.1 * Math.sin(3 * phase));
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

const SCENES = {
  // 1. What Thanuwa is, in 30 seconds
  async 'thanuwa-intro'(page, d) {
    await page.goto(BASE + '/');
    await d.wait(600);
    await d.caption('Learn guitar for FREE 🎸', 'Sinhala + English songs · made in Sri Lanka');
    await d.wait(2200);
    await d.scroll(430);
    await d.caption('Tap a chord to see and hear it');
    for (const c of ['G', 'C', 'D', 'Em']) await d.tap(`[data-c="${c}"]`, { pause: 650 });
    await d.tap('#tabbar:visible a[href="/learn"]', { pause: 300 });
    await d.caption('A step-by-step path', '6 levels · one clear goal per lesson');
    await d.wait(600);
    await d.scroll(520);
    await d.tap('#lessons .chk', { pause: 1200 });
    await d.tap('#tabbar:visible a[href="/songs"]', { pause: 300 });
    await d.caption('Songs with chords + play-along');
    await d.wait(600);
    await d.scroll(260);
    await d.wait(800);
    await d.tap('#tabbar:visible a[href="/practice"]', { pause: 300 });
    await d.caption('Tuner, metronome & practice games');
    await d.wait(600);
    await d.scroll(700, 1400);
    await d.caption('');
    await d.end('Thanuwa · තනුව', 'Free guitar lessons, songs and tools', URL_LABEL);
    await d.wait(2600);
  },

  // 2. Sign up, make a profile, log out
  async 'how-to-sign-up'(page, d) {
    await page.goto(BASE + '/');
    await d.wait(500);
    await d.caption('How to create your account', 'Free · no password');
    await d.wait(1600);
    await d.caption('1. Tap ⚙ at the top');
    await d.tap('#setBtn', { pause: 900 });
    await d.caption('2. Tap “Sign in”');
    await d.tap('#setSignIn', { pause: 900 });
    await d.caption('3. Enter your email');
    await d.type('#auTo', 'nimali@gmail.com');
    await d.wait(300);
    await d.tap('#auSend', { pause: 1000 });
    await d.caption('4. Type the 6-digit code', 'It comes to your email');
    const code = ((await page.locator('#auDemoCode').textContent()) ?? '').match(/\d{6}/)[0];
    await d.type('#auCode', code);
    await d.tap('#auVerify', { pause: 1100 });
    await d.caption('You’re in! Now your profile');
    await page.evaluate(() => (window.location.href = window.location.origin + '/me'));
    await page.waitForLoadState();
    await d.wait(800);
    await d.caption('Add your name and city');
    await page.locator('#prName').fill('');
    await d.type('#prName', 'Nimali Perera');
    await d.wait(300);
    await page.locator('#prCity').selectOption('kandy');
    await d.wait(500);
    await d.type('#prBio', 'Learning Baila 🎶');
    await d.tap('#prSave', { pause: 1200 });
    await d.caption('Your progress follows you', 'on every phone and computer');
    await d.scroll(0, 600);
    await d.wait(1500);
    await d.caption('Log out any time');
    await d.tap('#prSignOut', { pause: 1200 });
    await d.caption('');
    await d.end('Make your free account', 'Save your lessons, XP and songbook', URL_LABEL);
    await d.wait(2600);
  },

  // 3. Play along with a song
  async 'play-along-songs'(page, d) {
    await page.goto(BASE + '/songs');
    await d.wait(600);
    await d.caption('Play your favourite songs 🎶', 'Sinhala and English, with chords');
    await d.wait(1800);
    await d.tap('#sChips button:nth-child(2)', { pause: 900 });
    await d.tap('#sChips button:nth-child(1)', { pause: 700 });
    await d.caption('Open a song');
    await d.tap('[data-open="b-grace"]', { pause: 1400 });
    await d.caption('Too high? Change the key', 'One tap');
    await d.tap('#pKey button:last-child', { pause: 900 });
    await d.tap('#pKey button:first-child', { pause: 900 });
    await d.caption('Press play and follow along', 'Chords light up in time');
    await d.tap('#pPlay', { pause: 6500 });
    await d.tap('#pPlay', { pause: 500 });
    await d.caption('');
    await d.end('Play along free', '20+ songs · add your own', URL_LABEL);
    await d.wait(2600);
  },

  // 4. Tune with the phone's microphone
  async 'tune-with-your-phone'(page, d) {
    await page.goto(BASE + '/practice');
    await d.wait(600);
    await d.caption('Tune your guitar with your phone 📱', 'No app needed');
    await d.wait(1800);
    await d.caption('Tap “Use mic” and pluck a string');
    await d.scroll(300);
    await d.tap('#tunMic', { pause: 2600 });
    await d.caption('Too low? Tighten the peg', 'Watch the needle');
    await d.wait(3200);
    await d.caption('Green = in tune ✅');
    await d.wait(2600);
    await d.tap('#tunMicStop', { pause: 500 });
    await d.caption('');
    await d.end('Free guitar tuner', 'Plus metronome & practice games', URL_LABEL);
    await d.wait(2600);
  },

  // 5. Practice games
  async 'practice-games'(page, d) {
    await page.goto(BASE + '/practice');
    await d.wait(600);
    await d.caption('Practice that feels like a game 🎮');
    await d.wait(1600);
    await d.caption('Strum trainer', 'Even Baila 6/8!');
    await d.scroll(900);
    await page
      .locator('#stPat')
      .selectOption({ label: 'Baila 6/8 with mute' }, { timeout: 2000 })
      .catch(() => {});
    await d.tap('#stGo', { pause: 3500 });
    await d.tap('#stGo', { pause: 400 });
    await d.caption('One-minute chord changes', 'Beat your best score');
    await page.locator('#tChanges').scrollIntoViewIfNeeded();
    await d.wait(1500);
    await d.caption('Ear trainer: which chord was it?');
    await page.locator('#tEar').scrollIntoViewIfNeeded();
    await d.tap('#earPlay', { pause: 1200 });
    await d.tap('#earOpts button:first-child', { pause: 1500 });
    await d.caption('');
    await d.end('Practise 20 min a day', 'Earn XP, streaks and badges', URL_LABEL);
    await d.wait(2600);
  },

  // 6. Sinhala interface
  async 'sinhala-interface'(page, d) {
    await page.goto(BASE + '/');
    await d.wait(600);
    await d.caption('සිංහලෙන් ගිටාර් ඉගෙන ගන්න 🇱🇰', 'Also in English and Tamil');
    await d.wait(1800);
    await d.tap('#setBtn', { pause: 800 });
    await page.locator('#setLang').scrollIntoViewIfNeeded();
    await d.tap('#setLang [data-lang="si"]', { pause: 1200 });
    await page.keyboard.press('Escape');
    await d.wait(800);
    await d.caption('මුළු වෙබ් අඩවියම සිංහලෙන්');
    await d.wait(1600);
    await d.tap('#tabbar:visible a[href="/practice"]', { pause: 1800 });
    await d.caption('');
    await d.end('තනුව · Thanuwa', 'නොමිලේ ගිටාර් පාඩම්', URL_LABEL);
    await d.wait(2600);
  },
};

/** A longer landscape tutorial for YouTube, made from the same scenes on a laptop screen. */
const TUTORIAL = ['thanuwa-intro', 'how-to-sign-up', 'play-along-songs', 'tune-with-your-phone'];

async function record(name, scene, { landscape = false } = {}) {
  const wav = `${TMP}-tuner.wav`;
  tunerWav(wav);
  const browser = await chromium.launch({
    args: [
      '--use-fake-device-for-media-stream',
      '--use-fake-ui-for-media-stream',
      `--use-file-for-fake-audio-capture=${wav}`,
      '--autoplay-policy=no-user-gesture-required',
    ],
  });
  const ctx = await browser.newContext(
    landscape
      ? { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5, permissions: ['microphone'] }
      : {
          viewport: { width: 360, height: 640 },
          deviceScaleFactor: 3,
          isMobile: true,
          hasTouch: true,
          permissions: ['microphone'],
        },
  );
  await ctx.addInitScript(DEMO_USER);
  await ctx.addInitScript(OVERLAY);
  const page = await ctx.newPage();
  const cap = await startCapture(page, `${TMP}-${name}`);
  const d = director(page);
  if (Array.isArray(scene))
    for (const s of scene) {
      await SCENES[s](page, d);
      await page.evaluate(() => document.getElementById('vidEnd')?.remove());
    }
  else await scene(page, d);
  const size = landscape ? { width: 1920, height: 1080 } : { width: 1080, height: 1920 };
  const n = await cap.stop(`${OUT}/${name}.mp4`, size);
  await browser.close();
  console.log(`${name}.mp4: ${n} frames`);
}

const only = process.argv.slice(2);
for (const [name, scene] of Object.entries(SCENES)) if (!only.length || only.includes(name)) await record(name, scene);
if (!only.length || only.includes('youtube-tutorial')) await record('youtube-tutorial', TUTORIAL, { landscape: true });
