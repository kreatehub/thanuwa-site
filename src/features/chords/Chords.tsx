import { signal } from '@preact/signals';
import { CHORD_COLLECTIONS } from '../../content/practice';
import { t, tx } from '../../i18n';
import { EASY_SHAPES, isEasy, shapeFor } from '../../theory/shapes';
import { ChordDiagram } from '../../ui/ChordDiagram';
import { Playable } from '../../ui/Playable';
import { Band } from '../shell/Band';
import { Stage } from '../home/Stage';
import { Namer } from './Namer';

const tab = signal('beginner');
const search = signal('');

function status(c: string) {
  if (!shapeFor(c)) return t('chords.status.unknown');
  if (isEasy(c)) return t('chords.status.open');
  return EASY_SHAPES[c] ? t('chords.status.easy') : t('chords.status.movable');
}

export function Chords() {
  const q = search.value.trim();
  const list = q
    ? q.split(/[\s,]+/).filter(Boolean)
    : (CHORD_COLLECTIONS.find((c) => c.id === tab.value)?.chords ?? []);
  return (
    <section class="view on" id="v-chords">
      <Band colour="var(--lemon)" title={t('chords.title')} scene="fretboard" lead={<p>{t('chords.lead')}</p>} />
      <div class="wrap">
        <Stage />
        <div class="sbar">
          <input
            id="cSearch"
            placeholder={t('chords.search')}
            aria-label={t('chords.search')}
            value={search.value}
            onInput={(e) => (search.value = (e.currentTarget as HTMLInputElement).value)}
          />
        </div>
        <div class="ctabs" id="cTabs">
          {CHORD_COLLECTIONS.map((c) => (
            <button
              key={c.id}
              data-t={c.id}
              class={c.id === tab.value && !q ? 'on' : ''}
              aria-pressed={c.id === tab.value && !q}
              onClick={() => {
                tab.value = c.id;
                search.value = '';
              }}
            >
              {tx(`chords.collections.${c.id}`)}
            </button>
          ))}
        </div>
        <div class="cgrid" id="cGrid">
          {list.map((c, i) => (
            <Playable key={`${c}-${i}`} as="div" class="cbox" chord={c} style={`animation:vin .4s ${i * 25}ms both`}>
              <ChordDiagram name={c} />
              <div class="t">{status(c)}</div>
            </Playable>
          ))}
        </div>
        <details class="more-tools" id="moreChordTools">
          <summary>
            <b>{t('practice.moreTools')}</b>
            <span class="mu sm">{t('chords.moreLead')}</span>
          </summary>
          <Namer />
        </details>
        <div style="height:34px" />
      </div>
    </section>
  );
}
