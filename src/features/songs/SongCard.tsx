import { t, tx } from '../../i18n';
import { songChords } from '../../chordpro/parse';
import { difficultyOf } from '../../theory/difficulty';
import { favSet } from '../../data/library';
import type { Song } from '../../data/types';
import { openSong } from '../../state/ui';
import { Sym } from '../../ui/Sym';
import { artColour, labelColour } from './colours';
import { songTitle } from './title';

export function SongCard({ song: s }: { song: Song }) {
  const k = s.key || songChords(s.body)[0] || '?';
  return (
    <button class="scard" data-open={s.id} onClick={() => openSong(s.slug)}>
      <div class="art" style={{ background: artColour(k) }}>
        <Sym id="vinyl" viewBox="0 0 100 100" class="vy" style={{ color: labelColour(k) }} aria-hidden="true" />
        <div class="t">
          <span>{tx(`lang.${s.lang}`)}</span>
          {s.capo ? <span>{t('common.capo', { n: s.capo })}</span> : null}
        </div>
        <span class="k">{k}</span>
      </div>
      <div class="b">
        <b translate={false}>
          {favSet.value.has(s.id) ? '★ ' : ''}
          {songTitle(s)}
        </b>
        <span class="mu sm" translate={false}>
          {s.artist}
        </span>
        <div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:8px">
          <span class="chip">{tx(`difficulty.${difficultyOf(s.body)}`)}</span>
          <span class={s.kind === 'community' ? 'chip a' : 'chip'}>{tx(`kind.${s.kind}`)}</span>
          {s.likes ? <span class="chip">♥ {s.likes}</span> : null}
        </div>
      </div>
    </button>
  );
}
