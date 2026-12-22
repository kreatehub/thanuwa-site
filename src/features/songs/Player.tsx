import { signal } from '@preact/signals';
import { useEffect, useRef, useState } from 'preact/hooks';
import { songChords } from '../../chordpro/parse';
import { fileName, toChordPro, toText } from '../../chordpro/export';
import { patternById, PATTERNS } from '../../content/practice';
import { favSet, library, liked, likedSet, markRecent, mySongs, toggleFavourite } from '../../data/library';
import type { Song } from '../../data/types';
import { t, tx } from '../../i18n';
import { addXP } from '../../state/progress';
import { closeSong, openSignIn } from '../../state/ui';
import { ReportButton } from '../moderation/Report';
import { capoFind } from '../../theory/capo';
import { difficultyOf } from '../../theory/difficulty';
import { isEasy } from '../../theory/shapes';
import { transposeChord } from '../../theory/transpose';
import { ChordDiagram } from '../../ui/ChordDiagram';
import { saveText } from '../../ui/download';
import { toast } from '../../ui/feedback';
import { useDialog, useScrollLock } from '../../ui/focus';
import { Playable } from '../../ui/Playable';
import { Sym } from '../../ui/Sym';
import { startTour } from '../tours/tours';
import { artColour, labelColour } from './colours';
import { playAlongOn, setPlayAlongSpeed, startPlayAlong, stopPlayAlong } from './playalong';
import { Sheet } from './Sheet';
import { songTitle } from './title';

/** Sheet text size is remembered across songs for the session, like the prototype. */
const fontSize = signal(17);

export function Player({ song: s }: { song: Song }) {
  const [tr, setTr] = useState(0);
  const [easy, setEasy] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [now, setNow] = useState<{ chord: string; next: string } | null>(null);
  const [beat, setBeat] = useState(-1);
  const wrap = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const playing = playAlongOn.value;

  useDialog(wrap, true, closeSong);
  useScrollLock(true);
  useEffect(() => {
    setTr(0);
    setEasy(false);
    markRecent(s.id);
    if (wrap.current) wrap.current.scrollTop = 0;
    const id = setTimeout(() => startTour('player'), 500);
    return () => {
      clearTimeout(id);
      stopPlayAlong();
    };
  }, [s.id]);

  const chords = songChords(s.body).map((c) => transposeChord(c, tr));
  const cf = capoFind(chords);
  const key = s.key ? transposeChord(s.key, tr) : (chords[0] ?? '');
  const colourKey = s.key || chords[0];
  const pattern = patternById(s.pattern);
  const showCapoTip = !s.capo && cf.capo > 0 && cf.easy > chords.filter(isEasy).length;

  /** Changing key or shapes stops play-along first, as the prototype did. */
  const change = (fn: () => void) => {
    stopPlayAlong();
    setNow(null);
    fn();
  };
  const togglePlay = () => {
    if (playing) {
      stopPlayAlong();
      setNow(null);
      return;
    }
    if (!sheet.current || !wrap.current) return;
    startPlayAlong({
      patternId: s.pattern,
      tempo: s.tempo,
      speed,
      easy,
      view: {
        sheet: sheet.current,
        scroller: wrap.current,
        onChord: (c, next) => setNow({ chord: c, next: next ?? t('player.end') }),
        onBeat: setBeat,
        onEnd: () => {
          setNow(null);
          toast(t('player.toast.finished'));
          addXP(10, 'song');
        },
      },
    });
  };
  const download = async (name: string, text: string) => {
    const r = await saveText(name, text);
    toast(
      r === 'saved'
        ? t('player.toast.saved', { name })
        : r === 'copied'
          ? t('player.toast.clipboard')
          : t('player.toast.noDownload'),
    );
  };
  const like = async (): Promise<void> => {
    if (likedSet.value.has(s.id)) return;
    const r = await library.likeSong(s.id);
    if (r === 'signin') return void openSignIn({ reason: 'like', onDone: () => void like() });
    if (r === 'offline') liked.value = [...liked.value, s.id];
    if (r !== 'ok') toast(t('player.toast.likeRefused'));
  };

  return (
    <div class="panel on" id="player">
      <div class="shade" onClick={closeSong} />
      <div
        class="sheetw"
        id="playerW"
        ref={wrap}
        role="dialog"
        aria-modal="true"
        aria-labelledby="pTitle"
        tabIndex={-1}
      >
        <div class="ph" style={`--c:${artColour(colourKey)}`}>
          <Sym
            id="vinyl"
            viewBox="0 0 100 100"
            class="spin"
            style={`width:48px;height:48px;flex:none;color:${labelColour(colourKey)}`}
            aria-hidden="true"
          />
          <div style="min-width:0" translate={false}>
            <h2 id="pTitle" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#1b1b1f">
              {songTitle(s)}
            </h2>
            <div class="sm" style="color:#1b1b1f;font-weight:800">
              {s.artist}
            </div>
          </div>
          <button class="hb x" aria-label={t('common.close')} onClick={closeSong}>
            ✕
          </button>
        </div>
        <div class="pbody">
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <span class="chip">{tx(`lang.${s.lang}`)}</span>
            <span class="chip">{tx(`difficulty.${difficultyOf(s.body)}`)}</span>
            <span class="chip">{tx(`kind.${s.kind}`)}</span>
            {s.capo ? <span class="chip a">{t('common.capo', { n: s.capo })}</span> : null}
            {s.tempo ? <span class="chip">{t('player.bpm', { n: s.tempo })}</span> : null}
            {pattern ? <span class="chip">{tx(`patterns.${pattern.id}`)}</span> : null}
            {s.by ? <span class="chip">{t('player.by', { name: s.by })}</span> : null}
            {s.status && s.status !== 'approved' ? (
              <span class={`chip st-${s.status}`}>{tx(`status.${s.status}`)}</span>
            ) : null}
          </div>
          {s.mine && s.status && s.status !== 'approved' && (
            <div class="note" role="status">
              {tx(`status.${s.status}Help`)}
              {s.note ? ` ${t('status.note', { note: s.note })}` : ''}
            </div>
          )}
          {s.kind === 'chords' && (
            <div class="note">
              {t('player.chordsOnly')}
              <a
                href={`https://www.youtube.com/results?search_query=${encodeURIComponent(s.title + ' ' + s.artist)}`}
                target="_blank"
                rel="noopener"
              >
                {t('player.youtube')}
              </a>
              {s.lang === 'si' ? t('player.community') : ''}
            </div>
          )}
          {s.vid && /^https:\/\//.test(s.vid) && (
            <a class="btn s" href={s.vid} target="_blank" rel="noopener nofollow ugc">
              {t('player.watch')}
            </a>
          )}
          <div class="tools" id="pTools">
            <span class="seg" id="pKey">
              <button aria-label={t('player.keyDown')} onClick={() => change(() => setTr(tr - 1))}>
                −
              </button>
              <b aria-live="polite">{key}</b>
              <button aria-label={t('player.keyUp')} onClick={() => change(() => setTr(tr + 1))}>
                +
              </button>
            </span>
            <button class="btn s p" id="pPlay" onClick={togglePlay}>
              {playing ? t('player.stop') : t('player.play')}
            </button>
            <select
              aria-label={t('player.speed')}
              style="min-height:38px;padding:4px 10px"
              value={String(speed)}
              onChange={(e) => {
                const v = +(e.currentTarget as HTMLSelectElement).value;
                setSpeed(v);
                setPlayAlongSpeed(v);
              }}
            >
              <option value="0.6">60%</option>
              <option value="0.8">80%</option>
              <option value="1">100%</option>
            </select>
            <button
              class={easy ? 'btn s tg on' : 'btn s tg'}
              aria-pressed={easy}
              onClick={() => change(() => setEasy(!easy))}
            >
              {t('player.easy')}
            </button>
            <span class="seg">
              <button
                aria-label={t('player.smaller')}
                onClick={() => (fontSize.value = Math.max(13, fontSize.value - 1))}
              >
                A−
              </button>
              <button
                aria-label={t('player.larger')}
                onClick={() => (fontSize.value = Math.min(28, fontSize.value + 1))}
              >
                A+
              </button>
            </span>
            <button
              class="btn s"
              aria-pressed={favSet.value.has(s.id)}
              onClick={() => {
                if (toggleFavourite(s.id)) toast(t('player.toast.fav'));
              }}
            >
              {favSet.value.has(s.id) ? t('player.saved') : t('player.save')}
            </button>
            {(s.remote || library.status.value === 'online') && s.status !== 'pending' && (
              <button
                class="btn s"
                id="pLike"
                aria-pressed={likedSet.value.has(s.id)}
                aria-label={t('player.like', { n: s.likes || 0 })}
                onClick={like}
              >
                {likedSet.value.has(s.id) ? '♥' : '♡'} {s.likes || 0}
              </button>
            )}
            <button class="btn s" id="pDl" onClick={() => download(fileName(s.title) + '.cho', toChordPro(s, tr))}>
              {t('player.cho')}
            </button>
            <button class="btn s" onClick={() => download(fileName(s.title) + '.txt', toText(s, tr))}>
              {t('player.txt')}
            </button>
            {(s.remote || library.status.value === 'online') && !s.mine && s.source === 'community' && (
              <ReportButton target="song" id={s.id} title={s.title} />
            )}
            <button
              class="btn s"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(toText(s, tr));
                  toast(t('player.toast.copied'));
                } catch {
                  toast(t('player.toast.copyBlocked'));
                }
              }}
            >
              {t('player.copy')}
            </button>
            {s.local && (
              <button
                class="btn s"
                onClick={() => {
                  mySongs.value = mySongs.value.filter((x) => x.id !== s.id);
                  closeSong();
                }}
              >
                {t('player.delete')}
              </button>
            )}
          </div>
          {showCapoTip && (
            <div class="tip">
              <b>{t('player.capoTip')}</b>
              <span>
                {t('player.capoTipA', { n: cf.capo })}
                <b>{cf.chords.join(' ')}</b>
                {t('player.capoTipB', { easy: cf.easy, total: chords.length })}
              </span>
              <button
                class="btn s p"
                onClick={() =>
                  change(() => {
                    setTr(tr - cf.capo);
                    toast(t('player.toast.capo', { n: cf.capo }));
                  })
                }
              >
                {t('player.apply')}
              </button>
            </div>
          )}
          <div class={playing ? 'pa on' : 'pa'} id="pa" aria-live="polite">
            <div>
              <div class="sm" style="color:#a8a8b8">
                {t('player.now')}
              </div>
              <div class="now" id="paNow">
                {now?.chord ?? '–'}
              </div>
            </div>
            <div class="nx">
              {t('player.next')}
              <br />
              <b id="paNext">{now?.next ?? '–'}</b>
            </div>
            <div class="beat" id="paBeat" aria-hidden="true">
              {[...(pattern ?? PATTERNS[1]!).steps].map((_, j) => (
                <i key={j} class={j === beat ? 'on' : ''} />
              ))}
            </div>
          </div>
          <div class="strip" id="pStrip">
            {chords.map((c) => (
              <Playable key={c} chord={c} easy={easy}>
                <ChordDiagram name={c} easy={easy} />
              </Playable>
            ))}
          </div>
          <p class="mu sm" id="vMsg">
            {t('player.tapHint')}
          </p>
          <div class="sheet" id="sheet" ref={sheet} style={`font-size:${fontSize.value}px`}>
            <Sheet body={s.body} tr={tr} easy={easy} />
          </div>
        </div>
      </div>
    </div>
  );
}
