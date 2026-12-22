import { track } from '../observability';
import { computed } from '@preact/signals';
import { LEVELS, type Level } from '../content/levels';
import { t, tx } from '../i18n';
import { confetti, toast } from '../ui/feedback';
import { dayKey, today } from './dates';
import { persisted, store } from './storage';

export type Goal = 'si' | 'en' | 'both' | 'fingerstyle';
export interface Profile {
  lvl: number;
  goal: Goal;
  mins: 10 | 20 | 30;
}
export interface ChangeScore {
  d: string;
  n: number;
}

// Same tz- keys as the prototype.
export const xp = persisted<number>('tz-xp', 0);
export const doneList = persisted<string[]>('tz-done', []);
export const badgeList = persisted<string[]>('tz-badges', []);
export const practiceLog = persisted<Record<string, number>>('tz-log', {});
export const changeScores = persisted<Record<string, ChangeScore[]>>('tz-changes', {});
export const todayPlan = persisted<{ d?: string; done?: number[] }>('tz-today', {});
export const earBest = persisted<number>('tz-earbest', 0);
export const sharedCount = persisted<number>('tz-shared', 0);
export const profile = persisted<Profile | null>('tz-prof', null);

export const done = computed(() => new Set(doneList.value));

export type XpReason = 'lesson' | 'song' | 'share' | 'changes' | 'ear' | 'fretboard' | 'log' | 'plan';

export function addXP(n: number, why: XpReason): void {
  xp.value += n;
  toast(t('xp.toast', { n, why: tx(`xp.why.${why}`) }));
  track('xp', { why });
  checkBadges();
}

export function toggleLesson(id: string): void {
  const d = new Set(doneList.value);
  if (d.has(id)) d.delete(id);
  else {
    d.add(id);
    doneList.value = [...d];
    addXP(20, 'lesson');
    return;
  }
  doneList.value = [...d];
  checkBadges();
}

/** The first level with an unfinished lesson. */
export function currentLevel(): Level {
  const d = done.value;
  for (const lv of LEVELS) if (lv.lessons.some((l) => !d.has(l.id))) return lv;
  return LEVELS[5]!;
}

/** Consecutive practice days ending today (or yesterday, if nothing is logged yet today). */
export function streak(): number {
  const log = practiceLog.value;
  let n = 0;
  const d = new Date();
  if (!log[today()]) d.setDate(d.getDate() - 1);
  while (log[dayKey(d)]) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

export function bestChanges(): number {
  let best = 0;
  for (const list of Object.values(changeScores.value)) for (const x of list) best = Math.max(best, x.n);
  return best;
}

export function logMinutes(m: number): void {
  const log = { ...practiceLog.value };
  log[today()] = (log[today()] || 0) + m;
  practiceLog.value = log;
  checkBadges();
}

export const BADGES: { id: string; earned: () => boolean }[] = [
  { id: 'first', earned: () => done.value.size >= 1 },
  { id: 'week', earned: () => streak() >= 7 },
  { id: 'thirty', earned: () => bestChanges() >= 30 },
  { id: 'fchord', earned: () => done.value.has('3a') },
  { id: 'ear', earned: () => earBest.value >= 10 },
  { id: 'share', earned: () => sharedCount.value >= 1 },
  { id: 'lvl1', earned: () => LEVELS[1]!.lessons.every((l) => done.value.has(l.id)) },
  { id: 'xp500', earned: () => xp.value >= 500 },
];

export function checkBadges(): void {
  const have = new Set(badgeList.value);
  let changed = false;
  for (const b of BADGES) {
    if (!have.has(b.id) && b.earned()) {
      have.add(b.id);
      changed = true;
      setTimeout(() => {
        toast(t('xp.badge', { name: tx(`badges.${b.id}`) }));
        confetti();
      }, 600);
    }
  }
  if (changed) badgeList.value = [...have];
}

/** "Reset my progress" in Settings: the same keys the prototype cleared. */
export function resetProgress(): void {
  for (const k of ['tz-done', 'tz-xp', 'tz-badges', 'tz-log', 'tz-changes', 'tz-today', 'tz-earbest'])
    store.set(k, null);
  xp.value = 0;
  doneList.value = [];
  badgeList.value = [];
  practiceLog.value = {};
  changeScores.value = {};
  todayPlan.value = {};
  earBest.value = 0;
}
