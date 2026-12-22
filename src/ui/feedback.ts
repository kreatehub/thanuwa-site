import { signal } from '@preact/signals';

export const reducedMotion = (): boolean =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export interface ToastItem {
  id: number;
  text: string;
}
export const toasts = signal<ToastItem[]>([]);
let nextId = 0;

/** Shows a short message for 2.2 seconds. */
export function toast(text: string): void {
  const item = { id: nextId++, text };
  toasts.value = [...toasts.value, item];
  setTimeout(() => (toasts.value = toasts.value.filter((x) => x !== item)), 2200);
}

const COLOURS = ['#ffc93c', '#ff6b57', '#19c3a6', '#ff7eb6', '#4da8ff'];

/** A burst of 36 paper pieces. Skipped when the user prefers reduced motion. */
export function confetti(): void {
  if (reducedMotion()) return;
  for (let i = 0; i < 36; i++) {
    const c = document.createElement('i');
    c.className = 'conf';
    c.setAttribute('aria-hidden', 'true');
    c.style.left = innerWidth / 2 + 'px';
    c.style.top = innerHeight * 0.6 + 'px';
    c.style.background = COLOURS[i % COLOURS.length]!;
    c.style.setProperty('--x', Math.random() * 600 - 300 + 'px');
    c.style.setProperty('--y', -Math.random() * 420 - 80 + 'px');
    document.body.appendChild(c);
    setTimeout(() => c.remove(), 1500);
  }
}
