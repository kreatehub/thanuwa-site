import { useState } from 'preact/hooks';
import { LEVELS } from '../../content/levels';
import { t, tx } from '../../i18n';
import { doneList, profile, type Goal, type Profile } from '../../state/progress';
import { learnLevel, viewOf, welcomeOpen } from '../../state/ui';
import { confetti, toast } from '../../ui/feedback';
import { Modal } from '../../ui/Modal';
import { Icon64, Mascot, Sym } from '../../ui/Sym';
import { songFilter } from '../songs/Songs';
import { startTour } from '../tours/tours';

type Step = { key: keyof Profile; options: { value: string | number; icon: preact.ComponentChildren }[] };
const STEPS: Step[] = [
  {
    key: 'lvl',
    options: [0, 1, 2, 3].map((v) => ({ value: v, icon: <Icon64 id={`lv${v}`} /> })),
  },
  {
    key: 'goal',
    options: [
      { value: 'si', icon: 'සිං' },
      { value: 'en', icon: 'EN' },
      { value: 'both', icon: <Sym id="note" viewBox="0 0 44 64" style="color:#ff7eb6" /> },
      { value: 'fingerstyle', icon: <Icon64 id="lv4" /> },
    ],
  },
  { key: 'mins', options: [10, 20, 30].map((v) => ({ value: v, icon: String(v) })) },
];

const defaults = (): Profile => profile.value ?? { lvl: 0, goal: 'both', mins: 20 };

export function Welcome() {
  const open = welcomeOpen.value;
  const [step, setStep] = useState(0);
  const [ans, setAns] = useState<Profile>(defaults);
  const s = STEPS[step]!;
  const close = () => {
    welcomeOpen.value = false;
    setStep(0);
    setTimeout(() => startTour(viewOf(location.pathname)), 300);
  };
  const skip = () => {
    profile.value = ans;
    close();
  };
  const finish = () => {
    profile.value = ans;
    const d = new Set(doneList.value);
    LEVELS.forEach((lv) => {
      if (lv.n < ans.lvl) lv.lessons.forEach((l) => d.add(l.id));
    });
    doneList.value = [...d];
    learnLevel.value = null;
    if (ans.goal === 'si' || ans.goal === 'en') songFilter.value = ans.goal;
    welcomeOpen.value = false;
    setStep(0);
    toast(t('welcome.ready'));
    confetti();
    setTimeout(() => startTour(viewOf(location.pathname)), 500);
  };
  return (
    <Modal id="welcome" boxId="wBox" open={open} labelledBy="wQ" onClose={skip}>
      <div class="prg" aria-hidden="true">
        {STEPS.map((_, i) => (
          <i key={i} class={i <= step ? 'on' : ''} />
        ))}
      </div>
      <div class="whead">
        <Mascot class="bob" aria-hidden="true" />
        <div class="bubble">
          {step === 0 && (
            <>
              <span class="si">{t('welcome.hello')}</span>{' '}
            </>
          )}
          {tx(`welcome.bubble.${step}`)}
        </div>
      </div>
      <h2 id="wQ" style="font-size:30px;margin-top:16px">
        {tx(`welcome.steps.${step}.q`)}
      </h2>
      <div class="ob" role="radiogroup" aria-labelledby="wQ">
        {s.options.map((o) => {
          const on = String(ans[s.key]) === String(o.value);
          return (
            <button
              key={o.value}
              data-v={o.value}
              class={on ? 'on' : ''}
              role="radio"
              aria-checked={on}
              onClick={() => setAns({ ...ans, [s.key]: o.value as never })}
            >
              <span class="e" aria-hidden="true">
                {o.icon}
              </span>
              <span>
                {tx(`welcome.steps.${step}.options.${o.value}.title`)}
                <small>{tx(`welcome.steps.${step}.options.${o.value}.sub`)}</small>
              </span>
            </button>
          );
        })}
      </div>
      <div style="display:flex;justify-content:space-between;gap:8px">
        <button class="btn g s" id="wSkip" onClick={skip}>
          {t('welcome.skip')}
        </button>
        <span style="display:flex;gap:8px">
          {step > 0 && (
            <button class="btn s" id="wBack" onClick={() => setStep(step - 1)}>
              {t('common.back')}
            </button>
          )}
          <button class="btn p s" id="wNext" onClick={() => (step < STEPS.length - 1 ? setStep(step + 1) : finish())}>
            {step === STEPS.length - 1 ? t('welcome.go') : t('welcome.continue')}
          </button>
        </span>
      </div>
    </Modal>
  );
}

export type { Goal };
