import { href } from '../../base';
import { useLocation } from 'preact-iso';
import { locale, t } from '../../i18n';
import { xp } from '../../state/progress';
import { settingsOpen, NAV, pathFor, viewOf, type View } from '../../state/ui';
import { Mascot } from '../../ui/Sym';
import { replayCurrentTour } from '../tours/tours';
import { AccountMenu } from './AccountMenu';

const ICON: Record<View, string> = {
  home: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  learn: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21V5M8 7h7',
  songs: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-3-3 3 3 0 0 1 3 3zM20 16a3 3 0 1 1-3-3 3 3 0 0 1 3 3z',
  chords: 'M5 3h14v18H5zM9 3v18M13 3v18M5 8h14M5 13h14',
  practice: 'M12 22a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 8v5l3 2M10 2h4',
  community:
    'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
};

export function Header() {
  const { path } = useLocation();
  const view = viewOf(path);
  // The chord library lives under Learn in the menu.
  const active = (v: View) => v === view || (v === 'learn' && view === 'chords');
  const link = (v: View) => ({
    href: pathFor(v),
    class: active(v) ? 'on' : undefined,
    'aria-current': v === view ? ('page' as const) : undefined,
  });
  return (
    <>
      <header>
        <div class="wrap">
          <a class="logo" href={href('/')} aria-label={t('header.homeLabel')}>
            <Mascot aria-hidden="true" />
            {locale.value === 'en' ? (
              <>
                thanuwa<small>.lk</small>
              </>
            ) : (
              t('brand.name')
            )}
          </a>
          <nav id="nav" aria-label={t('header.mainNav')}>
            {NAV.map((v) => (
              <a key={v} {...link(v)}>
                {t(`nav.${v}`)}
              </a>
            ))}
          </nav>
          <span class="xpb" id="xpBadge" title={t('header.xp')}>
            ★ <span id="xpN">{xp.value}</span>
          </span>
          <button class="hb" id="tourBtn" aria-label={t('header.tour')} onClick={replayCurrentTour}>
            ?
          </button>
          <button class="hb" id="setBtn" aria-label={t('header.settings')} onClick={() => (settingsOpen.value = true)}>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2.4"
              stroke-linecap="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="3" />
              <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1" />
            </svg>
          </button>
          <AccountMenu />
        </div>
      </header>
      <nav id="tabbar" aria-label={t('header.mainNav')}>
        {NAV.map((v) => (
          <a key={v} {...link(v)}>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d={ICON[v]} />
            </svg>
            {t(`nav.${v}`)}
          </a>
        ))}
      </nav>
    </>
  );
}
