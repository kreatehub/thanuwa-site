import { useEffect, useRef, useState } from 'preact/hooks';
import { t } from '../../i18n';
import { account, authReady, displayName, signOut } from '../../state/auth';
import { navigate, openSignIn } from '../../state/ui';
import { toast } from '../../ui/feedback';

/**
 * Top-right account control on every page: "Sign in" when signed out; when signed in, the
 * person's initial and name, opening a menu with their profile and "Sign out".
 */
export function AccountMenu() {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => !wrap.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      wrap.current?.querySelector<HTMLElement>('#acctBtn')?.focus();
    };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    wrap.current?.querySelector<HTMLElement>('[role=menuitem]')?.focus();
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  if (!authReady.value) return <span class="acct-slot" aria-hidden="true" />;
  const a = account.value;
  if (!a)
    return (
      <button
        class="btn s p acct-in"
        id="acctBtn"
        aria-label={t('header.signIn')}
        onClick={() => openSignIn({ reason: 'account' })}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21a8 8 0 0 1 16 0" stroke-linecap="round" />
        </svg>
        <span class="acct-label">{t('header.signIn')}</span>
      </button>
    );

  const name = displayName.value || '?';
  return (
    <div class="acct" ref={wrap}>
      <button
        class="hb me acct-me"
        id="acctBtn"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t('header.account', { name })}
        onClick={() => setOpen(!open)}
      >
        <span class="ini" aria-hidden="true">
          {name.slice(0, 1).toUpperCase()}
        </span>
        <span class="acct-label" aria-hidden="true">
          {t('header.hi', { name: name.split(' ')[0]! })}
        </span>
      </button>
      {open && (
        <div class="acct-menu" role="menu" id="acctMenu">
          <p class="acct-who" role="none">
            <b>{name}</b>
            <span>{a.email ?? a.phone}</span>
          </p>
          <button
            role="menuitem"
            id="acctProfile"
            onClick={() => {
              setOpen(false);
              navigate('/me');
            }}
          >
            {t('header.profile')}
          </button>
          <button
            role="menuitem"
            id="acctOut"
            onClick={async () => {
              setOpen(false);
              await signOut();
              toast(t('header.signedOut'));
            }}
          >
            {t('header.signOut')}
          </button>
        </div>
      )}
    </div>
  );
}
