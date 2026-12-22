import { signal, type Signal } from '@preact/signals';

/** JSON localStorage that never throws (private mode, full storage, bad JSON). Same semantics as the prototype. */
export const store = {
  get<T>(key: string, fallback: T): T {
    try {
      const raw = localStorage.getItem(key);
      const v = raw === null ? null : (JSON.parse(raw) as T | null);
      return v ?? fallback;
    } catch {
      return fallback;
    }
  },
  set(key: string, value: unknown): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* storage unavailable */
    }
  },
};

/**
 * A signal backed by a `tz-` localStorage key. The default is not written until the value changes,
 * so "key missing" still means "never set" (onboarding relies on that for tz-prof).
 */
export function persisted<T>(key: string, fallback: T): Signal<T> {
  const s = signal<T>(store.get(key, fallback));
  let first = true;
  s.subscribe((v) => {
    if (first) {
      first = false;
      return;
    }
    store.set(key, v);
  });
  return s;
}
