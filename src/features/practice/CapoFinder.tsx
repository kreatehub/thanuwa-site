import { signal } from '@preact/signals';
import { t } from '../../i18n';
import { capoFind, capoTable } from '../../theory/capo';
import { isChord } from '../../theory/chord-name';
import { ChordDiagram } from '../../ui/ChordDiagram';
import { Playable } from '../../ui/Playable';

const input = signal('Ebm C# B C#');

export function CapoFinder() {
  const chords = input.value.split(/[\s,|]+/).filter(isChord);
  const best = chords.length ? capoFind(chords) : null;
  return (
    <div class="card" id="tCapo">
      <h3>{t('practice.capo')}</h3>
      <p class="mu sm">{t('practice.capoLead')}</p>
      <input
        id="cfIn"
        style="width:100%"
        aria-label={t('practice.capo')}
        value={input.value}
        onInput={(e) => (input.value = (e.currentTarget as HTMLInputElement).value)}
      />
      <div id="cfOut" aria-live="polite">
        {!best ? (
          <p class="mu sm">{t('practice.capoEmpty')}</p>
        ) : (
          <>
            <p style="margin:10px 0 6px">
              <b>{best.capo ? t('common.capo', { n: best.capo }) : t('practice.capoNone')}</b>
              {t('practice.capoPlay')}
              <b style="color:var(--at)">{best.chords.join(' ')}</b>
            </p>
            {capoTable(chords).map((r) => (
              <div key={r.capo} class="hbar">
                <span>{t('common.capo', { n: r.capo })}</span>
                <div>
                  <i style={`width:${(r.easy / chords.length) * 100}%;${r.capo === best.capo ? '' : 'opacity:.35'}`} />
                </div>
                <b>
                  {r.easy}/{chords.length}
                </b>
              </div>
            ))}
            <div class="strip">
              {best.chords.map((c, i) => (
                <Playable key={i} chord={c}>
                  <ChordDiagram name={c} />
                </Playable>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
