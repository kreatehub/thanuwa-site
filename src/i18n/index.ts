import { signal } from '@preact/signals';
import en from './en.json';

type Dict = typeof en;
/** A message with plural forms: { "one": "…", "other": "…" } (Intl.PluralRules categories). */
type Plural = { other: string };
type Leaves<T, P extends string = ''> = T extends string | Plural
  ? P
  : { [K in keyof T & string]: Leaves<T[K], P extends '' ? K : `${P}.${K}`> }[keyof T & string];

/** Every valid message key, checked at compile time against en.json. */
export type MsgKey = Leaves<Dict>;
export type Vars = Record<string, string | number>;

export const LOCALES = ['en', 'si', 'ta'] as const;
export type Locale = (typeof LOCALES)[number];

/** Sinhala and Tamil load on demand; until they arrive (or for a missing string) English is used. */
const LOADERS: Record<Exclude<Locale, 'en'>, () => Promise<{ default: unknown }>> = {
  si: () => import('./si.json'),
  ta: () => import('./ta.json'),
};
/** Language names written in that language, available before its strings load. */
const NATIVE_NAMES: Partial<Record<Locale, unknown>> = { si: { lang: { si: 'සිංහල' } }, ta: { lang: { ta: 'தமிழ்' } } };
const dicts = signal<Partial<Record<Locale, unknown>>>({ en });

const KEY = 'tz-lang';
const stored = (): Locale => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as unknown;
    return (LOCALES as readonly unknown[]).includes(v) ? (v as Locale) : 'en';
  } catch {
    return 'en';
  }
};
export const locale = signal<Locale>(typeof localStorage === 'undefined' ? 'en' : stored());

/** Switches the interface language, remembers it, and loads its strings. */
export async function setLocale(l: Locale): Promise<void> {
  locale.value = l;
  try {
    localStorage.setItem(KEY, JSON.stringify(l));
  } catch {
    /* private mode: the choice lasts for this visit */
  }
  if (typeof document !== 'undefined') document.documentElement.lang = l;
  if (l !== 'en' && !dicts.value[l]) {
    const mod = await LOADERS[l]();
    dicts.value = { ...dicts.value, [l]: mod.default };
  }
}
if (typeof document !== 'undefined' && locale.value !== 'en') void setLocale(locale.value);

function lookup(dict: unknown, key: string, n: unknown): string | undefined {
  let cur: unknown = dict;
  for (const part of key.split('.')) {
    if (cur && typeof cur === 'object' && part in cur) cur = (cur as Record<string, unknown>)[part];
    else return undefined;
  }
  if (cur && typeof cur === 'object' && 'other' in cur) {
    const forms = cur as Record<string, string>;
    const cat = typeof n === 'number' ? new Intl.PluralRules(locale.value).select(n) : 'other';
    return forms[cat] ?? forms.other;
  }
  return typeof cur === 'string' && cur !== '' ? cur : undefined;
}

const fill = (s: string, vars?: Vars) =>
  vars ? s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : s;

/** Translates a key, falling back to English. Reading it inside a component re-renders on locale change. */
export function t(key: MsgKey, vars?: Vars): string {
  return tx(key, vars);
}

/** Like t() for keys built at runtime, such as `lessons.${id}.title`. */
export function tx(key: string, vars?: Vars, inLocale: Locale = locale.value): string {
  const n = vars?.n;
  const s =
    (inLocale === 'en' ? undefined : lookup(NATIVE_NAMES[inLocale] ?? dicts.value[inLocale], key, n)) ??
    lookup(dicts.value[inLocale], key, n) ??
    lookup(en, key, n);
  if (s === undefined) {
    if (import.meta.env.DEV) console.warn(`Missing message: ${key}`);
    return key;
  }
  return fill(s, vars);
}

export const hasMsg = (key: string): boolean => lookup(en, key, 1) !== undefined;
