import { useRef, useState } from 'preact/hooks';
import { LOCALES, locale, setLocale, t, tx } from '../../i18n';
import { resetProgress } from '../../state/progress';
import { ACCENTS, accent, toursEnabled, toursSeen } from '../../state/settings';
import { learnLevel, navigate, openSignIn, settingsOpen, welcomeOpen } from '../../state/ui';
import { toast } from '../../ui/feedback';
import { Modal } from '../../ui/Modal';
import { account, displayName } from '../../state/auth';
import { currentTourName, startTour } from '../tours/tours';

function AccountSection({ close }: { close: () => void }) {
  return (
    <div id="setAccount">
      <h3 style="margin-top:18px">{t('settings.account')}</h3>
      <p class="sm mu" style="margin-top:-4px">
        {account.value ? t('settings.signedInAs', { name: displayName.value }) : t('settings.signedOut')}
      </p>
      <div class="row">
        {account.value ? null : (
          <button
            class="btn s p"
            id="setSignIn"
            onClick={() => {
              close();
              openSignIn({ reason: 'account' });
            }}
          >
            {t('settings.signIn')}
          </button>
        )}
        <button
          class="btn s"
          id="setProfile"
          onClick={() => {
            close();
            navigate('/me');
          }}
        >
          {t('settings.openProfile')}
        </button>
      </div>
    </div>
  );
}
export function Settings() {
  const open = settingsOpen.value;
  const close = () => (settingsOpen.value = false);
  const [confirm, setConfirm] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  return (
    <Modal id="settings" open={open} onClose={close} labelledBy="setTitle" closeOnBackdrop>
      <div style="display:flex;justify-content:space-between;align-items:center">
        <h2 id="setTitle" style="font-size:32px;margin:0">
          {t('settings.title')}
        </h2>
        <button class="hb" aria-label={t('common.close')} onClick={close}>
          ✕
        </button>
      </div>
      <AccountSection close={close} />
      <div id="setLang">
        <h3 style="margin-top:18px">{t('settings.language')}</h3>
        <div class="row" role="radiogroup" aria-label={t('settings.language')}>
          {LOCALES.map((l) => (
            <button
              key={l}
              type="button"
              class={`btn s${locale.value === l ? ' p' : ''}`}
              data-lang={l}
              role="radio"
              aria-checked={locale.value === l}
              onClick={() => void setLocale(l)}
            >
              {tx(`lang.${l}`)}
            </button>
          ))}
        </div>
      </div>
      <h3 style="margin-top:18px">{t('settings.theme')}</h3>
      <div class="sw" id="swatches" role="radiogroup" aria-label={t('settings.theme')}>
        {ACCENTS.map((a) => {
          const name = tx(`settings.themeName.${a.id}`);
          return (
            <div key={a.id}>
              <button
                data-ac={a.id}
                class={a.id === accent.value ? 'on' : ''}
                style={{ background: a.colour }}
                role="radio"
                aria-checked={a.id === accent.value}
                aria-label={t('settings.themeLabel', { name })}
                onClick={() => {
                  accent.value = a.id;
                  toast(t('settings.themeToast', { name }));
                }}
              />
              <span aria-hidden="true">{name}</span>
            </div>
          );
        })}
      </div>
      <p class="sm mu" style="margin-top:-8px">
        {t('settings.followDevice')}
      </p>
      <h3>{t('settings.tours')}</h3>
      <label class="row" style="font-weight:800">
        <input
          type="checkbox"
          id="setTours"
          style="min-height:0;width:24px;height:24px;accent-color:var(--a);box-shadow:none"
          checked={toursEnabled.value}
          onChange={(e) => (toursEnabled.value = (e.currentTarget as HTMLInputElement).checked)}
        />{' '}
        {t('settings.showTours')}
      </label>
      <div class="row">
        <button
          class="btn s"
          id="setReplay"
          onClick={() => {
            close();
            setTimeout(() => startTour(currentTourName(), true), 250);
          }}
        >
          {t('settings.replay')}
        </button>
        <button
          class="btn s"
          id="setResetT"
          onClick={() => {
            toursSeen.value = {};
            toursEnabled.value = true;
            toast(t('settings.toursReset'));
          }}
        >
          {t('settings.resetTours')}
        </button>
      </div>
      <h3 style="margin-top:14px">{t('settings.journey')}</h3>
      <div class="row">
        <button
          class="btn s"
          id="setOnb"
          onClick={() => {
            close();
            welcomeOpen.value = true;
          }}
        >
          {t('settings.redo')}
        </button>
        <button
          class="btn s"
          id="setReset"
          onClick={() => {
            if (!confirm) {
              setConfirm(true);
              timer.current = setTimeout(() => setConfirm(false), 3000);
              return;
            }
            clearTimeout(timer.current);
            setConfirm(false);
            resetProgress();
            learnLevel.value = null;
            close();
            toast(t('settings.resetDone'));
          }}
        >
          {confirm ? t('settings.resetConfirm') : t('settings.reset')}
        </button>
      </div>
    </Modal>
  );
}
