import { useEffect, useState } from 'preact/hooks';
import { CITIES } from '../../content/cities';
import { LESSON_COUNT } from '../../content/levels';
import { allClasses, allSongs, favSet } from '../../data/library';
import { href } from '../../base';
import { t, tx } from '../../i18n';
import { songTitle } from '../songs/title';
import {
  account,
  authReady,
  deleteAccount,
  displayName,
  isModerator,
  myProfile,
  signOut,
  updateProfile,
} from '../../state/auth';
import { BADGES, badgeList, bestChanges, currentLevel, done, practiceLog, streak, xp } from '../../state/progress';
import { flush } from '../../state/sync';
import { navigate, openAdd, openSignIn, openSong } from '../../state/ui';
import { toast } from '../../ui/feedback';
import { Mascot } from '../../ui/Sym';
import { Band } from '../shell/Band';
import { SongCard } from '../songs/SongCard';

function Stats() {
  const lv = currentLevel();
  const minutes = Object.values(practiceLog.value).reduce((a, b) => a + b, 0);
  const have = new Set(badgeList.value);
  const items: [string, string | number][] = [
    ['xp', xp.value],
    ['level', `${lv.n} · ${tx(`levels.${lv.n}.title`)}`],
    ['streak', streak()],
    ['lessons', `${done.value.size}/${LESSON_COUNT}`],
    ['minutes', minutes],
    ['best', bestChanges()],
  ];
  return (
    <div class="card" id="prStats">
      <div class="stats" style="margin-top:0">
        {items.map(([k, v]) => (
          <div class="stat" key={k}>
            <b>{v}</b>
            <span>{tx(`profile.stats.${k}`)}</span>
          </div>
        ))}
      </div>
      <h3 style="margin-top:18px">{t('profile.badges')}</h3>
      {have.size ? (
        <div class="badges">
          {BADGES.filter((b) => have.has(b.id)).map(({ id }) => (
            <span key={id} class="bdg on">
              🏅 {tx(`badges.${id}`)}
            </span>
          ))}
        </div>
      ) : (
        <p class="mu sm">{t('profile.noBadges')}</p>
      )}
    </div>
  );
}

function ProfileForm() {
  const p = myProfile.value;
  const [name, setName] = useState(p?.display_name ?? '');
  const [city, setCity] = useState(p?.city ?? '');
  const [bio, setBio] = useState(p?.bio ?? '');
  useEffect(() => {
    setName(p?.display_name ?? '');
    setCity(p?.city ?? '');
    setBio(p?.bio ?? '');
  }, [p?.display_name, p?.city, p?.bio]);
  const save = async (e: Event) => {
    e.preventDefault();
    const ok = await updateProfile({
      display_name: name.trim().slice(0, 60) || null,
      city: city || null,
      bio: bio.trim().slice(0, 280) || null,
    });
    toast(ok ? t('profile.saved') : t('profile.saveFailed'));
  };
  return (
    <form class="card addf one" id="prForm" onSubmit={save}>
      <label>
        {t('profile.name')}
        <input
          id="prName"
          maxLength={60}
          placeholder={t('profile.namePh')}
          value={name}
          onInput={(e) => setName(e.currentTarget.value)}
        />
      </label>
      <label>
        {t('profile.city')}
        <select id="prCity" value={city} onChange={(e) => setCity(e.currentTarget.value)}>
          <option value="">{t('profile.cityNone')}</option>
          {CITIES.map((c) => (
            <option key={c} value={c}>
              {tx(`cities.${c}`)}
            </option>
          ))}
        </select>
      </label>
      <label>
        {t('profile.bio')}
        <textarea
          id="prBio"
          maxLength={280}
          rows={3}
          style="min-height:90px"
          placeholder={t('profile.bioPh')}
          value={bio}
          onInput={(e) => setBio(e.currentTarget.value)}
        />
      </label>
      <button class="btn p" id="prSave" type="submit">
        {t('profile.save')}
      </button>
    </form>
  );
}

function AccountCard() {
  const a = account.value!;
  const [confirm, setConfirm] = useState<string | null>(null);
  const how = a.provider === 'google' ? 'google' : a.phone && !a.email ? 'phone' : 'email';
  return (
    <div class="card" id="prAccount">
      <h3>{t('profile.account')}</h3>
      <p class="mu sm" style="margin-top:-4px">
        {t('profile.signedInWith', { how: tx(`profile.how.${how}`) })}: <b>{a.email ?? a.phone}</b>
      </p>
      <div class="row">
        <button
          class="btn s"
          id="prSignOut"
          onClick={async () => {
            await flush();
            await signOut();
            toast(t('auth.signedOut'));
          }}
        >
          {t('profile.signOut')}
        </button>
        <button class="btn s" id="prDelete" onClick={() => setConfirm(confirm === null ? '' : null)}>
          {t('profile.delete')}
        </button>
      </div>
      {confirm !== null && (
        <div class="addf one" style="margin-top:12px">
          <label>
            {t('profile.deleteConfirm')}
            <input id="prDeleteTxt" value={confirm} onInput={(e) => setConfirm(e.currentTarget.value)} />
          </label>
          <button
            class="btn"
            id="prDeleteGo"
            disabled={confirm.trim().toUpperCase() !== t('profile.deleteWord').toUpperCase()}
            onClick={async () => {
              if (await deleteAccount()) {
                toast(t('profile.deleted'));
                navigate('/');
              } else toast(t('profile.saveFailed'));
            }}
          >
            {t('profile.deleteButton')}
          </button>
        </div>
      )}
      {isModerator.value && (
        <>
          <h3 style="margin-top:18px">{t('profile.moderation')}</h3>
          <a class="btn s p" id="prAdmin" href={href('/admin')}>
            {t('profile.openAdmin')}
          </a>
        </>
      )}
    </div>
  );
}

function MySongs() {
  const mine = allSongs.value.filter((s) => s.mine || s.local);
  return (
    <div class="card" id="prSongs">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
        <h3 style="margin:0">{t('profile.mySongs')}</h3>
        <button class="btn s" onClick={() => openAdd()}>
          {t('profile.addSong')}
        </button>
      </div>
      {mine.length ? (
        mine.map((s) => (
          <div class="req" key={s.id}>
            <span>
              <b>{songTitle(s)}</b>
              <br />
              <span class="mu sm">{s.artist}</span>
            </span>
            <span style="display:flex;gap:8px;align-items:center">
              <span class={`chip st-${s.status ?? 'local'}`}>
                {s.local ? t('kind.community') : tx(`status.${s.status ?? 'approved'}`)}
              </span>
              <button class="btn s" onClick={() => openSong(s.slug)}>
                {t('common.open')}
              </button>
            </span>
          </div>
        ))
      ) : (
        <p class="mu sm">{t('profile.noSongs')}</p>
      )}
      {allClasses.value.some((c) => c.mine) && (
        <>
          <h3 style="margin-top:18px">{t('profile.myClasses')}</h3>
          {allClasses.value
            .filter((c) => c.mine)
            .map((c) => (
              <div class="req" key={c.id}>
                <span>
                  <b>{c.name}</b>
                  <br />
                  <span class="mu sm">{tx(`cities.${c.city}`)}</span>
                </span>
                <span class={`chip st-${c.status}`}>{tx(`status.${c.status ?? 'approved'}`)}</span>
              </div>
            ))}
        </>
      )}
    </div>
  );
}

function Favourites() {
  const favs = allSongs.value.filter((s) => favSet.value.has(s.id));
  return (
    <div class="card" id="prFavs">
      <h3>{t('profile.favourites')}</h3>
      {favs.length ? (
        <div class="rail">
          {favs.map((s) => (
            <SongCard key={s.id} song={s} />
          ))}
        </div>
      ) : (
        <p class="mu sm">{t('profile.noFavourites')}</p>
      )}
    </div>
  );
}

export function Profile() {
  const a = account.value;
  const p = myProfile.value;
  const pic = p?.avatar_url;
  return (
    <section class="view on" id="v-me">
      <Band
        colour="var(--sky)"
        title={a ? displayName.value || t('profile.title') : t('profile.title')}
        lead={
          <p>
            {a && p
              ? `${tx(`profile.role.${p.role}`)} · ${t('profile.member', {
                  date: new Date(p.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'long' }),
                })}`
              : t('profile.signedOutLead')}
          </p>
        }
        art={
          pic ? (
            <img class="art avatar" src={pic} alt="" width={120} height={120} referrerpolicy="no-referrer" />
          ) : (
            <Mascot class="art bob" aria-hidden="true" />
          )
        }
      />
      <div class="wrap">
        {!a && authReady.value && (
          <div class="card" style="margin-bottom:20px">
            <button class="btn p" id="prSignIn" onClick={() => openSignIn({ reason: 'account' })}>
              {t('profile.signIn')}
            </button>
          </div>
        )}
        <div class="cgrid2">
          <div>
            {a && <ProfileForm />}
            {a && (
              <div style="margin-top:20px">
                <AccountCard />
              </div>
            )}
            {!a && <Stats />}
          </div>
          <div>
            {a && <Stats />}
            <div style={a ? 'margin-top:20px' : ''}>
              <MySongs />
            </div>
            <div style="margin-top:20px">
              <Favourites />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
