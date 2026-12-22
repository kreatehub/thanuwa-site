import { signal } from '@preact/signals';
import { useEffect, useRef } from 'preact/hooks';
import { convertChordsAbove } from '../../chordpro/convert-above';
import { songChords } from '../../chordpro/parse';
import { PATTERNS } from '../../content/practice';
import { slugify } from '../../data/slug';
import type { NewSong } from '../../data/adapter';
import { library, mySongs } from '../../data/library';
import type { LangId, Song } from '../../data/types';
import { t, tx } from '../../i18n';
import { addXP, sharedCount } from '../../state/progress';
import { addPanel, closeAdd, openSignIn, openSong } from '../../state/ui';
import { toast } from '../../ui/feedback';
import { useDialog, useScrollLock } from '../../ui/focus';
import { startTour } from '../tours/tours';
import { Sheet } from './Sheet';

interface Draft {
  title: string;
  artist: string;
  lang: LangId;
  key: string;
  capo: string;
  tempo: string;
  pattern: string;
  by: string;
  vid: string;
  body: string;
  rights: boolean;
  msg: string;
}
const EMPTY: Draft = {
  title: '',
  artist: '',
  lang: 'si',
  key: '',
  capo: '0',
  tempo: '',
  pattern: PATTERNS[0]!.id,
  by: '',
  vid: '',
  body: '',
  rights: false,
  msg: '',
};
/** Kept between openings, like the prototype's form fields. */
const draft = signal<Draft>(EMPTY);
const set = (patch: Partial<Draft>) => (draft.value = { ...draft.value, ...patch });

const LANGS: LangId[] = ['si', 'en', 'ta', 'instrumental'];

export { slugify };

/** Limits and normalises a song before it is stored (same limits as the prototype's clean()). */
function toSong(doc: NewSong, id: string): Song {
  return {
    ...doc,
    id,
    slug: id,
    title: doc.title.slice(0, 120) || 'Untitled',
    artist: doc.artist.slice(0, 120),
    key: doc.key.slice(0, 8),
    by: (doc.by ?? '').slice(0, 60),
    body: doc.body.slice(0, 20000),
    kind: 'community',
    source: 'community',
    pop: doc.likes || 0,
    local: true,
  };
}

export function AddSongPanel() {
  const { open, prefill } = addPanel.value;
  const wrap = useRef<HTMLDivElement>(null);
  const d = draft.value;
  useDialog(wrap, open, closeAdd, () => wrap.current?.querySelector('#fTitle') ?? null);
  useScrollLock(open);
  useEffect(() => {
    if (!open) return;
    if (prefill) set({ title: prefill.title ?? '', artist: prefill.artist ?? '', lang: prefill.lang ?? 'si' });
    const id = setTimeout(() => startTour('add'), 500);
    return () => clearTimeout(id);
  }, [open]);
  if (!open) return null;

  const publish = async () => {
    const title = d.title.trim();
    if (!title) return set({ msg: t('add.needTitle') });
    if (!songChords(d.body).length) return set({ msg: t('add.needChord') });
    if (!d.rights) return set({ msg: t('add.needRights') });
    const doc: NewSong = {
      title,
      artist: d.artist.trim(),
      lang: d.lang,
      key: d.key.trim() || songChords(d.body)[0]!,
      capo: +d.capo || 0,
      tempo: +d.tempo || 0,
      pattern: d.pattern,
      by: d.by.trim(),
      vid: d.vid.trim(),
      body: d.body.slice(0, 20000),
      created: Date.now(),
      likes: 0,
    };
    const id = slugify(title) + '-' + Date.now().toString(36);
    const finish = () => {
      sharedCount.value += 1;
      addXP(30, 'share');
      draft.value = { ...EMPTY, lang: d.lang, pattern: d.pattern };
    };
    const saveHere = (reason: 'offline' | 'refused' | 'signin') => {
      if (reason === 'refused') set({ msg: t('add.refused') });
      const local = toSong(doc, 'local-' + id);
      mySongs.value = [local, ...mySongs.value];
      finish();
      closeAdd();
      toast(reason === 'offline' ? t('add.savedOffline') : t('add.savedLocal'));
      setTimeout(() => openSong(local.slug), 500);
    };
    const send = async (): Promise<void> => {
      const result = await library.publishSong(doc);
      if (result.ok) {
        finish();
        closeAdd();
        toast(result.pending ? t('add.sentForReview') : t('add.published'));
        setTimeout(() => openSong(result.id), 700);
        return;
      }
      if (result.reason === 'signin')
        return void openSignIn({ reason: 'share', onDone: () => void send(), onSkip: () => saveHere('signin') });
      if (result.reason === 'limited') return void set({ msg: t('add.limited') });
      saveHere(result.reason);
    };
    await send();
  };

  const input = (k: keyof Draft) => ({
    value: d[k] as string,
    onInput: (e: Event) => set({ [k]: (e.currentTarget as HTMLInputElement).value }),
  });

  return (
    <div class="panel on" id="addPanel">
      <div class="shade" onClick={closeAdd} />
      <div class="sheetw" ref={wrap} role="dialog" aria-modal="true" aria-labelledby="addTitle" tabIndex={-1}>
        <div class="ph" style="--c:var(--mint)">
          <h2 id="addTitle">{t('add.title')}</h2>
          <button class="hb x" aria-label={t('common.close')} onClick={closeAdd}>
            ✕
          </button>
        </div>
        <div class="pbody">
          <p>
            {t('add.introA')}
            <code>[G]මුහුදු සුළඟේ [Em]ඔබ</code>
            {t('add.introB')}
            <b>{t('add.introConvert')}</b>
            {t('add.introC')}
          </p>
          <div class="addf">
            <label>
              {t('add.songTitle')}
              <input id="fTitle" maxLength={120} {...input('title')} />
            </label>
            <label>
              {t('add.artist')}
              <input id="fArtist" maxLength={120} {...input('artist')} />
            </label>
            <label>
              {t('add.language')}
              <select id="fLang" {...input('lang')}>
                {LANGS.map((l) => (
                  <option key={l} value={l}>
                    {tx(`lang.${l}`)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t('add.key')}
              <input id="fKey" placeholder={t('add.keyPh')} maxLength={8} {...input('key')} />
            </label>
            <label>
              {t('add.capo')}
              <input id="fCapo" type="number" min="0" max="11" {...input('capo')} />
            </label>
            <label>
              {t('add.tempo')}
              <input id="fTempo" type="number" min="40" max="220" placeholder={t('add.tempoPh')} {...input('tempo')} />
            </label>
            <label>
              {t('add.pattern')}
              <select id="fPat" {...input('pattern')}>
                {PATTERNS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {tx(`patterns.${p.id}`)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t('add.by')}
              <input id="fBy" placeholder={t('add.byPh')} maxLength={60} {...input('by')} />
            </label>
            <label>
              {t('add.video')}
              <input id="fVid" type="url" placeholder={t('add.videoPh')} {...input('vid')} />
            </label>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;margin:16px 0">
            <button class="btn s" id="fConv" onClick={() => set({ body: convertChordsAbove(d.body) })}>
              {t('add.convert')}
            </button>
            <button class="btn s" id="fTpl" onClick={() => !d.body.trim() && set({ body: t('add.templateText') })}>
              {t('add.template')}
            </button>
            <button
              class="btn s"
              id="fProg"
              onClick={() => !d.body.trim() && set({ body: t('add.chordsTemplateText') })}
            >
              {t('add.chordsTemplate')}
            </button>
          </div>
          <textarea
            id="fBody"
            aria-label={t('add.title')}
            placeholder={t('add.bodyPh')}
            maxLength={20000}
            {...input('body')}
          />
          <label style="display:flex;gap:10px;align-items:flex-start;margin:12px 0;font-size:15px">
            <input
              type="checkbox"
              id="fRights"
              style="min-height:0;width:24px;height:24px;margin-top:2px;accent-color:var(--a);box-shadow:none"
              checked={d.rights}
              onChange={(e) => set({ rights: (e.currentTarget as HTMLInputElement).checked })}
            />{' '}
            {t('add.rights')}
          </label>
          <div class="msg" id="fMsg" role="alert" style={{ display: d.msg ? 'block' : 'none' }}>
            {d.msg}
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap">
            <button class="btn p" id="fSave" onClick={publish}>
              {t('add.publish')}
            </button>
            <button class="btn" onClick={closeAdd}>
              {t('common.cancel')}
            </button>
          </div>
          <h3 style="margin-top:24px">{t('add.preview')}</h3>
          <div class="sheet" id="fPrev">
            {d.body.trim() ? <Sheet body={d.body} /> : <p class="mu sm">{t('add.previewEmpty')}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
