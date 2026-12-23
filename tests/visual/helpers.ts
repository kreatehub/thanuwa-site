import type { Page, TestInfo } from '@playwright/test';

export type PageName = 'home' | 'learn' | 'songs' | 'chords' | 'practice' | 'community';

export const isPrototype = (info: TestInfo) => info.project.metadata.target === 'prototype';
export const size = (info: TestInfo) => String(info.project.use.viewport?.width ?? 0);

/** Fixed clock + returning visitor (no welcome, no tours) so screenshots are deterministic. */
export async function prepare(page: Page, opts: { welcome?: boolean; tours?: boolean } = {}) {
  await page.clock.setFixedTime(new Date('2026-12-21T10:00:00+05:30'));
  await page.addInitScript(
    ({ welcome, tours }) => {
      if (sessionStorage.getItem('tz-test-init')) return;
      sessionStorage.setItem('tz-test-init', '1');
      localStorage.clear();
      if (!welcome) localStorage.setItem('tz-prof', JSON.stringify({ lvl: 0, goal: 'Both', mins: 20 }));
      if (!tours) localStorage.setItem('tz-tours', 'false');
      let seed = 42;
      Math.random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    },
    { welcome: !!opts.welcome, tours: !!opts.tours },
  );
}

export async function open(page: Page, info: TestInfo, name: PageName) {
  if (isPrototype(info)) await page.goto(`${info.project.use.baseURL}#${name}`);
  else await page.goto(name === 'home' ? '/' : `/${name}`);
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => document.fonts.ready);
  // Parts added after the prototype (site links in the footer, account and language settings) are
  // hidden here, so the rest of each page is still compared with the prototype pixel for pixel.
  // The small decorative icons were removed from the app, so they are hidden on both sides too.
  await page.addStyleTag({
    content:
      '#footLinks,#tunGuide,#setAccount,#setLang,#acctBtn,.acct,.acct-slot{display:none!important}#tourBtn{display:grid!important}' +
      'svg[viewBox="0 0 64 64"]:has(>use[href^="#lv"],>use[href^="#ic-"]){display:none!important}' +
      // Beginner simplifications: a shorter menu, the start-here box, the word list, tool leads, the
      // advanced tools moved under "More tools", and the chord box moved lower on Home.
      '#nav a[href$="chords"],#nav a[href$="community"],#tabbar a[href$="chords"],#tabbar a[href$="community"],' +
      '#startHere,.learn-help,#moreTools,#tMetro>p,#tStrum>p,#tEar,#tFret,#tCapo,#stage,#stageHead,#stageHead+p,.why,.scene3d-host{display:none!important}.scene.is3d>svg{visibility:visible!important}' +
      // A simpler home page (no number facts, progress cards only once started, no chord box, no
      // "why" band, no requests rail), realistic 3D in every page header, and the chord namer
      // folded under "More tools" on Chords.
      '.hero .facts,.hero .lead,#v-home .dash,#v-home .yband,#v-home .yband+.wv,.rowh:has(+p+#homeWanted),.rowh:has(+p+#homeWanted)+p,#homeWanted,' +
      '.band .art,.band3d,#namerCard,#moreChordTools{display:none!important}',
  });
  await page.waitForTimeout(300);
}
