import { t } from '../i18n';
import { updateReady } from '../pwa';
import { toasts } from './feedback';

export function Toasts() {
  const reload = updateReady.value;
  return (
    <div id="toast" role="status" aria-live="polite">
      {toasts.value.map((x) => (
        <div key={x.id}>{x.text}</div>
      ))}
      {reload && (
        <div class="update">
          {t('pwa.updateReady')}{' '}
          <button type="button" class="btn sm" onClick={reload}>
            {t('pwa.reload')}
          </button>
        </div>
      )}
    </div>
  );
}
