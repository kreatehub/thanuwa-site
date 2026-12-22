import { signal } from '@preact/signals';
import type { LangId } from '../data/types';
import { appPath, href } from '../base';

export const VIEWS = ['home', 'learn', 'songs', 'chords', 'practice', 'community'] as const;
export type View = (typeof VIEWS)[number];
/** The short main menu for beginners. Chords is reached from Learn; Community from the footer. */
export const NAV = ['home', 'learn', 'songs', 'practice'] as const satisfies readonly View[];

/** Real URL of a page (includes the base path). */
export const pathFor = (v: View) => href(v === 'home' ? '/' : `/${v}`);
/** Pages that aren't in the main navigation. */
export const EXTRA_PAGES = ['me', 'admin', 'privacy', 'about', 'faq', 'contact', 'terms', 'tuning'] as const;
export type Page = View | (typeof EXTRA_PAGES)[number];
export const viewOf = (path: string): Page => {
  const seg = appPath(path).split('/')[1] || 'home';
  return ([...VIEWS, ...EXTRA_PAGES] as readonly string[]).includes(seg) ? (seg as Page) : 'home';
};

/** Set by <RouteBridge> so non-component code can navigate through the router. */
let routeFn: ((url: string, replace?: boolean) => void) | null = null;
export const setRouteFn = (fn: typeof routeFn) => (routeFn = fn);
/** Navigates to an app path such as /songs. */
export function navigate(path: string, replace = false) {
  const url = href(path);
  if (routeFn) routeFn(url, replace);
  else location.assign(url);
}

/**
 * Why the URL last changed. The router scrolls to the top on every push; overlays (the song
 * player) and back/forward should keep or restore the scroll position instead.
 */
let navIntent: 'push' | 'pop' | 'overlay' = 'push';
if (typeof addEventListener === 'function')
  addEventListener('popstate', () => {
    if (navIntent !== 'overlay') navIntent = 'pop';
  });
export const peekNavIntent = () => navIntent;
export const resetNavIntent = (): void => {
  navIntent = 'push';
};

/** Changes the URL without the router's scroll-to-top (it treats it like a back/forward move). */
function softNavigate(url: string) {
  navIntent = 'overlay';
  history.pushState(null, '', url);
  dispatchEvent(new PopStateEvent('popstate'));
}

/** Where the song player was opened from, so closing it goes back there. */
let playerReturn: string | null = null;
export function openSong(slug: string) {
  playerReturn = location.pathname + location.search;
  softNavigate(href(`/songs/${encodeURIComponent(slug)}`));
}
export function closeSong() {
  if (playerReturn !== null) {
    playerReturn = null;
    history.back();
  } else navigate('/songs', true);
}

export interface AddPrefill {
  title?: string;
  artist?: string;
  lang?: LangId;
}
/** The "Add a song" panel can be opened from Home, Songs and Community. */
export const addPanel = signal<{ open: boolean; prefill?: AddPrefill }>({ open: false });
export const openAdd = (prefill?: AddPrefill) => (addPanel.value = { open: true, prefill });
export const closeAdd = () => (addPanel.value = { open: false });

/** Level shown on the Learn page; null = the learner's current level. */
export const learnLevel = signal<number | null>(null);

export const settingsOpen = signal(false);
export const welcomeOpen = signal(false);

/** Why the sign-in sheet opened; picks its heading. */
export type SignInReason = 'share' | 'class' | 'request' | 'like' | 'vote' | 'report' | 'account';
export interface SignInRequest {
  open: boolean;
  reason?: SignInReason;
  /** Runs after a successful sign-in (e.g. finish publishing). */
  onDone?: () => void;
  /** Offered as "Save on this device only". */
  onSkip?: () => void;
}
export const signIn = signal<SignInRequest>({ open: false });
export const openSignIn = (req: Omit<SignInRequest, 'open'> = {}) => (signIn.value = { open: true, ...req });
export const closeSignIn = () => (signIn.value = { open: false });
