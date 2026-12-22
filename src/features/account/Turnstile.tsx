import { useEffect, useRef } from 'preact/hooks';

const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY;
/** Cloudflare Turnstile protects sign-in codes from abuse when a site key is configured. */
export const captchaEnabled = !!SITE_KEY;

interface TurnstileApi {
  render(el: HTMLElement, opts: Record<string, unknown>): string;
  remove(id: string): void;
}
declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let loading: Promise<void> | null = null;
function load(): Promise<void> {
  loading ??= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    s.async = true;
    s.onload = () => resolve();
    s.onerror = reject;
    document.head.append(s);
  });
  return loading;
}

export function Turnstile({ onToken }: { onToken: (token: string | undefined) => void }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!SITE_KEY) return;
    let id: string | undefined;
    let gone = false;
    void load().then(() => {
      if (gone || !box.current || !window.turnstile) return;
      id = window.turnstile.render(box.current, {
        sitekey: SITE_KEY,
        callback: (tok: string) => onToken(tok),
        'expired-callback': () => onToken(undefined),
        'error-callback': () => onToken(undefined),
      });
    });
    return () => {
      gone = true;
      if (id) window.turnstile?.remove(id);
    };
  }, []);
  return <div ref={box} style="margin:8px 0" />;
}
