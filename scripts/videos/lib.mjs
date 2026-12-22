// Helpers for recording marketing videos from the real site: sharp phone-sized screen capture
// (Chrome DevTools screencast at device resolution), on-screen captions, tap markers and an end card.
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const OVERLAY = () => {
  const css = `
  #vidCap{position:fixed;left:14px;right:14px;top:86px;z-index:99999;pointer-events:none;
    font:400 25px/1.15 'Lilita One','Noto Sans Sinhala',sans-serif;color:#1b1b1f;text-align:center;
    background:#ffc93c;border:3px solid #1b1b1f;border-radius:18px;padding:10px 14px;box-shadow:5px 5px 0 #1b1b1f;
    transform:rotate(-1.5deg);transition:opacity .25s, transform .25s}
  #vidCap.off{opacity:0;transform:rotate(-1.5deg) translateY(-10px)}
  #vidCap small{display:block;font:800 15px/1.3 Nunito,'Noto Sans Sinhala',sans-serif;margin-top:4px}
  .vidTap{position:fixed;z-index:99998;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;
    background:rgba(255,107,87,.45);border:3px solid #ff6b57;pointer-events:none;animation:vidTap .7s ease-out forwards}
  @keyframes vidTap{0%{transform:scale(.4);opacity:1}100%{transform:scale(1.6);opacity:0}}
  #vidEnd{position:fixed;inset:0;z-index:100000;background:#ffc93c;display:flex;flex-direction:column;
    align-items:center;justify-content:center;gap:14px;text-align:center;font-family:'Lilita One',sans-serif;color:#1b1b1f}
  #vidEnd b{font-size:46px;font-weight:400}#vidEnd span{font:800 19px Nunito,sans-serif;max-width:300px}
  #vidEnd i{font-style:normal;background:#fff;border:3px solid #1b1b1f;border-radius:14px;padding:8px 16px;font-size:26px;box-shadow:5px 5px 0 #1b1b1f}`;
  const add = () => {
    if (document.getElementById('vidStyle')) return;
    const s = document.createElement('style');
    s.id = 'vidStyle';
    s.textContent = css;
    document.head.appendChild(s);
  };
  if (document.head) add();
  else document.addEventListener('DOMContentLoaded', add);
  window.vidCaption = (text, sub) => {
    add();
    let el = document.getElementById('vidCap');
    if (!el) {
      el = document.createElement('div');
      el.id = 'vidCap';
      document.body.appendChild(el);
    }
    if (!text) return el.classList.add('off');
    el.replaceChildren(document.createTextNode(text));
    if (sub) {
      const s = document.createElement('small');
      s.textContent = sub;
      el.appendChild(s);
    }
    el.classList.remove('off');
  };
  window.vidTap = (x, y) => {
    const d = document.createElement('div');
    d.className = 'vidTap';
    d.style.left = x + 'px';
    d.style.top = y + 'px';
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 800);
  };
  window.vidEnd = (title, line, url) => {
    add();
    const e = document.createElement('div');
    e.id = 'vidEnd';
    if (document.querySelector('#mascot')) {
      const NS = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('width', '130');
      svg.setAttribute('height', '173');
      svg.setAttribute('viewBox', '0 0 210 280');
      const use = document.createElementNS(NS, 'use');
      use.setAttribute('href', '#mascot');
      svg.appendChild(use);
      e.appendChild(svg);
    }
    for (const [tag, txt] of [
      ['b', title],
      ['span', line],
      ['i', url],
    ]) {
      const n = document.createElement(tag);
      n.textContent = txt;
      e.appendChild(n);
    }
    document.body.appendChild(e);
  };
};

export const DEMO_USER = () => {
  if (sessionStorage.getItem('vid-init')) return;
  sessionStorage.setItem('vid-init', '1');
  localStorage.clear();
  localStorage.setItem('tz-prof', JSON.stringify({ lvl: 0, goal: 'both', mins: 20 }));
  localStorage.setItem('tz-tours', 'false');
  localStorage.setItem('tz-v', '2');
};

/** Records a page with the DevTools screencast, so frames come at full device resolution. */
export async function startCapture(page, dir) {
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const cdp = await page.context().newCDPSession(page);
  const frames = [];
  let stopped = false;
  cdp.on('Page.screencastFrame', async (f) => {
    if (stopped) return;
    const file = join(dir, `f${String(frames.length).padStart(5, '0')}.jpg`);
    writeFileSync(file, Buffer.from(f.data, 'base64'));
    frames.push({ file, t: f.metadata.timestamp });
    await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', {
    format: 'jpeg',
    quality: 92,
    maxWidth: 1080,
    maxHeight: 1920,
    everyNthFrame: 1,
  });
  return {
    /** Time of the first captured frame (seconds since 1970): the video's zero. */
    firstFrameTime: () => frames[0]?.t,
    async stop(out, { width = 1080, height = 1920 } = {}) {
      await new Promise((r) => setTimeout(r, 300));
      const endT = Date.now() / 1000; // the last frame is held until now (end cards don't change)
      stopped = true;
      await cdp.send('Page.stopScreencast');
      // concat list with each frame held until the next one (the screencast only sends changes)
      const lines = [];
      frames.forEach((f, i) => {
        const next = frames[i + 1]?.t ?? Math.max(endT, f.t + 0.5);
        lines.push(`file '${f.file}'`, `duration ${Math.max(0.001, next - f.t).toFixed(3)}`);
      });
      lines.push(`file '${frames[frames.length - 1].file}'`);
      writeFileSync(join(dir, 'list.txt'), lines.join('\n'));
      execFileSync('ffmpeg', [
        '-y',
        '-v',
        'error',
        '-f',
        'concat',
        '-safe',
        '0',
        '-i',
        join(dir, 'list.txt'),
        '-vf',
        `scale=${width}:${height}:force_original_aspect_ratio=decrease,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2:color=0xfff8ec,fps=30,format=yuv420p`,
        '-c:v',
        'libx264',
        '-preset',
        'medium',
        '-crf',
        '20',
        '-movflags',
        '+faststart',
        out,
      ]);
      rmSync(dir, { recursive: true, force: true });
      return frames.length;
    },
  };
}

/** Helpers bound to one page: captions, taps that show where the finger goes, and pauses. */
export function director(page) {
  const wait = (ms) => page.waitForTimeout(ms);
  return {
    wait,
    caption: (text, sub) => page.evaluate(([a, b]) => window.vidCaption(a, b), [text, sub ?? '']),
    async tap(selector, { pause = 700 } = {}) {
      // the bottom tab bar is phone-only; on a laptop the same links are in the top menu
      if (selector.startsWith('#tabbar:visible') && !(await page.locator('#tabbar').isVisible()))
        selector = selector.replace('#tabbar:visible', '#nav');
      const el = page.locator(selector).first();
      await el.scrollIntoViewIfNeeded();
      await wait(250);
      const box = await el.boundingBox();
      if (box) await page.evaluate(([x, y]) => window.vidTap(x, y), [box.x + box.width / 2, box.y + box.height / 2]);
      await wait(250);
      await el.click();
      await wait(pause);
    },
    async type(selector, text) {
      await page.locator(selector).first().click();
      await page.locator(selector).first().pressSequentially(text, { delay: 55 });
    },
    async scroll(y, ms = 900) {
      await page.evaluate(
        ([y, ms]) => {
          const start = scrollY,
            t0 = performance.now();
          const step = (t) => {
            const k = Math.min(1, (t - t0) / ms);
            scrollTo(0, start + ((y - start) * (1 - Math.cos(k * Math.PI))) / 2);
            if (k < 1) requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
        },
        [y, ms],
      );
      await wait(ms + 150);
    },
    end: (title, line, url) => page.evaluate(([a, b, c]) => window.vidEnd(a, b, c), [title, line, url]),
  };
}
