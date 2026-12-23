import { t } from '../../i18n';
import { Band } from '../shell/Band';
import { CapoFinder } from './CapoFinder';
import { Changes } from './Changes';
import { EarTrainer } from './EarTrainer';
import { FretQuiz } from './FretQuiz';
import { Metronome } from './Metronome';
import { PracticeLog } from './PracticeLog';
import { StrumTrainer } from './StrumTrainer';
import { Tuner } from './Tuner';

export function Practice() {
  return (
    <section class="view on" id="v-practice">
      <Band colour="var(--sky)" title={t('practice.title')} scene="metronome" lead={<p>{t('practice.lead')}</p>} />
      <div class="wrap">
        <div class="tgrid">
          <Tuner />
          <Metronome />
          <StrumTrainer />
          <Changes />
          <PracticeLog />
        </div>
        <details class="more-tools" id="moreTools">
          <summary>
            <b>{t('practice.moreTools')}</b>
            <span class="mu sm">{t('practice.moreToolsLead')}</span>
          </summary>
          <div class="tgrid">
            <EarTrainer />
            <FretQuiz />
            <CapoFinder />
          </div>
        </details>
      </div>
    </section>
  );
}
