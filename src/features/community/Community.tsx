import { signal } from '@preact/signals';
import { useState } from 'preact/hooks';
import { CITIES, type CityId } from '../../content/cities';
import { WANTED } from '../../content/songs';
import { allClasses, allRequests, library, myClasses, myRequests, voted, votedSet } from '../../data/library';
import type { ClassLevel, ClassMode } from '../../data/types';
import { t, tx } from '../../i18n';
import { openAdd, openSignIn } from '../../state/ui';
import { backendConfigured } from '../../data/supabase';
import { ReportButton } from '../moderation/Report';
import { toast } from '../../ui/feedback';
import { Band } from '../shell/Band';

const MODES: ClassMode[] = ['physical', 'online', 'both'];
const LEVELS: ClassLevel[] = ['beginner', 'all', 'intermediate', 'advanced'];
const cityFilter = signal<'' | CityId>('');
const EMPTY = {
  name: '',
  city: CITIES[0] as CityId,
  mode: MODES[0]!,
  level: LEVELS[0]!,
  fee: '',
  contact: '',
  about: '',
};

function ClassBoard() {
  const [formOpen, setFormOpen] = useState(false);
  const [f, setF] = useState(EMPTY);
  const [msg, setMsg] = useState('');
  const field = (k: keyof typeof EMPTY) => ({
    value: f[k],
    onInput: (e: Event) => setF({ ...f, [k]: (e.currentTarget as HTMLInputElement).value }),
  });
  const submit = async (e: Event) => {
    e.preventDefault();
    const listing = {
      name: f.name.trim().slice(0, 80),
      city: f.city,
      mode: f.mode,
      level: f.level,
      fee: +f.fee || 0,
      contact: f.contact.trim().slice(0, 120),
      about: f.about.trim().slice(0, 240),
      created: Date.now(),
    };
    if (!listing.name || !listing.contact) return setMsg(t('community.needName'));
    const saveHere = () => {
      myClasses.value = [{ ...listing, id: 'c' + Date.now().toString(36), local: true }, ...myClasses.value];
      setF(EMPTY);
    };
    const post = async (): Promise<void> => {
      const r = await library.postClass(listing);
      if (r.ok) {
        setMsg('');
        setF(EMPTY);
        setFormOpen(false);
        toast(r.pending ? t('community.postedPending') : t('community.posted'));
        return;
      }
      if (r.reason === 'signin')
        return void openSignIn({ reason: 'class', onDone: () => void post(), onSkip: saveHere });
      if (r.reason === 'limited') return setMsg(t('community.limited'));
      setMsg(r.reason === 'refused' ? t('community.refused') : '');
      saveHere();
    };
    await post();
  };
  const city = cityFilter.value;
  const list = allClasses.value.filter((x) => !city || x.city === city).sort((x, y) => y.created - x.created);
  return (
    <div class="card" id="classCard">
      <div style="display:flex;justify-content:space-between;gap:10px;align-items:center;flex-wrap:wrap">
        <h3 style="margin:0">{t('community.classes')}</h3>
        <div style="display:flex;gap:8px">
          <select
            id="clCity"
            aria-label={t('community.cityFilter')}
            value={city}
            onChange={(e) => (cityFilter.value = (e.currentTarget as HTMLSelectElement).value as CityId | '')}
          >
            <option value="">{t('community.allCities')}</option>
            {CITIES.map((c) => (
              <option key={c} value={c}>
                {tx(`cities.${c}`)}
              </option>
            ))}
          </select>
          <button class="btn s p" id="clOpen" aria-expanded={formOpen} onClick={() => setFormOpen(true)}>
            {t('community.listClass')}
          </button>
        </div>
      </div>
      <form
        id="classF"
        style={`display:${formOpen ? 'block' : 'none'};margin:14px 0;padding:14px;border-radius:18px;background:var(--p2);border:2px dashed var(--ol)`}
        onSubmit={submit}
      >
        <div class="clform">
          <label>
            {t('community.className')}
            <input id="cName" maxLength={80} {...field('name')} />
          </label>
          <label>
            {t('community.city')}
            <select id="cCity" {...field('city')}>
              {CITIES.map((c) => (
                <option key={c} value={c}>
                  {tx(`cities.${c}`)}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t('community.format')}
            <select id="cMode" {...field('mode')}>
              {MODES.map((m) => (
                <option key={m} value={m}>
                  {tx(`community.mode.${m}`)}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t('community.levels')}
            <select id="cLvl" {...field('level')}>
              {LEVELS.map((m) => (
                <option key={m} value={m}>
                  {tx(`community.level.${m}`)}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t('community.fee')}
            <input id="cFee" type="number" min="0" placeholder={t('community.feePh')} {...field('fee')} />
          </label>
          <label>
            {t('community.contact')}
            <input id="cContact" placeholder={t('community.contactPh')} maxLength={120} {...field('contact')} />
          </label>
        </div>
        <label style="display:flex;flex-direction:column;font-size:14px;font-weight:900;gap:5px;margin-top:10px">
          {t('community.about')}
          <input id="cAbout" placeholder={t('community.aboutPh')} maxLength={240} {...field('about')} />
        </label>
        <p class="sm mu">{backendConfigured ? t('community.publicModerated') : t('community.public')}</p>
        <div style="display:flex;gap:8px">
          <button class="btn p s">{t('community.post')}</button>
          <button class="btn s" type="button" id="clCancel" onClick={() => setFormOpen(false)}>
            {t('common.cancel')}
          </button>
        </div>
        <div class="msg" id="clMsg" role="alert" style={{ display: msg ? 'block' : 'none' }}>
          {msg}
        </div>
      </form>
      <div class="cls" id="clList" style="margin-top:14px">
        {list.length ? (
          list.map((x) => (
            <div key={x.id} class="cl">
              <b>{x.name}</b>
              <div class="meta">
                <span class="chip a">{tx(`cities.${x.city}`)}</span>
                <span class="chip">{tx(`community.mode.${x.mode}`)}</span>
                <span class="chip">{tx(`community.level.${x.level}`)}</span>
                {x.fee ? <span class="chip">{t('community.feeMonth', { fee: (+x.fee).toLocaleString() })}</span> : null}
              </div>
              {x.status && x.status !== 'approved' && (
                <span class={`chip st-${x.status}`}>{tx(`status.${x.status}`)}</span>
              )}
              {x.about && <div class="mu">{x.about}</div>}
              <div class="sm" style="margin-top:6px">
                <b>{t('community.contactLabel')}</b>{' '}
                {/^https:\/\//.test(x.contact) ? (
                  <a href={x.contact} target="_blank" rel="noopener nofollow ugc">
                    {x.contact}
                  </a>
                ) : (
                  x.contact
                )}
              </div>
              {x.status === 'approved' && !x.mine && (
                <div style="margin-top:8px">
                  <ReportButton target="class" id={x.id} title={x.name} />
                </div>
              )}
            </div>
          ))
        ) : (
          <p class="mu">{t('community.noClasses')}</p>
        )}
      </div>
    </div>
  );
}

function Requests() {
  const [title, setTitle] = useState('');
  const reqs = [...allRequests.value].sort((a, b) => b.votes - a.votes).slice(0, 12);
  const submit = async (e: Event) => {
    e.preventDefault();
    const tt = title.trim().slice(0, 120);
    if (!tt) return;
    setTitle('');
    const ask = async (): Promise<void> => {
      const r = await library.postRequest(tt);
      if (r.ok) return void toast(t('community.requestPosted'));
      if (r.reason === 'signin') return void openSignIn({ reason: 'request', onDone: () => void ask() });
      if (r.reason === 'limited') return void toast(t('community.limited'));
      myRequests.value = [...myRequests.value, { id: 'r' + Date.now().toString(36), title: tt, votes: 1 }];
    };
    await ask();
  };
  const vote = async (id: string): Promise<void> => {
    const r = allRequests.value.find((x) => x.id === id);
    if (!r) return;
    if (votedSet.value.has(id)) return void toast(t('community.voted'));
    if (!r.remote) {
      voted.value = [...voted.value, id];
      myRequests.value = myRequests.value.map((x) => (x.id === id ? { ...x, votes: x.votes + 1 } : x));
      return;
    }
    const res = await library.voteRequest(id);
    if (res === 'signin') return void openSignIn({ reason: 'vote', onDone: () => void vote(id) });
    if (res === 'limited') toast(t('community.limited'));
  };
  return (
    <div class="card" id="reqCard">
      <h3>{t('community.requests')}</h3>
      <p class="mu sm" style="margin-top:-4px">
        {t('community.requestsLead')}
      </p>
      <form id="reqF" style="display:flex;gap:8px" onSubmit={submit}>
        <input
          id="reqT"
          placeholder={t('community.requestPh')}
          aria-label={t('community.requestPh')}
          maxLength={120}
          style="flex:1"
          value={title}
          onInput={(e) => setTitle((e.currentTarget as HTMLInputElement).value)}
        />
        <button class="btn p s">{t('community.ask')}</button>
      </form>
      <div id="reqList" style="margin-top:6px">
        {reqs.length ? (
          reqs.map((r) => (
            <div key={r.id} class="req">
              <span>{r.title}</span>
              <span style="display:flex;gap:6px">
                <button class="btn s" data-rq={r.id} onClick={() => vote(r.id)}>
                  {t('community.vote', { n: r.votes })}
                </button>
                <button class="btn s" onClick={() => openAdd({ title: r.title, artist: '', lang: 'si' })}>
                  {t('common.add')}
                </button>
                {r.remote && !r.mine && <ReportButton target="request" id={r.id} title={r.title} compact />}
              </span>
            </div>
          ))
        ) : (
          <p class="mu sm">{t('community.noRequests')}</p>
        )}
      </div>
    </div>
  );
}

export function Community() {
  return (
    <section class="view on" id="v-community">
      <Band colour="var(--pinkb)" title={t('community.title')} lead={<p>{t('community.lead')}</p>} />
      <div class="wrap">
        <div class="cgrid2">
          <div>
            <ClassBoard />
          </div>
          <div>
            <Requests />
            <div class="card" style="margin-top:20px">
              <h3>{t('community.wanted')}</h3>
              <div id="wantList">
                {WANTED.map((w) => (
                  <div key={w.title} class="req">
                    <span translate={false}>
                      <b>{w.title}</b>
                      <br />
                      <span class="mu sm">{w.artist}</span>
                    </span>
                    <button class="btn s" onClick={() => openAdd({ title: w.title, artist: w.artist, lang: 'si' })}>
                      {t('common.add')}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
