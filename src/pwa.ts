import { signal } from '@preact/signals';

/** Set when a new version has downloaded; the banner in Toasts.tsx offers to load it. */
export const updateReady = signal<null | (() => void)>(null);

/** Registers the service worker that makes Thanuwa open offline. Browsers under test skip it. */
export async function registerPwa(): Promise<void> {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator) || navigator.webdriver) return;
  const { registerSW } = await import('virtual:pwa-register');
  const update = registerSW({
    onNeedRefresh: () => (updateReady.value = () => void update(true)),
  });
}
