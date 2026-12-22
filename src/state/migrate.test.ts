import { beforeEach, describe, expect, it } from 'vitest';
import { migrateStorage } from './migrate';
import { store } from './storage';

describe('migrateStorage', () => {
  beforeEach(() => localStorage.clear());

  it('converts prototype labels to ids once', () => {
    store.set('tz-prof', { lvl: 1, goal: 'Sinhala', mins: 20 });
    store.set('tz-sfilter', 'My songbook ★');
    store.set('tz-mysongs', [{ id: 'local-a', lang: 'English', pat: 'Pop D-DU-UDU (4/4)', kind: 'Community' }]);
    store.set('tz-classes', [{ id: 'c1', city: 'Kandy', mode: 'Both', level: 'All levels' }]);
    store.set('tz-reqs', [{ id: 'r1', t: 'Song – Artist', votes: 2 }]);
    migrateStorage();
    expect(store.get('tz-prof', null)).toEqual({ lvl: 1, goal: 'si', mins: 20 });
    expect(store.get('tz-sfilter', null)).toBe('fav');
    expect(store.get<Record<string, unknown>[]>('tz-mysongs', [])[0]).toMatchObject({
      slug: 'local-a',
      lang: 'en',
      pattern: 'pop',
      kind: 'community',
      source: 'community',
    });
    expect(store.get<Record<string, unknown>[]>('tz-classes', [])[0]).toMatchObject({
      city: 'kandy',
      mode: 'both',
      level: 'all',
    });
    expect(store.get('tz-reqs', [])).toEqual([{ id: 'r1', title: 'Song – Artist', votes: 2 }]);
    expect(store.get('tz-v', 0)).toBe(2);
  });

  it('leaves a new visitor without a profile (so onboarding still shows)', () => {
    migrateStorage();
    expect(localStorage.getItem('tz-prof')).toBeNull();
  });

  it('does not run twice', () => {
    store.set('tz-v', 2);
    store.set('tz-sfilter', 'Sinhala');
    migrateStorage();
    expect(store.get('tz-sfilter', null)).toBe('Sinhala');
  });
});
