import { effect } from '@preact/signals';
import { favourites } from '../data/library';
import { getClient } from '../data/supabase';
import type { Json } from '../data/database.types';
import { account, onAccountChange } from './auth';
import {
  badgeList,
  changeScores,
  doneList,
  earBest,
  practiceLog,
  profile,
  resetProgress,
  sharedCount,
  todayPlan,
  xp,
  type ChangeScore,
  type Profile,
} from './progress';
import { accent, toursEnabled, toursSeen, type Accent } from './settings';
import { store } from './storage';

/**
 * Keeps the browser's progress (the tz- keys) and the account in step.
 * - First sign-in on a device: both are merged (higher XP wins, lists combined).
 * - After that, changes here are saved within a couple of seconds and replace the account's copy.
 * - On a later visit, the account's copy is loaded unless this device has unsaved changes.
 * - Signing out clears personal progress from the device; it is safe in the account.
 */
interface SyncState {
  uid: string | null;
  dirty: boolean;
}
const SYNC_KEY = 'tz-sync';
const syncState = (): SyncState => store.get<SyncState>(SYNC_KEY, { uid: null, dirty: false });
const setSync = (s: SyncState) => store.set(SYNC_KEY, s);

export type ProgressPayload = {
  xp: number;
  badges: string[];
  earBest: number;
  sharedCount: number;
  onboarding: Profile | null;
  settings: { accent: Accent; tours: boolean; seen: Record<string, number> };
  todayPlan: { d?: string; done?: number[] };
  done: string[];
  log: Record<string, number>;
  changes: Record<string, ChangeScore[]>;
  favourites: string[];
};

export function snapshot(): ProgressPayload {
  return {
    xp: xp.value,
    badges: badgeList.value,
    earBest: earBest.value,
    sharedCount: sharedCount.value,
    onboarding: profile.value,
    settings: { accent: accent.value, tours: toursEnabled.value, seen: toursSeen.value },
    todayPlan: todayPlan.value,
    done: doneList.value,
    log: practiceLog.value,
    changes: changeScores.value,
    favourites: favourites.value,
  };
}

let applying = false;
export function applySnapshot(p: Partial<ProgressPayload>, localOnlyFavourites: string[] = []): void {
  applying = true;
  try {
    if (typeof p.xp === 'number') xp.value = p.xp;
    if (p.badges) badgeList.value = p.badges;
    if (typeof p.earBest === 'number') earBest.value = p.earBest;
    if (typeof p.sharedCount === 'number') sharedCount.value = p.sharedCount;
    if (p.onboarding) profile.value = p.onboarding;
    if (p.todayPlan) todayPlan.value = p.todayPlan;
    if (p.done) doneList.value = p.done;
    if (p.log) practiceLog.value = p.log;
    if (p.changes) changeScores.value = p.changes;
    if (p.favourites) favourites.value = [...new Set([...p.favourites, ...localOnlyFavourites])];
    const s = p.settings as Partial<ProgressPayload['settings']> | undefined;
    if (s?.accent) accent.value = s.accent;
    if (typeof s?.tours === 'boolean') toursEnabled.value = s.tours;
    if (s?.seen) toursSeen.value = s.seen;
  } finally {
    applying = false;
  }
}

/** Favourites the server can't know about: songs saved on this device only. */
const localFavourites = () => favourites.value.filter((id) => id.startsWith('local-'));

async function call(replace: boolean): Promise<boolean> {
  const sb = await getClient();
  const uid = account.value?.id;
  if (!sb || !uid) return false;
  const { data, error } = await sb.rpc('sync_progress', {
    payload: snapshot() as unknown as Json,
    replace,
  });
  if (error || account.value?.id !== uid) return false;
  if (!replace) applySnapshot(data as Partial<ProgressPayload>, localFavourites());
  setSync({ uid, dirty: false });
  return true;
}

async function pull(): Promise<void> {
  const sb = await getClient();
  const uid = account.value?.id;
  if (!sb || !uid) return;
  const { data, error } = await sb.rpc('get_progress');
  if (!error && data && account.value?.id === uid) applySnapshot(data as Partial<ProgressPayload>, localFavourites());
}

let timer: ReturnType<typeof setTimeout> | undefined;
export const SAVE_DELAY = 1500;
function schedulePush() {
  const s = syncState();
  if (!account.value) return;
  setSync({ uid: account.value.id, dirty: true });
  clearTimeout(timer);
  timer = setTimeout(() => void call(true), s.uid === account.value.id ? SAVE_DELAY : 0);
}

/** Saves now (used before signing out). */
export async function flush(): Promise<void> {
  clearTimeout(timer);
  if (account.value && syncState().dirty) await call(true);
}

let started = false;
export function startSync(): void {
  if (started) return;
  started = true;

  onAccountChange((uid) => {
    clearTimeout(timer);
    if (!uid) {
      // Signed out: the progress lives in the account now, so this device forgets it.
      if (syncState().uid) {
        setSync({ uid: null, dirty: false });
        applying = true;
        resetProgress();
        sharedCount.value = 0;
        favourites.value = localFavourites();
        applying = false;
      }
      return;
    }
    const s = syncState();
    if (s.uid !== uid) void call(false);
    else if (s.dirty) void call(true);
    else void pull();
  });

  // Any change to progress while signed in is saved shortly after.
  let first = true;
  effect(() => {
    snapshot(); // subscribe to every value that is synced
    if (first) {
      first = false;
      return;
    }
    if (!applying && account.value && syncState().uid === account.value.id) schedulePush();
  });
}
