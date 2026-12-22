import { signal } from '@preact/signals';
import type { PostgrestError } from '@supabase/supabase-js';
import { account, onAccountChange } from '../state/auth';
import type {
  ActionResult,
  LibraryAdapter,
  LibraryStatus,
  NewClass,
  NewSong,
  WriteFailure,
  WriteResult,
} from './adapter';
import type { Database } from './database.types';
import { uniqueSlug } from './slug';
import { getClient } from './supabase';
import type { ClassListing, LangId, Song, SongRequest } from './types';
import type { CityId } from '../content/cities';

type SongRow = Database['public']['Tables']['songs']['Row'];
type ClassRow = Database['public']['Tables']['classes']['Row'];
type RequestRow = Database['public']['Tables']['song_requests']['Row'];

const SONG_COLS =
  'id, legacy_id, slug, title, artist, lang, key, capo, tempo, strum_pattern, kind, body, video_url, credit_name, source, popularity, like_count, status, owner_id, moderation_note, created_at';

export type SongListRow = Pick<
  SongRow,
  | 'id'
  | 'legacy_id'
  | 'slug'
  | 'title'
  | 'artist'
  | 'lang'
  | 'key'
  | 'capo'
  | 'tempo'
  | 'strum_pattern'
  | 'kind'
  | 'body'
  | 'video_url'
  | 'credit_name'
  | 'source'
  | 'popularity'
  | 'like_count'
  | 'status'
  | 'owner_id'
  | 'moderation_note'
  | 'created_at'
>;

/** A shared song as the UI knows it. Curated songs keep their app id (legacy_id). */
export function songFromRow(r: SongListRow, me: string | null): Song {
  return {
    id: r.legacy_id ?? r.id,
    uuid: r.id,
    slug: r.slug,
    title: r.title,
    artist: r.artist,
    lang: r.lang as LangId,
    key: r.key ?? '',
    capo: r.capo,
    tempo: r.tempo ?? 0,
    pattern: r.strum_pattern ?? 'pop',
    kind: r.source === 'community' ? 'community' : r.kind === 'chords_only' ? 'chords' : 'lyrics',
    source: r.source,
    pop: r.popularity + r.like_count,
    by: r.credit_name ?? undefined,
    vid: r.video_url ?? undefined,
    body: r.body,
    created: Date.parse(r.created_at),
    likes: r.like_count,
    remote: true,
    status: r.status,
    note: r.moderation_note ?? undefined,
    mine: !!me && r.owner_id === me,
  };
}

export function classFromRow(r: ClassRow, me: string | null): ClassListing {
  return {
    id: r.id,
    name: r.name,
    city: r.city as CityId,
    mode: r.mode,
    level: r.level,
    fee: r.fee_lkr ?? 0,
    contact: r.contact,
    about: r.about ?? '',
    created: Date.parse(r.created_at),
    status: r.status,
    note: r.moderation_note ?? undefined,
    mine: !!me && r.owner_id === me,
  };
}

const requestFromRow = (r: RequestRow, me: string | null): SongRequest => ({
  id: r.id,
  title: r.title,
  votes: r.vote_count,
  remote: true,
  mine: !!me && r.created_by === me,
});

function failure(e: PostgrestError | null): WriteFailure {
  if (!e) return 'refused';
  if (/rate_limited/.test(e.message)) return 'limited';
  // Signed in but not allowed (for example a banned account): a normal refusal, not a sign-in prompt.
  if (e.code === '42501') return account.value ? 'refused' : 'signin';
  if (e.code === 'PGRST301' || /JWT/.test(e.message)) return 'signin';
  if (!e.code && /fetch|network/i.test(e.message)) return 'offline';
  return 'refused';
}

export interface SupabaseAdapter extends LibraryAdapter {
  /** Songs and requests the signed-in person liked or voted for (app ids). */
  myLikes: ReturnType<typeof signal<string[]>>;
  myVotes: ReturnType<typeof signal<string[]>>;
}

export function createSupabaseAdapter(): SupabaseAdapter {
  const status = signal<LibraryStatus>('connecting');
  const songs = signal<Song[]>([]);
  const requests = signal<SongRequest[]>([]);
  const classes = signal<ClassListing[]>([]);
  const likeCounts = signal<Record<string, number>>({});
  const myLikes = signal<string[]>([]);
  const myVotes = signal<string[]>([]);
  /** App id → database uuid for curated songs. */
  const curatedIds = new Map<string, string>();

  const uuidOf = (appId: string) =>
    curatedIds.get(appId) ?? songs.value.find((s) => s.id === appId || s.slug === appId)?.uuid ?? appId;

  async function load(): Promise<void> {
    const sb = await getClient();
    if (!sb) return;
    const slow = setTimeout(() => status.value === 'connecting' && (status.value = 'slow'), 4000);
    const me = account.value?.id ?? null;
    try {
      const [s, r, c] = await Promise.all([
        sb.from('songs').select(SONG_COLS).order('created_at', { ascending: false }).limit(1000),
        sb.from('song_requests').select('*').eq('status', 'open').order('vote_count', { ascending: false }).limit(200),
        sb.from('classes').select('*').order('created_at', { ascending: false }).limit(500),
      ]);
      if (s.error || r.error || c.error) throw s.error ?? r.error ?? c.error;
      const counts: Record<string, number> = {};
      const community: Song[] = [];
      for (const row of s.data) {
        if (row.legacy_id) {
          curatedIds.set(row.legacy_id, row.id);
          counts[row.legacy_id] = row.like_count;
        } else community.push(songFromRow(row, me));
      }
      songs.value = community;
      likeCounts.value = counts;
      requests.value = r.data.map((x) => requestFromRow(x, me));
      classes.value = c.data.map((x) => classFromRow(x, me));
      if (me) {
        const [l, v] = await Promise.all([
          sb.from('song_likes').select('song_id'),
          sb.from('request_votes').select('request_id'),
        ]);
        const byUuid = new Map([...curatedIds].map(([app, id]) => [id, app]));
        myLikes.value = (l.data ?? []).map((x) => byUuid.get(x.song_id!) ?? x.song_id!);
        myVotes.value = (v.data ?? []).map((x) => x.request_id!);
      } else {
        myLikes.value = [];
        myVotes.value = [];
      }
      status.value = 'online';
    } catch {
      status.value = 'error';
    } finally {
      clearTimeout(slow);
    }
  }

  async function withUser<T>(
    fn: (sb: NonNullable<Awaited<ReturnType<typeof getClient>>>, me: string) => Promise<T>,
    signin: T,
  ) {
    const sb = await getClient();
    const me = account.value?.id;
    if (!sb || !me) return signin;
    return fn(sb, me);
  }

  const adapter: SupabaseAdapter = {
    status,
    songs,
    requests,
    classes,
    likeCounts,
    myLikes,
    myVotes,
    refresh: load,

    publishSong: (doc: NewSong) =>
      withUser<WriteResult>(
        async (sb, me) => {
          const { data, error } = await sb
            .from('songs')
            .insert({
              slug: uniqueSlug(doc.title),
              title: doc.title.slice(0, 120),
              artist: doc.artist.slice(0, 120),
              lang: doc.lang,
              key: doc.key.slice(0, 8) || null,
              capo: Math.max(0, Math.min(11, doc.capo | 0)),
              tempo: doc.tempo >= 40 && doc.tempo <= 220 ? doc.tempo : null,
              strum_pattern: doc.pattern,
              body: doc.body.slice(0, 20000),
              video_url: /^https:\/\//.test(doc.vid ?? '') ? doc.vid : null,
              credit_name: doc.by?.slice(0, 60) || null,
              rights_confirmed: true,
            })
            .select(SONG_COLS)
            .single();
          if (error || !data) return { ok: false, reason: failure(error) };
          const song = songFromRow(data, me);
          songs.value = [song, ...songs.value];
          return { ok: true, id: song.slug, pending: song.status !== 'approved' };
        },
        { ok: false, reason: 'signin' },
      ),

    likeSong: (id: string) =>
      withUser<ActionResult>(async (sb) => {
        const { error } = await sb.from('song_likes').insert({ song_id: uuidOf(id) });
        if (error && error.code !== '23505') return failure(error);
        myLikes.value = [...new Set([...myLikes.value, id])];
        if (curatedIds.has(id)) likeCounts.value = { ...likeCounts.value, [id]: (likeCounts.value[id] ?? 0) + 1 };
        else songs.value = songs.value.map((s) => (s.id === id ? { ...s, likes: (s.likes ?? 0) + 1 } : s));
        return 'ok';
      }, 'signin'),

    postRequest: (title: string) =>
      withUser<WriteResult>(
        async (sb, me) => {
          const { data, error } = await sb.from('song_requests').insert({ title }).select('*').single();
          if (error || !data) return { ok: false, reason: failure(error) };
          requests.value = [...requests.value, { ...requestFromRow(data, me), votes: 1 }];
          myVotes.value = [...myVotes.value, data.id];
          return { ok: true, id: data.id };
        },
        { ok: false, reason: 'signin' },
      ),

    voteRequest: (id: string) =>
      withUser<ActionResult>(async (sb) => {
        const { error } = await sb.from('request_votes').insert({ request_id: id });
        if (error && error.code !== '23505') return failure(error);
        myVotes.value = [...new Set([...myVotes.value, id])];
        if (!error) requests.value = requests.value.map((r) => (r.id === id ? { ...r, votes: r.votes + 1 } : r));
        return 'ok';
      }, 'signin'),

    postClass: (c: NewClass) =>
      withUser<WriteResult>(
        async (sb, me) => {
          const { data, error } = await sb
            .from('classes')
            .insert({
              name: c.name,
              city: c.city,
              mode: c.mode,
              level: c.level,
              fee_lkr: c.fee || null,
              contact: c.contact,
              about: c.about || null,
            })
            .select('*')
            .single();
          if (error || !data) return { ok: false, reason: failure(error) };
          classes.value = [classFromRow(data, me), ...classes.value];
          return { ok: true, id: data.id, pending: data.status !== 'approved' };
        },
        { ok: false, reason: 'signin' },
      ),

    report: (target, id, reason, details) =>
      withUser<ActionResult>(async (sb) => {
        const { error } = await sb.from('reports').insert({
          target_type: target,
          target_id: target === 'song' ? uuidOf(id) : id,
          reason,
          details: details.slice(0, 500) || null,
        });
        if (error && error.code !== '23505') return failure(error);
        return 'ok';
      }, 'signin'),
  };

  void load();
  onAccountChange(() => void load());
  return adapter;
}
