import { href } from '../../base';
import { backendConfigured } from '../../data/supabase';
import { locale, t, tx } from '../../i18n';
import { Mascot } from '../../ui/Sym';

const LINKS = [
  ['fender', 'https://www.musicradar.com/news/90-of-beginner-guitar-players-give-up-within-a-year-says-fender'],
  [
    'fender2',
    'https://www.fender.com/articles/songs/new-research-shows-mental-physical-and-emotional-benefits-of-playing-music',
  ],
  ['gw', 'https://www.guitarworld.com/features/5-hurdles-every-beginner-guitar-player-faces-and-how-to-avoid-them'],
  ['compare', 'https://www.hooktheory.com/blog/chordify-alternatives/'],
  ['chordpro', 'https://chordpro.org/'],
] as const;

export function Footer() {
  return (
    <footer>
      <div class="wrap">
        <Mascot aria-hidden="true" />
        <div>
          <p style="margin-top:0">
            <b style="font-family:'Lilita One';font-weight:400;font-size:22px;color:#fff">
              {locale.value === 'en' ? 'thanuwa.lk' : t('brand.name')}
            </b>
            {t('footer.tagline')}
          </p>
          <p>
            {t('footer.research')}
            {LINKS.map(([k, href], i) => (
              <>
                {i > 0 && ' · '}
                <a href={href}>{t(`footer.links.${k}`)}</a>
              </>
            ))}
          </p>
          <nav id="footLinks" aria-label={t('footer.navLabel')}>
            {(['community', 'about', 'faq', 'contact', 'privacy', 'terms'] as const).map((k) => (
              <a key={k} href={href(`/${k}`)}>
                {tx(`footer.nav.${k}`)}
              </a>
            ))}
          </nav>
          <p style="margin-bottom:0">
            {t('footer.note')}
            {backendConfigured && <> {t('footer.takedown')}</>}
          </p>
        </div>
      </div>
    </footer>
  );
}
