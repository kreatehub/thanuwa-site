import { expect, test } from '@playwright/test';
import { setup, stored } from './helpers';

test.describe('learning path and progress', () => {
  test('ticking a lesson earns XP and updates the ring', async ({ page }) => {
    await setup(page);
    await page.goto('/learn');
    await page.getByRole('button', { name: 'Mark “Choose or fix your guitar” as done' }).click();
    await expect(page.locator('#xpN')).toHaveText('20');
    await expect(page.locator('#toast')).toContainText('+20 points · lesson done');
    await expect(page.locator('#lvHead')).toContainText('25%');
    expect(await stored(page, 'tz-done')).toEqual(['0a']);
  });

  test('today’s plan completes and logs practice', async ({ page }) => {
    await setup(page);
    // The progress cards appear on Home once someone has started learning.
    await page.addInitScript(() => localStorage.setItem('tz-xp', '5'));
    await page.goto('/');
    for (const i of [0, 1, 2, 3]) await page.locator(`#planCard input[data-p="${i}"]`).check();
    await expect(page.locator('#planCard .chip')).toHaveText('4/4');
    await expect(page.locator('#contCard .stat').first()).toContainText('1');
    await page.goto('/practice');
    await expect(page.locator('#wkMin')).toHaveText('20');
  });
});

test.describe('songs', () => {
  test('opening a song from Home shows the player and closing returns to Home', async ({ page }) => {
    await setup(page);
    await page.goto('/');
    await page.locator('#homeRail .scard').first().click();
    await expect(page).toHaveURL(/\/songs\/kawada-ho$/);
    await expect(page.locator('#player .sheetw')).toBeVisible();
    await page.getByRole('button', { name: 'Close' }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator('#v-home')).toBeVisible();
    await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden');
  });

  test('song pages are linkable, transpose and apply the capo tip', async ({ page }) => {
    await setup(page);
    await page.goto('/songs/kawada-ho');
    await expect(page.locator('#pTitle')).toHaveText('Kawada Ho');
    await expect(page.locator('#pKey b')).toHaveText('Ebm');
    await page.getByRole('button', { name: 'Key up' }).click();
    await expect(page.locator('#pKey b')).toHaveText('Em');
    await page.getByRole('button', { name: 'Key down' }).click();
    await expect(page.locator('.tip')).toContainText('Capo 1 turns this into Dm C Bb');
    await page.locator('.tip').getByRole('button', { name: 'Apply' }).click();
    await expect(page.locator('#pKey b')).toHaveText('Dm');
    await expect(page.locator('#sheet .bars .c').first()).toHaveText('Dm');
  });

  test('Escape closes the player', async ({ page }) => {
    await setup(page);
    await page.goto('/songs/amazing-grace');
    await expect(page.locator('#player')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#player')).toHaveCount(0);
    await expect(page).toHaveURL(/\/songs$/);
  });

  test('filters, search and the songbook', async ({ page }) => {
    await setup(page);
    await page.goto('/songs');
    await page.getByRole('button', { name: 'Sinhala', exact: true }).click();
    await expect(page.locator('#sGrid .scard')).toHaveCount(5);
    await page.getByRole('button', { name: 'All', exact: true }).click();
    await page.getByLabel('Search songs or artists').fill('sheeran');
    await expect(page.locator('#sGrid .scard')).toHaveCount(3);
    await page.locator('#sGrid .scard').first().click();
    await page.getByRole('button', { name: '☆ Save' }).click();
    await expect(page.getByRole('button', { name: '★ Saved' })).toBeVisible();
    await page.keyboard.press('Escape');
    await page.getByLabel('Search songs or artists').fill('');
    await page.getByRole('button', { name: 'My songbook ★' }).click();
    await expect(page.locator('#sGrid .scard')).toHaveCount(1);
    expect(await stored(page, 'tz-sfilter')).toBe('fav');
  });

  test('adding a song: validation, convert, save on this device', async ({ page }) => {
    await setup(page);
    await page.goto('/songs');
    await page.locator('#openAdd').click();
    await page.locator('#fSave').click();
    await expect(page.locator('#fMsg')).toHaveText('Please add the song title.');
    await page.locator('#fTitle').fill('Test Song');
    await page.locator('#fBody').fill('G          Em\nFirst line of words');
    await page.locator('#fConv').click();
    await expect(page.locator('#fBody')).toHaveValue('[G]First line [Em]of words');
    await expect(page.locator('#fPrev .c[data-play]')).toHaveCount(2);
    await page.locator('#fSave').click();
    await expect(page.locator('#fMsg')).toHaveText('Please confirm the sharing note.');
    await page.locator('#fRights').check();
    await page.locator('#fSave').click();
    await expect(page.locator('#toast')).toContainText('Saved on this device (offline)');
    await expect(page.locator('#pTitle')).toHaveText('Test Song');
    await expect(page.locator('#player .chip').filter({ hasText: 'Community' })).toBeVisible();
    expect((await stored(page, 'tz-mysongs'))[0].title).toBe('Test Song');
    await expect(page.locator('#xpN')).toHaveText('30');
  });

  test('“Add chords” on Community opens the add form pre-filled', async ({ page }) => {
    await setup(page);
    await page.goto('/community');
    await page.locator('#wantList').getByRole('button').first().click();
    await expect(page.locator('#addPanel .sheetw')).toBeVisible();
    await expect(page.locator('#fTitle')).toHaveValue('Adare Wediwela');
    await expect(page.locator('#fArtist')).toHaveValue('Piyath Rajapakse');
  });
});

test.describe('chords and practice', () => {
  test('chord search and the namer', async ({ page }) => {
    await setup(page);
    await page.goto('/chords');
    await expect(page.locator('#stage')).toBeVisible();
    await page.locator('#moreChordTools summary').click();
    await expect(page.locator('#nmName')).toHaveText('C');
    await page.locator('#cSearch').fill('Ebm C#7');
    await expect(page.locator('#cGrid .cbox')).toHaveCount(2);
    await expect(page.locator('#cGrid .cbox').first()).toContainText('movable shape');
    await page.getByRole('button', { name: 'Clear' }).click();
    await expect(page.locator('#nmName')).toHaveText('?');
    await page.getByRole('button', { name: 'A string fret 2' }).click();
    await page.getByRole('button', { name: 'D string fret 2' }).click();
    await expect(page.locator('#nmName')).toHaveText('Em');
    await page.getByRole('button', { name: 'G string fret 1' }).click();
    await expect(page.locator('#nmName')).toHaveText('E');
  });

  test('capo finder, metronome tap tempo and practice log', async ({ page }) => {
    await setup(page);
    await page.goto('/practice');
    await page.locator('#moreTools summary').click();
    await expect(page.locator('#cfOut')).toContainText('Capo 1 → play Dm C Bb C');
    await page.locator('#cfIn').fill('G C D');
    await expect(page.locator('#cfOut')).toContainText('No capo needed');
    await page.locator('#tLog').getByRole('button', { name: '+10' }).click();
    await expect(page.locator('#streak')).toHaveText('1');
    await expect(page.locator('#xpN')).toHaveText('10');
    for (let i = 0; i < 3; i++) {
      await page.locator('#mTap').click();
      await page.waitForTimeout(500);
    }
    const bpm = +(await page.locator('#mBpm').textContent())!;
    expect(bpm).toBeGreaterThan(90);
    expect(bpm).toBeLessThan(130);
  });

  test('ear trainer scores an answer', async ({ page }) => {
    await setup(page);
    await page.goto('/practice');
    await page.locator('#moreTools summary').click();
    await page.locator('#earPlay').click();
    await expect(page.locator('#earOpts button')).toHaveCount(2);
    await page.locator('#earOpts button').first().click();
    await expect(page.locator('#earSc')).toHaveText(/^[01] \/ 1$/);
  });
});

test.describe('community', () => {
  test('list a class and request a song', async ({ page }) => {
    await setup(page);
    await page.goto('/community');
    await page.locator('#clOpen').click();
    await page.locator('#cName').fill('Kandy Strings');
    await page.locator('#cCity').selectOption('kandy');
    await page.locator('#cContact').fill('https://example.lk');
    await page.getByRole('button', { name: 'Post class' }).click();
    await expect(page.locator('#clList .cl')).toContainText('Kandy Strings');
    await page.locator('#clCity').selectOption('galle');
    await expect(page.locator('#clList')).toContainText('No classes listed here yet');
    await page.locator('#reqT').fill('New Song – Someone');
    await page.getByRole('button', { name: 'Ask' }).click();
    await page.locator('#reqList').getByRole('button', { name: '▲ 1' }).click();
    await expect(page.locator('#reqList').getByRole('button', { name: '▲ 2' })).toBeVisible();
    await page.locator('#reqList').getByRole('button', { name: '▲ 2' }).click();
    await expect(page.locator('#toast')).toContainText('Already voted');
  });
});

test.describe('onboarding, settings, tours, URLs', () => {
  test('first visit: onboarding sets the path', async ({ page }) => {
    await setup(page, { 'tz-tours': false }, { fresh: true });
    await page.goto('/');
    const dialog = page.getByRole('dialog');
    await expect(dialog).toHaveAccessibleName('Have you played guitar before?');
    await dialog.getByRole('radio', { name: /I play barre chords/ }).click();
    await dialog.getByRole('button', { name: 'Continue' }).click();
    await dialog.getByRole('radio', { name: /Sinhala songs/ }).click();
    await dialog.getByRole('button', { name: 'Continue' }).click();
    await dialog.getByRole('button', { name: 'Let’s go' }).click();
    await expect(page.locator('#contCard')).toContainText('Level 3 of 5');
    expect(await stored(page, 'tz-prof')).toEqual({ lvl: 3, goal: 'si', mins: 20 });
    expect(await stored(page, 'tz-sfilter')).toBe('si');
  });

  test('settings: theme and reset progress', async ({ page }) => {
    await setup(page, { 'tz-xp': 120, 'tz-done': ['0a'] });
    await page.goto('/');
    await page.locator('#setBtn').click();
    await page.getByRole('radio', { name: 'Lagoon theme' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-accent', 'lagoon');
    await page.locator('#setReset').click();
    await expect(page.locator('#setReset')).toHaveText('Tap again to erase progress');
    await page.locator('#setReset').click();
    await expect(page.locator('#xpN')).toHaveText('0');
    expect(await stored(page, 'tz-accent')).toBe('lagoon');
  });

  test('tour runs with the keyboard', async ({ page }) => {
    await setup(page, { 'tz-tours': true });
    await page.goto('/chords');
    await expect(page.locator('#tCard')).toBeVisible();
    await expect(page.locator('#tTitle')).toHaveText('Hear any chord');
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#tTitle')).toHaveText('Any chord');
    await page.keyboard.press('Escape');
    await expect(page.locator('#tCard')).toBeHidden();
    expect(await stored(page, 'tz-seen')).toEqual({ chords: 1 });
  });

  test('old #hash links redirect to real paths', async ({ page }) => {
    await setup(page);
    await page.goto('/#practice');
    await expect(page).toHaveURL(/\/practice$/);
    await expect(page.locator('#v-practice')).toBeVisible();
  });

  test('prototype data is migrated on first load', async ({ page }) => {
    await page.addInitScript(() => {
      if (sessionStorage.getItem('m')) return;
      sessionStorage.setItem('m', '1');
      localStorage.clear();
      localStorage.setItem('tz-prof', JSON.stringify({ lvl: 0, goal: 'English', mins: 10 }));
      localStorage.setItem('tz-tours', 'false');
      localStorage.setItem('tz-sfilter', JSON.stringify('Sinhala'));
      localStorage.setItem(
        'tz-mysongs',
        JSON.stringify([
          {
            id: 'local-x-1',
            title: 'Old Song',
            artist: '',
            lang: 'Sinhala',
            pat: 'Ballad 6/8',
            key: 'G',
            body: '[G]la',
            kind: 'Community',
            local: true,
          },
        ]),
      );
    });
    await page.goto('/songs');
    await expect(page.getByRole('button', { name: 'Sinhala', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#sGrid')).toContainText('Old Song');
    await page.locator('#sGrid .scard', { hasText: 'Old Song' }).click();
    await expect(page.locator('#player')).toContainText('Ballad 6/8');
  });

  test('chord diagrams play with the keyboard and are labelled', async ({ page }) => {
    await setup(page);
    await page.goto('/chords');
    const g = page.locator('#cGrid .cbox[data-play="G"]');
    await expect(g).toHaveAttribute('role', 'button');
    await expect(g.locator('svg')).toHaveAttribute(
      'aria-label',
      /G chord: E fret 3, A fret 2, D open, G open, B open, e fret 3/,
    );
    await g.focus();
    await page.keyboard.press('Enter');
  });
});
