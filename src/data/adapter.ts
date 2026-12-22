import type { Signal } from '@preact/signals';
import type { ClassListing, Song, SongRequest } from './types';

export type LibraryStatus = 'connecting' | 'slow' | 'offline' | 'online' | 'error';

/**
 * Result of a write to the shared library.
 * - offline / refused: fall back to saving on this device.
 * - signin: the person needs to sign in first.
 * - limited: daily limit reached (see the rate-limit triggers).
 */
export type WriteFailure = 'offline' | 'refused' | 'signin' | 'limited';
export type WriteResult = { ok: true; id: string; pending?: boolean } | { ok: false; reason: WriteFailure };
/** Result of a like or a vote. */
export type ActionResult = 'ok' | WriteFailure;
export type ReportReason = 'copyright' | 'wrong_chords' | 'spam' | 'offensive' | 'personal_info' | 'other';
export type ReportTarget = 'song' | 'class' | 'request';

export type NewSong = Omit<Song, 'id' | 'slug' | 'kind' | 'source' | 'pop' | 'remote' | 'local'>;
export type NewClass = Omit<ClassListing, 'id' | 'local'>;

/**
 * Everything the UI needs from the shared library. Phase 1 ships the offline LocalAdapter;
 * Phase 2 adds a Supabase implementation behind the same interface.
 */
export interface LibraryAdapter {
  status: Signal<LibraryStatus>;
  songs: Signal<Song[]>;
  requests: Signal<SongRequest[]>;
  classes: Signal<ClassListing[]>;
  /** Like counts of curated songs, by app id. */
  likeCounts: Signal<Record<string, number>>;
  publishSong(song: NewSong): Promise<WriteResult>;
  likeSong(id: string): Promise<ActionResult>;
  postRequest(title: string): Promise<WriteResult>;
  voteRequest(id: string): Promise<ActionResult>;
  postClass(listing: NewClass): Promise<WriteResult>;
  report(target: ReportTarget, id: string, reason: ReportReason, details: string): Promise<ActionResult>;
  /** Loads again (after signing in, the person's own pending items appear). */
  refresh(): Promise<void>;
}
