/**
 * Privacy-friendly analytics (Umami: no cookies, no personal data) and error reports (Sentry: no
 * personal data, no session replay). Both are off unless their variables are set at build time,
 * and both load after the page is idle so they never slow down the first paint.
 */
const env = import.meta.env;
export const analyticsOn = !!(env.VITE_UMAMI_SRC && env.VITE_UMAMI_WEBSITE_ID);
export const errorReportsOn = !!env.VITE_SENTRY_DSN;

type Umami = { track: (event: string, data?: Record<string, string | number>) => void };
declare global {
  interface Window {
    umami?: Umami;
  }
}

/** Counts an event, such as a finished lesson. Never include names, emails or free text. */
export function track(event: string, data?: Record<string, string | number>): void {
  if (analyticsOn) window.umami?.track(event, data);
}

const idle = (fn: () => void) =>
  'requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 4000 }) : setTimeout(fn, 1500);

function loadUmami() {
  const s = document.createElement('script');
  s.defer = true;
  s.src = env.VITE_UMAMI_SRC!;
  s.dataset.websiteId = env.VITE_UMAMI_WEBSITE_ID!;
  s.dataset.doNotTrack = 'true'; // respect the browser's Do Not Track setting
  s.dataset.excludeSearch = 'true'; // search words stay private
  document.head.appendChild(s);
}

/** Strips anything that could identify a person before an error report leaves the device. */
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/g;
const PHONE = /\+?\d[\d\s-]{7,}\d/g;
export const scrub = (s: string): string => s.replace(EMAIL, '[email]').replace(PHONE, '[phone]');

async function loadSentry(early: unknown[]) {
  const Sentry = await import('@sentry/browser');
  Sentry.init({
    dsn: env.VITE_SENTRY_DSN,
    release: env.VITE_RELEASE || undefined,
    environment: env.MODE,
    // Collect nothing about the person: no user fields, cookies, headers, bodies or query strings.
    dataCollection: { userInfo: false, cookies: false, httpHeaders: false, httpBodies: [], urlQueryParams: false },
    tracesSampleRate: 0,
    sampleRate: 1,
    integrations: (all) => all.filter((i) => i.name !== 'Breadcrumbs'),
    beforeSend(event) {
      delete event.user;
      if (event.request) {
        delete event.request.cookies;
        delete event.request.headers;
        if (event.request.url) event.request.url = event.request.url.split('?')[0];
      }
      for (const ex of event.exception?.values ?? []) if (ex.value) ex.value = scrub(ex.value);
      if (event.message) event.message = scrub(event.message);
      return event;
    },
  });
  early.forEach((e) => Sentry.captureException(e));
}

export function startObservability(): void {
  if (typeof window === 'undefined' || navigator.webdriver) return;
  const early: unknown[] = [];
  const keep = (e: ErrorEvent | PromiseRejectionEvent) => early.push('reason' in e ? e.reason : e.error);
  if (errorReportsOn) {
    addEventListener('error', keep);
    addEventListener('unhandledrejection', keep);
  }
  idle(() => {
    if (analyticsOn) loadUmami();
    if (errorReportsOn)
      void loadSentry(early).finally(() => {
        removeEventListener('error', keep);
        removeEventListener('unhandledrejection', keep);
      });
  });
}
