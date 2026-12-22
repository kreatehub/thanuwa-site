import { describe, expect, it } from 'vitest';
import en from './en.json';
import si from './si.json';
import ta from './ta.json';
import { locale, setLocale, t } from './index';

type Tree = { [k: string]: string | Tree };
function flat(o: Tree, p = ''): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(o)) {
    const key = p ? `${p}.${k}` : k;
    if (typeof v === 'string') out[key] = v;
    else Object.assign(out, flat(v, key));
  }
  return out;
}
const vars = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
const EN = flat(en as unknown as Tree);
const base = (k: string) => k.replace(/\.(zero|one|two|few|many|other)$/, '.other');

describe.each([
  ['si', si],
  ['ta', ta],
])('%s.json', (_, dict) => {
  const D = flat(dict as unknown as Tree);
  it('only has keys that English has', () => {
    // A language without plural forms may give one string for a plural key.
    const stray = Object.keys(D).filter((k) => !(k in EN) && !(base(k) in EN) && !(`${k}.other` in EN));
    expect(stray).toEqual([]);
  });
  it('keeps every {placeholder}', () => {
    const wrong = Object.entries(D).filter(([k, v]) => {
      const e = EN[k] ?? EN[base(k)] ?? EN[`${k}.other`];
      return e !== undefined && vars(e).join() !== vars(v).join();
    });
    expect(wrong).toEqual([]);
  });
  it('translates every English message', () => {
    const missing = Object.keys(EN).filter((k) => !(k in D) && !(k.replace(/\.(one|other)$/, '') in D));
    expect(missing).toEqual([]);
  });
  it('has no English words (chord names, numbers, emails and links aside)', () => {
    const chord = /^[A-G](#|♭|b)?(m|maj|min|dim|aug|sus|add)?\d*(sus\d|maj\d|add\d)?(\/[A-G])?$/;
    const english = Object.entries(D).flatMap(([k, v]) =>
      (v.replace(/\{c:|\{\w+\}|\S+@\S+|https?:\/\/\S+|\[[^\]]*\]/g, '').match(/[A-Za-z][A-Za-z#♭0-9/]*/g) ?? [])
        .filter((w) => !chord.test(w) && !['I', 'IV', 'V', 'vi', 'e'].includes(w))
        .map((w) => `${k}: ${w}`),
    );
    expect(english).toEqual([]);
  });
});

it('en.json has no Sinhala or Tamil letters', () => {
  const mixed = Object.entries(EN).filter(([, v]) => /[\u0D80-\u0DFF\u0B80-\u0BFF]/.test(v));
  expect(mixed).toEqual([]);
});

describe('t()', () => {
  it('chooses plural forms and falls back to English', async () => {
    expect(t('practice.result', { n: 1 })).toBe('1 change');
    expect(t('practice.result', { n: 3 })).toBe('3 changes');
    await setLocale('si');
    expect(t('nav.songs')).toBe('ගීත');
    await setLocale('ta');
    expect(t('nav.songs')).toBe('பாடல்கள்');
    expect(t('songs.search')).toBe('பாடல்கள் அல்லது பாடகர்களைத் தேடு');
    await setLocale('en');
    expect(locale.value).toBe('en');
  });
});
