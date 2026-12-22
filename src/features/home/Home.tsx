import { href } from '../../base';
import { WANTED } from '../../content/songs';
import { LESSON_COUNT } from '../../content/levels';
import { allSongs } from '../../data/library';
import { t, tx } from '../../i18n';
import {
  BADGES,
  addXP,
  badgeList,
  currentLevel,
  done,
  logMinutes,
  profile,
  streak,
  todayPlan,
  xp,
} from '../../state/progress';
import { today } from '../../state/dates';
import { learnLevel, openAdd } from '../../state/ui';
import { confetti, toast } from '../../ui/feedback';
import { Ring } from '../../ui/Ring';
import { Mascot, Sym } from '../../ui/Sym';
import { Wave } from '../../ui/Wave';
import { SongCard } from '../songs/SongCard';
import { Hero3D } from './Hero3D';
import { Stage } from './Stage';

const PLAN_MINUTES: Record<number, number[]> = { 10: [2, 3, 2, 3], 20: [3, 5, 5, 7], 30: [5, 7, 8, 10] };

function ContinueCard() {
  const d = done.value;
  const lv = currentLevel();
  const next = lv.lessons.find((l) => !d.has(l.id)) ?? lv.lessons[0]!;
  const count = lv.lessons.filter((l) => d.has(l.id)).length;
  const have = new Set(badgeList.value);
  return (
    <div class="card rv" id="contCard">
      <div class="mu sm">{t('home.continue', { n: lv.n })}</div>
      <div class="cont" style="margin-top:8px">
        <Ring p={count / lv.lessons.length} />
        <div>
          <h3 style="margin:0 0 4px;font-size:26px">{tx(`levels.${lv.n}.title`)}</h3>
          <div class="mu">{t('home.next', { lesson: tx(`lessons.${next.id}.title`) })}</div>
          <a class="btn p s" href={href('/learn')} style="margin-top:10px" onClick={() => (learnLevel.value = lv.n)}>
            {t('home.continueBtn')}
          </a>
        </div>
      </div>
      <div class="stats">
        <div class="stat">
          <b>{streak()}</b>
          <span>{t('home.statStreak')}</span>
        </div>
        <div class="stat">
          <b>{xp.value}</b>
          <span>{t('home.statXp')}</span>
        </div>
        <div class="stat">
          <b>
            {d.size}/{LESSON_COUNT}
          </b>
          <span>{t('home.statLessons')}</span>
        </div>
      </div>
      <div class="badges">
        {BADGES.map(({ id }) => (
          <span key={id} class={have.has(id) ? 'bdg on' : 'bdg'}>
            {have.has(id) ? '🏅' : '○'} {tx(`badges.${id}`)}
          </span>
        ))}
      </div>
    </div>
  );
}

function PlanCard() {
  const mins = profile.value?.mins ?? 20;
  const M = PLAN_MINUTES[mins] ?? PLAN_MINUTES[20]!;
  const tp = todayPlan.value;
  const dn = tp.d === today() ? (tp.done ?? []) : [];
  const lv = currentLevel();
  const next = lv.lessons.find((l) => !done.value.has(l.id)) ?? lv.lessons[0]!;
  const toggle = (i: number, checked: boolean) => {
    let list = [...dn];
    if (checked) {
      list.push(i);
      addXP(5, 'plan');
    } else list = list.filter((x) => x !== i);
    todayPlan.value = { d: today(), done: list };
    if (list.length === 4 && checked) {
      logMinutes(profile.value?.mins || 20);
      toast(t('home.planDone'));
      confetti();
    }
  };
  return (
    <div class="card rv plan" id="planCard">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <h3 style="margin:0">{t('home.planTitle', { n: M.reduce((a, b) => a + b) })}</h3>
        <span class="chip a">{dn.length}/4</span>
      </div>
      {[0, 1, 2, 3].map((i) => (
        <label key={i} class={dn.includes(i) ? 'dn' : ''}>
          <input
            type="checkbox"
            data-p={i}
            checked={dn.includes(i)}
            onChange={(e) => toggle(i, (e.currentTarget as HTMLInputElement).checked)}
          />
          <b>{t('home.planMin', { n: M[i]! })}</b>
          <span>
            <strong>{tx(`home.plan.${i}.title`)}</strong> ·{' '}
            {tx(`home.plan.${i}.text`, { lesson: tx(`lessons.${next.id}.title`), task: tx(`lessons.${next.id}.task`) })}
          </span>
        </label>
      ))}
    </div>
  );
}

function PopularRail() {
  const goal = profile.value?.goal;
  const pick = allSongs.value
    .filter((s) => (goal === 'si' ? s.lang === 'si' : goal === 'en' ? s.lang === 'en' : true))
    .sort((a, b) => (b.pop || 0) - (a.pop || 0))
    .slice(0, 10);
  return (
    <div class="rail" id="homeRail">
      {pick.map((s) => (
        <SongCard key={s.id} song={s} />
      ))}
    </div>
  );
}

const STEPS = [
  { id: 'hsTune', path: '/tuning', level: undefined },
  { id: 'hsLearn', path: '/learn', level: 0 },
  { id: 'hsSong', path: '/songs/four-little-chords', level: undefined },
] as const;

/** Three numbered first steps for someone who has never played. */
function StartHere() {
  return (
    <div class="card start-here" id="startHere">
      <h2>{t('home.startTitle')}</h2>
      <p class="mu">{t('home.startLead')}</p>
      <ol class="steps">
        {STEPS.map((st, i) => (
          <li key={st.id}>
            <a
              id={st.id}
              href={href(st.path)}
              onClick={() => {
                if (st.level !== undefined) learnLevel.value = st.level;
              }}
            >
              <span class="num" aria-hidden="true">
                {i + 1}
              </span>
              <span>
                <b>{tx(`home.steps.${i}.title`)}</b>
                <span class="mu sm">{tx(`home.steps.${i}.text`)}</span>
                <span class="go">{tx(`home.steps.${i}.cta`)} →</span>
              </span>
            </a>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function Home() {
  return (
    <section class="view on" id="v-home">
      <div class="hero">
        <div class="wrap">
          <div>
            <span class="sticker si">{t('home.sticker')}</span>
            <h1>
              {t('home.titleA')}
              <span class="hl">{t('home.titleHl')}</span>
              {t('home.titleB')}
            </h1>
            <p class="lead">{t('home.lead')}</p>
            <div style="display:flex;gap:12px;flex-wrap:wrap">
              <a class="btn p" href={href('/learn')} id="ctaStart">
                {t('home.ctaStart')}
              </a>
              <a class="btn" href={href('/songs')}>
                {t('home.ctaSongs')}
              </a>
            </div>
            <div class="facts">
              <div>
                <b>6</b>
                {t('home.factLevels')}
              </div>
              <div>
                <b>30</b>
                {t('home.factLessons')}
              </div>
              <div>
                <b>10</b>
                {t('home.factTools')}
              </div>
            </div>
          </div>
          <div class="scene" aria-hidden="true">
            <Sym id="sun" viewBox="0 0 120 120" class="sunx" />
            <Sym id="cloud" viewBox="0 0 130 64" class="c1" />
            <Sym id="cloud" viewBox="0 0 130 64" class="c2" />
            <Sym id="palm" viewBox="0 0 124 184" class="pa" />
            <Sym id="note" viewBox="0 0 44 64" class="n n1" />
            <Sym id="note" viewBox="0 0 44 64" class="n n2" />
            <Sym id="note" viewBox="0 0 44 64" class="n n3" />
            <Mascot class="m bob" />
            <Hero3D />
          </div>
        </div>
        <svg class="sea" viewBox="0 0 1200 70" preserveAspectRatio="none" aria-hidden="true">
          <path
            d="M0 30Q50 10 100 30T200 30T300 30T400 30T500 30T600 30T700 30T800 30T900 30T1000 30T1100 30T1200 30V70H0Z"
            fill="#4da8ff"
            stroke="#1b1b1f"
            stroke-width="4"
          />
          <path
            d="M0 48Q50 30 100 48T200 48T300 48T400 48T500 48T600 48T700 48T800 48T900 48T1000 48T1100 48T1200 48V70H0Z"
            fill="#ffe2a8"
            stroke="#1b1b1f"
            stroke-width="4"
          />
        </svg>
      </div>
      <div class="wrap">
        <StartHere />
      </div>

      <div class="wrap">
        <div class="dash">
          <ContinueCard />
          <PlanCard />
        </div>
        <div class="rowh">
          <h2>{t('home.popular')}</h2>
          <a href={href('/songs')}>{t('home.allSongs')}</a>
        </div>
        <PopularRail />
        <div class="rowh" id="stageHead">
          <h2>{t('home.stageTitle')}</h2>
        </div>
        <p class="mu" style="margin-top:-8px">
          {t('home.stageLead')}
        </p>
        <Stage />
      </div>

      <div class="band yband" style="--c:var(--lemon);padding-top:40px">
        <div class="wrap" style="display:block">
          <h2>{t('home.whyTitle')}</h2>
          <div class="why">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} class="card rv">
                <b>{tx(`home.why.${i}.big`)}</b>
                {tx(`home.why.${i}.text`)}
              </div>
            ))}
          </div>
        </div>
      </div>
      <Wave colour="var(--lemon)" />

      <div class="wrap">
        <div class="rowh">
          <h2>{t('home.wantedTitle')}</h2>
          <a href={href('/community')}>{t('home.communityLink')}</a>
        </div>
        <p class="mu" style="margin-top:-8px">
          {t('home.wantedLead')}
        </p>
        <div class="rail" id="homeWanted">
          {WANTED.map((w) => (
            <div key={w.title} class="wcard">
              <span class="chip a">{tx(`community.tags.${w.tag}`)}</span>
              <b style="margin-top:8px" translate={false}>
                {w.title}
              </b>
              <span class="mu sm" translate={false}>
                {w.artist}
              </span>
              <div>
                <button
                  class="btn s"
                  style="margin-top:10px"
                  onClick={() => openAdd({ title: w.title, artist: w.artist, lang: 'si' })}
                >
                  {t('home.addChords')}
                </button>
              </div>
            </div>
          ))}
        </div>
        <div style="height:30px" />
      </div>
    </section>
  );
}
