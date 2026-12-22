import { tx } from '../../i18n';
import { analyticsOn, errorReportsOn } from '../../observability';
import { Band } from '../shell/Band';

const SECTIONS = ['device', 'account', 'mic', 'analytics', 'errors', 'rights'] as const;

/** What Thanuwa keeps, where, and why. Sections for switched-off services are left out. */
export function Privacy() {
  const shown = SECTIONS.filter((s) => (s !== 'analytics' || analyticsOn) && (s !== 'errors' || errorReportsOn));
  return (
    <section class="view on" id="v-privacy">
      <Band
        colour="var(--mint)"
        title={tx('privacy.title')}
        lead={<p>{tx('privacy.lead')}</p>}
        art={
          <svg class="art bob" viewBox="0 0 210 280" aria-hidden="true">
            <use href="#mascot" />
          </svg>
        }
      />
      <div class="wrap">
        {shown.map((s) => (
          <div class="card" key={s} id={`pv-${s}`} style="margin-bottom:16px">
            <h3>{tx(`privacy.${s}.title`)}</h3>
            <p>{tx(`privacy.${s}.text`)}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
