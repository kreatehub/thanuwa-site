import { useEffect, useState } from 'preact/hooks';
import { songChords } from '../../chordpro/parse';
import { getClient } from '../../data/supabase';
import type { Database } from '../../data/database.types';
import { library } from '../../data/library';
import { t, tx } from '../../i18n';
import { account, authReady, isModerator, myProfile } from '../../state/auth';
import { openSignIn, openSong } from '../../state/ui';
import { toast } from '../../ui/feedback';
import { Band } from '../shell/Band';
import { Sheet } from '../songs/Sheet';

type Tables = Database['public']['Tables'];
type Target = Database['public']['Enums']['report_target'];
type PendingSong = Tables['songs']['Row'] & { owner: { display_name: string | null } | null };
type PendingClass = Tables['classes']['Row'];
type Report = Database['public']['Views']['report_queue']['Row'];
type Request = Tables['song_requests']['Row'];
type LogRow = Tables['moderation_log']['Row'];
type UserRow = Database['public']['Functions']['find_users']['Returns'][number];

const TABS = ['songs', 'classes', 'reports', 'requests', 'messages', 'users', 'log'] as const;
type Tab = (typeof TABS)[number];

/** Counts lines with lyrics, the same way as the database's lyric_line_count(). */
export function lyricLines(body: string): number {
  return body.split(/\r?\n/).filter((line) => {
    const l = line.trim();
    if (!l || /^\{.*\}$/.test(l)) return false;
    return !/^[\s|.:/x0-9%-]*$/.test(l.replace(/\[[^\]]*\]/g, '').trim());
  }).length;
}

async function moderate(target: Target, id: string, action: string, note?: string, patch?: Record<string, unknown>) {
  const sb = await getClient();
  if (!sb) return false;
  const { error } = await sb.rpc('moderate', {
    target,
    target_id: id,
    action,
    note: note || undefined,
    patch: (patch as Database['public']['Functions']['moderate']['Args']['patch']) ?? undefined,
  });
  toast(error ? t('admin.failed') : tx(`admin.done.${action}`));
  if (!error) void library.refresh();
  return !error;
}

function SongItem({ s, onDone }: { s: PendingSong; onDone: () => void }) {
  const [note, setNote] = useState('');
  const [editing, setEditing] = useState(false);
  const [body, setBody] = useState(s.body);
  const [dupes, setDupes] = useState<{ title: string; artist: string; slug: string; score: number }[] | null>(null);
  const lines = lyricLines(body);
  const act = async (action: string) => {
    const patch = body !== s.body ? { body } : undefined;
    if (await moderate('song', s.id, action, note, patch)) onDone();
  };
  return (
    <div class="adm-item" data-song={s.slug}>
      <h3>{s.title}</h3>
      <div class="mu sm">
        {s.artist || '—'} · {tx(`lang.${s.lang}`)} · {t('admin.by', { name: s.owner?.display_name || '?' })} ·{' '}
        {new Date(s.created_at).toLocaleString()}
      </div>
      <div class="adm-flags" style="margin-top:8px">
        <span class={`chip st-${s.status}`}>{tx(`status.${s.status}`)}</span>
        <span class={lines > 8 ? 'chip st-rejected' : 'chip'}>{t('admin.lyricLines', { n: lines })}</span>
        <span class="chip">{t('admin.chords', { n: songChords(body).length })}</span>
        {s.review_flags.map((f) => (
          <span class="chip st-pending" key={f}>
            {tx(`admin.flag.${f}`)}
          </span>
        ))}
        {s.video_url && (
          <a class="chip" href={s.video_url} target="_blank" rel="noopener nofollow ugc">
            {t('admin.video')}
          </a>
        )}
      </div>
      <div class="adm-cols">
        {editing ? (
          <textarea aria-label={t('admin.editBody')} value={body} onInput={(e) => setBody(e.currentTarget.value)} />
        ) : (
          <pre>{body}</pre>
        )}
        <div class="sheet">
          <Sheet body={body} />
        </div>
      </div>
      {dupes && (
        <div class="sm" style="margin-bottom:8px">
          {dupes.length
            ? dupes.map((d) => (
                <div key={d.slug}>
                  {Math.round(d.score * 100)}% · <b>{d.title}</b> – {d.artist}{' '}
                  <button class="linkbtn" onClick={() => openSong(d.slug)}>
                    {t('common.open')}
                  </button>
                </div>
              ))
            : t('admin.noDupes')}
        </div>
      )}
      <label class="sm" style="font-weight:900;display:flex;flex-direction:column;gap:5px">
        {t('admin.note')}
        <input
          value={note}
          maxLength={300}
          placeholder={t('admin.notePh')}
          onInput={(e) => setNote(e.currentTarget.value)}
        />
      </label>
      <div class="row" style="margin-top:10px">
        <button class="btn s p" data-act="approve" onClick={() => act('approve')}>
          {t('admin.approve')}
        </button>
        <button class="btn s" data-act="reject" onClick={() => act('reject')}>
          {t('admin.reject')}
        </button>
        <button class="btn s" data-act="take_down" onClick={() => act('take_down')}>
          {t('admin.takeDown')}
        </button>
        <button class="btn s" onClick={() => setEditing(!editing)}>
          {editing ? t('admin.doneEditing') : t('admin.edit')}
        </button>
        <button
          class="btn s"
          onClick={async () => {
            const sb = await getClient();
            const { data } = (await sb?.rpc('similar_songs', { song: s.id })) ?? { data: [] };
            setDupes(data ?? []);
          }}
        >
          {t('admin.checkDupes')}
        </button>
      </div>
    </div>
  );
}

function useLoad<T>(load: () => Promise<T>, deps: unknown[]): [T | null, () => void] {
  const [data, setData] = useState<T | null>(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    let live = true;
    setData(null);
    void load().then((d) => live && setData(d));
    return () => {
      live = false;
    };
  }, [...deps, n]);
  return [data, () => setN(n + 1)];
}

function SongsTab() {
  const [songs, reload] = useLoad(async () => {
    const sb = await getClient();
    const { data } = await sb!
      .from('songs')
      .select('*, owner:profiles!songs_owner_id_fkey(display_name)')
      .eq('status', 'pending')
      .order('created_at', { ascending: true })
      .limit(50);
    return (data ?? []) as PendingSong[];
  }, []);
  if (!songs) return <p class="mu">{t('admin.loading')}</p>;
  if (!songs.length) return <p class="mu">{t('admin.emptySongs')}</p>;
  return (
    <>
      {songs.map((s) => (
        <SongItem key={s.id} s={s} onDone={reload} />
      ))}
    </>
  );
}

function ClassesTab() {
  const [rows, reload] = useLoad(async () => {
    const sb = await getClient();
    const { data } = await sb!.from('classes').select('*').eq('status', 'pending').order('created_at').limit(50);
    return (data ?? []) as PendingClass[];
  }, []);
  if (!rows) return <p class="mu">{t('admin.loading')}</p>;
  if (!rows.length) return <p class="mu">{t('admin.emptyClasses')}</p>;
  return (
    <>
      {rows.map((c) => (
        <div class="adm-item" key={c.id}>
          <h3>{c.name}</h3>
          <div class="mu sm">
            {tx(`cities.${c.city}`)} · {tx(`community.mode.${c.mode}`)} · {tx(`community.level.${c.level}`)}
            {c.fee_lkr ? ` · LKR ${c.fee_lkr}` : ''}
          </div>
          <p>{c.about}</p>
          <p class="sm">
            <b>{t('community.contactLabel')}</b> {c.contact}
          </p>
          <div class="row">
            <button class="btn s p" onClick={async () => (await moderate('class', c.id, 'approve')) && reload()}>
              {t('admin.approve')}
            </button>
            <button class="btn s" onClick={async () => (await moderate('class', c.id, 'reject')) && reload()}>
              {t('admin.reject')}
            </button>
          </div>
        </div>
      ))}
    </>
  );
}

function ReportsTab() {
  const [rows, reload] = useLoad(async () => {
    const sb = await getClient();
    const { data } = await sb!.from('report_queue').select('*').eq('status', 'open').order('created_at').limit(100);
    return (data ?? []) as Report[];
  }, []);
  if (!rows) return <p class="mu">{t('admin.loading')}</p>;
  if (!rows.length) return <p class="mu">{t('admin.emptyReports')}</p>;
  return (
    <>
      {rows.map((r) => (
        <div class="adm-item" key={r.id}>
          <h3>{r.target_title ?? '?'}</h3>
          <div class="adm-flags">
            <span class="chip">{tx(`admin.target.${r.target_type}`)}</span>
            <span class="chip st-rejected">{tx(`report.reasons.${r.reason}`)}</span>
            <span class="chip">{t('admin.openReports', { n: r.open_reports ?? 1 })}</span>
            {r.target_status && <span class="chip">{tx(`status.${r.target_status}`)}</span>}
          </div>
          {r.details && <p>“{r.details}”</p>}
          <div class="row" style="margin-top:10px">
            {r.target_slug && (
              <button class="btn s" onClick={() => openSong(r.target_slug!)}>
                {t('common.open')}
              </button>
            )}
            <button
              class="btn s p"
              data-act="take_down"
              onClick={async () =>
                (await moderate(r.target_type!, r.target_id!, 'take_down', r.reason ?? '')) && reload()
              }
            >
              {t('admin.takeDown')}
            </button>
            <button
              class="btn s"
              data-act="restore"
              onClick={async () => (await moderate(r.target_type!, r.target_id!, 'restore')) && reload()}
            >
              {t('admin.dismiss')}
            </button>
          </div>
        </div>
      ))}
    </>
  );
}

function RequestsTab() {
  const [rows, reload] = useLoad(async () => {
    const sb = await getClient();
    const { data } = await sb!
      .from('song_requests')
      .select('*')
      .eq('status', 'open')
      .order('vote_count', { ascending: false })
      .limit(100);
    return (data ?? []) as Request[];
  }, []);
  const [labels, setLabels] = useState<Record<string, string>>({});
  if (!rows) return <p class="mu">{t('admin.loading')}</p>;
  if (!rows.length) return <p class="mu">{t('admin.emptyRequests')}</p>;
  return (
    <>
      {rows.map((r) => (
        <div class="adm-item" key={r.id}>
          <h3>{r.title}</h3>
          <div class="adm-flags">
            <span class="chip">{t('community.vote', { n: r.vote_count })}</span>
            {r.featured_label && <span class="chip a">{r.featured_label}</span>}
          </div>
          <div class="row" style="margin-top:10px;align-items:center">
            <input
              style="max-width:200px"
              aria-label={t('admin.featureLabel')}
              placeholder={t('admin.featureLabel')}
              maxLength={30}
              value={labels[r.id] ?? r.featured_label ?? ''}
              onInput={(e) => setLabels({ ...labels, [r.id]: e.currentTarget.value })}
            />
            <button
              class="btn s"
              onClick={async () => (await moderate('request', r.id, 'feature', labels[r.id] ?? '')) && reload()}
            >
              {t('admin.feature')}
            </button>
            <button class="btn s" onClick={async () => (await moderate('request', r.id, 'fulfil')) && reload()}>
              {t('admin.fulfil')}
            </button>
            <button class="btn s" onClick={async () => (await moderate('request', r.id, 'remove')) && reload()}>
              {t('admin.remove')}
            </button>
          </div>
        </div>
      ))}
    </>
  );
}

function UsersTab() {
  const [q, setQ] = useState('');
  const [rows, reload] = useLoad(async () => {
    const sb = await getClient();
    const { data } = await sb!.rpc('find_users', { q });
    return (data ?? []) as UserRow[];
  }, [q]);
  const admin = myProfile.value?.role === 'admin';
  const call = async (fn: 'set_banned' | 'set_role', args: Record<string, unknown>) => {
    const sb = await getClient();
    const { error } = await (fn === 'set_banned'
      ? sb!.rpc('set_banned', args as { user_id: string; banned: boolean })
      : sb!.rpc('set_role', args as { user_id: string; new_role: 'user' | 'moderator' | 'admin' }));
    toast(error ? t('admin.failed') : t('admin.saved'));
    reload();
  };
  return (
    <>
      <input
        aria-label={t('admin.searchUsers')}
        placeholder={t('admin.searchUsers')}
        value={q}
        onInput={(e) => setQ(e.currentTarget.value)}
        style="max-width:360px;margin-bottom:12px"
      />
      {!rows ? (
        <p class="mu">{t('admin.loading')}</p>
      ) : (
        rows.map((u) => (
          <div class="adm-item" key={u.id}>
            <h3>{u.display_name || '—'}</h3>
            <div class="mu sm">
              {u.email} · {new Date(u.created_at).toLocaleDateString()}
            </div>
            <div class="row" style="margin-top:8px;align-items:center">
              {admin && u.id !== account.value?.id ? (
                <select
                  aria-label={t('admin.role')}
                  value={u.role}
                  onChange={(e) => call('set_role', { user_id: u.id, new_role: e.currentTarget.value })}
                >
                  {(['user', 'moderator', 'admin'] as const).map((r) => (
                    <option key={r} value={r}>
                      {tx(`profile.role.${r}`)}
                    </option>
                  ))}
                </select>
              ) : (
                <span class="chip">{tx(`profile.role.${u.role}`)}</span>
              )}
              {u.id !== account.value?.id && (
                <button class="btn s" onClick={() => call('set_banned', { user_id: u.id, banned: !u.is_banned })}>
                  {u.is_banned ? t('admin.unban') : t('admin.ban')}
                </button>
              )}
              {u.is_banned && <span class="chip st-rejected">{t('admin.banned')}</span>}
            </div>
          </div>
        ))
      )}
    </>
  );
}

function LogTab() {
  const [rows] = useLoad(async () => {
    const sb = await getClient();
    const { data } = await sb!.from('moderation_log').select('*').order('created_at', { ascending: false }).limit(100);
    return (data ?? []) as LogRow[];
  }, []);
  if (!rows) return <p class="mu">{t('admin.loading')}</p>;
  return (
    <div class="card">
      {rows.map((r) => (
        <div class="req" key={r.id}>
          <span>
            <b>{r.action}</b> {r.target_type ?? ''} {r.note ? `· ${r.note}` : ''}
          </span>
          <span class="mu sm">{new Date(r.created_at).toLocaleString()}</span>
        </div>
      ))}
    </div>
  );
}

type MessageRow = { id: string; created_at: string; name: string; email: string; topic: string; body: string };

/** Messages from the Contact page, newest first, until someone marks them handled. */
function MessagesTab() {
  const [rows, reload] = useLoad(async () => {
    const sb = await getClient();
    const { data } = await sb!
      .from('contact_messages')
      .select('id, created_at, name, email, topic, body')
      .eq('handled', false)
      .order('created_at', { ascending: false })
      .limit(100);
    return (data ?? []) as MessageRow[];
  }, []);
  if (!rows) return <p class="mu">{t('admin.loading')}</p>;
  if (!rows.length) return <p class="mu">{t('admin.noMessages')}</p>;
  return (
    <div>
      {rows.map((m) => (
        <div class="card adm-item" key={m.id} style="margin-bottom:12px">
          <p class="sm mu" style="margin-top:0">
            {tx(`pages.contact.topics.${m.topic}`)} · {new Date(m.created_at).toLocaleString()}
          </p>
          <p style="white-space:pre-wrap">{m.body}</p>
          <p class="sm">
            <b>{m.name}</b> · <a href={`mailto:${m.email}?subject=${encodeURIComponent('Re: Thanuwa')}`}>{m.email}</a>
          </p>
          <button
            class="btn s"
            data-act="handled"
            onClick={async () => {
              const sb = await getClient();
              await sb!.from('contact_messages').update({ handled: true }).eq('id', m.id);
              reload();
            }}
          >
            {t('admin.markHandled')}
          </button>
        </div>
      ))}
    </div>
  );
}

export function Admin() {
  const [tab, setTab] = useState<Tab>('songs');
  const allowed = isModerator.value;
  return (
    <section class="view on" id="v-admin">
      <Band colour="var(--lemon)" title={t('admin.title')} lead={<p>{t('admin.lead')}</p>} />
      <div class="wrap">
        {!authReady.value ? (
          <p class="mu">{t('admin.loading')}</p>
        ) : !account.value ? (
          <div class="card">
            <p>{t('admin.signIn')}</p>
            <button class="btn p" onClick={() => openSignIn({ reason: 'account' })}>
              {t('profile.signIn')}
            </button>
          </div>
        ) : !myProfile.value ? (
          <p class="mu">{t('admin.loading')}</p>
        ) : !allowed ? (
          <div class="card">
            <p>{t('admin.notAllowed')}</p>
          </div>
        ) : (
          <>
            <div class="adm-tabs" role="tablist">
              {TABS.map((x) => (
                <button
                  key={x}
                  role="tab"
                  id={`admTab-${x}`}
                  class={x === tab ? 'btn s p' : 'btn s'}
                  aria-selected={x === tab}
                  onClick={() => setTab(x)}
                >
                  {tx(`admin.tabs.${x}`)}
                </button>
              ))}
            </div>
            <div role="tabpanel" aria-labelledby={`admTab-${tab}`}>
              {tab === 'songs' && <SongsTab />}
              {tab === 'classes' && <ClassesTab />}
              {tab === 'reports' && <ReportsTab />}
              {tab === 'requests' && <RequestsTab />}
              {tab === 'messages' && <MessagesTab />}
              {tab === 'users' && <UsersTab />}
              {tab === 'log' && <LogTab />}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
