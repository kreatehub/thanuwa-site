import { signal } from '@preact/signals';
import { useEffect } from 'preact/hooks';
import { allSongs, CURATED_COUNT, favSet, findSong, library } from '../../data/library';
import type { Song } from '../../data/types';
import { t, tx } from '../../i18n';
import { persisted } from '../../state/storage';
import { navigate, openAdd } from '../../state/ui';
import { difficultyOf } from '../../theory/difficulty';
import { Mascot } from '../../ui/Sym';
import { Band } from '../shell/Band';
import { Player } from './Player';
import { SongCard } from './SongCard';

const FILTERS = ['all', 'si', 'en', 'beginner', 'chords', 'community', 'fav'] as const;
type Filter = (typeof FILTERS)[number];

export const songFilter = persisted<Filter>('tz-sfilter', 'all');
const query = signal('');
const sort = signal<'pop' | 'new' | 'az'>('pop');

function matches(s: Song, f: Filter): boolean {
  switch (f) {
    case 'all':
      return true;
    case 'si':
    case 'en':
      return s.lang === f;
    case 'beginner':
      return difficultyOf(s.body) === 'beginner';
    case 'chords':
      return s.kind === 'chords';
    case 'community':
      return s.source === 'community';
    case 'fav':
      return favSet.value.has(s.id);
  }
}

export function filteredSongs(): Song[] {
  const q = query.value.trim().toLowerCase();
  const f = FILTERS.includes(songFilter.value) ? songFilter.value : 'all';
  const list = allSongs.value.filter(
    (s) => (!q || (s.title + ' ' + s.artist).toLowerCase().includes(q)) && matches(s, f),
  );
  if (sort.value === 'az') list.sort((a, b) => a.title.localeCompare(b.title));
  else if (sort.value === 'new') list.sort((a, b) => (b.created || 0) - (a.created || 0));
  else list.sort((a, b) => (b.pop || 0) - (a.pop || 0));
  return list;
}

function libraryStatus(): string {
  const st = library.status.value;
  if (st === 'online') return t('songs.db.online', { curated: CURATED_COUNT, community: library.songs.value.length });
  return tx(`songs.db.${st}`);
}

export function Songs({ slug }: { slug?: string }) {
  const songs = filteredSongs();
  const open = slug ? findSong(decodeURIComponent(slug)) : undefined;
  useEffect(() => {
    if (slug && !open && library.status.value !== 'connecting') navigate('/songs', true);
  }, [slug, !!open]);

  return (
    <section class="view on" id="v-songs">
      <Band
        colour="var(--peach)"
        title={t('songs.title')}
        lead={
          <p class="sm" id="dbState" role="status">
            {libraryStatus()}
          </p>
        }
        art={
          <svg class="art" viewBox="0 0 100 100" style="color:#ffc93c" aria-hidden="true">
            <g class="spin">
              <use href="#vinyl" />
            </g>
          </svg>
        }
      />
      <div class="wrap">
        <div class="sbar">
          <input
            id="sQ"
            placeholder={t('songs.search')}
            aria-label={t('songs.search')}
            value={query.value}
            onInput={(e) => (query.value = (e.currentTarget as HTMLInputElement).value)}
          />
          <select
            id="sSort"
            aria-label={t('songs.sort')}
            value={sort.value}
            onInput={(e) => (sort.value = (e.currentTarget as HTMLSelectElement).value as typeof sort.value)}
          >
            <option value="pop">{t('songs.sortPop')}</option>
            <option value="new">{t('songs.sortNew')}</option>
            <option value="az">{t('songs.sortAz')}</option>
          </select>
          <button class="btn p" id="openAdd" onClick={() => openAdd()}>
            {t('songs.add')}
          </button>
        </div>
        <div class="fchips" id="sChips">
          {FILTERS.map((f) => (
            <button
              key={f}
              data-f={f}
              class={f === songFilter.value ? 'on' : ''}
              aria-pressed={f === songFilter.value}
              onClick={() => (songFilter.value = f)}
            >
              {t(`songs.filter.${f}`)}
            </button>
          ))}
        </div>
        <div class="sgrid" id="sGrid">
          {songs.length ? (
            songs.map((s) => <SongCard key={s.id} song={s} />)
          ) : (
            <div class="card" style="grid-column:1/-1;display:flex;gap:14px;align-items:center">
              <Mascot style="width:70px;height:93px;flex:none" aria-hidden="true" />
              <div>
                <h3>{t('songs.emptyTitle')}</h3>
                <span class="mu">{t('songs.emptyText')}</span>
              </div>
            </div>
          )}
        </div>
      </div>
      {open && <Player song={open} />}
    </section>
  );
}
