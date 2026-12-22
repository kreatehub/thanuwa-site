import { href } from '../../base';
import { t } from '../../i18n';
import { Mascot } from '../../ui/Sym';
import { Band } from '../shell/Band';

export function NotFound() {
  return (
    <section class="view on info-page" id="v-notfound">
      <Band
        colour="var(--pinkb)"
        title={t('pages.notFound.title')}
        lead={<p>{t('pages.notFound.lead')}</p>}
        art={<Mascot class="art bob" aria-hidden="true" />}
      />
      <div class="wrap">
        <div class="row">
          <a class="btn p" href={href('/')}>
            {t('pages.notFound.home')}
          </a>
          <a class="btn s" href={href('/songs')}>
            {t('pages.notFound.songs')}
          </a>
          <a class="btn s" href={href('/contact')}>
            {t('pages.notFound.contact')}
          </a>
        </div>
      </div>
    </section>
  );
}
