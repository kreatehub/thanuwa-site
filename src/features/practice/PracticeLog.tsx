import { t, tx } from '../../i18n';
import { addXP, logMinutes, practiceLog, streak } from '../../state/progress';
import { dayKey } from '../../state/dates';

export function PracticeLog() {
  const log = practiceLog.value;
  const rows: [string, number][] = [];
  const d = new Date();
  d.setDate(d.getDate() - 6);
  let week = 0;
  for (let i = 0; i < 7; i++) {
    const v = log[dayKey(d)] || 0;
    week += v;
    rows.push([tx(`days.${d.getDay()}`), v]);
    d.setDate(d.getDate() + 1);
  }
  const max = Math.max(30, ...rows.map((r) => r[1]));
  return (
    <div class="card" id="tLog">
      <h3>{t('practice.log')}</h3>
      <div class="stats" style="margin-top:0">
        <div class="stat">
          <b id="streak">{streak()}</b>
          <span>{t('practice.streak')}</span>
        </div>
        <div class="stat">
          <b id="wkMin">{week}</b>
          <span>{t('practice.week')}</span>
        </div>
      </div>
      <div class="row">
        <span class="sm mu">{t('practice.logToday')}</span>
        {[10, 20, 30].map((m) => (
          <button
            key={m}
            class="btn s"
            data-m={m}
            onClick={() => {
              logMinutes(m);
              addXP(m, 'log');
            }}
          >
            +{m}
          </button>
        ))}
      </div>
      <div id="logBars">
        {rows.map(([k, v], i) => (
          <div key={i} class="hbar">
            <span>{k}</span>
            <div>
              <i style={{ width: `${(v / max) * 100}%` }} />
            </div>
            <b>{v || ''}</b>
          </div>
        ))}
      </div>
    </div>
  );
}
