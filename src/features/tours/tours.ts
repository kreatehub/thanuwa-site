import { signal } from '@preact/signals';
import { TOURS } from '../../content/tours';
import { tx, hasMsg } from '../../i18n';
import { backendConfigured } from '../../data/supabase';
import { toursEnabled, toursSeen } from '../../state/settings';
import { addPanel, viewOf, welcomeOpen } from '../../state/ui';

export interface TourStep {
  el: Element;
  title: string;
  text: string;
}
export const activeTour = signal<{ name: string; steps: TourStep[]; i: number } | null>(null);

const visible = (el: Element | null): el is Element => {
  if (!el) return false;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
};

/** Starts a page's walkthrough. Without `force`, only the first time and only if tours are on. */
export function startTour(name: string, force = false): void {
  const selectors = TOURS[name];
  if (activeTour.value || !selectors) return;
  if (!force && (toursSeen.value[name] || !toursEnabled.value)) return;
  if (welcomeOpen.value) return;
  const steps = selectors
    .map((sel, i) => ({
      el: document.querySelector(sel),
      title: tx(`tours.${name}.${i}.title`),
      // With a shared library, contributions are reviewed first; the tour says so.
      text:
        backendConfigured && hasMsg(`tours.${name}.${i}.textModerated`)
          ? tx(`tours.${name}.${i}.textModerated`)
          : tx(`tours.${name}.${i}.text`),
    }))
    .filter((s): s is TourStep => visible(s.el));
  if (!steps.length) return;
  activeTour.value = { name, steps, i: 0 };
  document.body.classList.add('touring');
}

export function endTour(): void {
  const cur = activeTour.value;
  if (!cur) return;
  activeTour.value = null;
  document.body.classList.remove('touring');
  toursSeen.value = { ...toursSeen.value, [cur.name]: 1 };
}

export const stepTour = (delta: number) => {
  const cur = activeTour.value;
  if (cur) activeTour.value = { ...cur, i: Math.max(0, Math.min(cur.steps.length - 1, cur.i + delta)) };
};

/** The tour for whatever is on screen: the add-song panel, the player, or the page. */
export function currentTourName(): string {
  if (addPanel.value.open) return 'add';
  if (/^\/songs\/[^/]+/.test(location.pathname)) return 'player';
  return viewOf(location.pathname);
}
export const replayCurrentTour = () => startTour(currentTourName(), true);
