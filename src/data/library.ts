import { computed } from '@preact/signals';
import { POPULAR_SONGS, STARTER_SONGS } from '../content/songs';
import { persisted } from '../state/storage';
import type { LibraryAdapter } from './adapter';
import { createLocalAdapter } from './local-adapter';
import { backendConfigured } from './supabase';
import { createSupabaseAdapter, type SupabaseAdapter } from './supabase-adapter';
import type { ClassListing, Song, SongRequest } from './types';

/** The shared library: Supabase when the build has a project, otherwise everything stays on this device. */
export const library: LibraryAdapter & Partial<Pick<SupabaseAdapter, 'myLikes' | 'myVotes'>> =
  backendConfigured && !import.meta.env.SSR ? createSupabaseAdapter() : createLocalAdapter();

// Device-only data, same tz- keys as the prototype.
export const mySongs = persisted<Song[]>('tz-mysongs', []);
export const myClasses = persisted<ClassListing[]>('tz-classes', []);
export const myRequests = persisted<SongRequest[]>('tz-reqs', []);
export const favourites = persisted<string[]>('tz-fav', []);
export const recent = persisted<string[]>('tz-recent', []);
export const liked = persisted<string[]>('tz-liked', []);
export const voted = persisted<string[]>('tz-voted', []);

export const CURATED_COUNT = POPULAR_SONGS.length + STARTER_SONGS.length;

/** Remote community songs, then songs saved on this device, then curated songs (prototype order). */
export const allSongs = computed<Song[]>(() => {
  const likes = library.likeCounts.value;
  const curated = [...POPULAR_SONGS, ...STARTER_SONGS];
  return [
    ...library.songs.value.filter((s) => s.status === undefined || s.status === 'approved' || s.mine),
    ...mySongs.value,
    ...(Object.keys(likes).length ? curated.map((s) => (likes[s.id] ? { ...s, likes: likes[s.id] } : s)) : curated),
  ];
});
/** Songs and requests this person liked or voted for: on this device, plus their account's. */
export const likedSet = computed(() => new Set([...liked.value, ...(library.myLikes?.value ?? [])]));
export const votedSet = computed(() => new Set([...voted.value, ...(library.myVotes?.value ?? [])]));
export const favSet = computed(() => new Set(favourites.value));

/** Finds a song by slug or id; moderators can also open songs that are waiting for review. */
export const findSong = (idOrSlug: string): Song | undefined => {
  const match = (s: Song) => s.slug === idOrSlug || s.id === idOrSlug;
  return (
    allSongs.value.find((s) => s.slug === idOrSlug) ?? allSongs.value.find(match) ?? library.songs.value.find(match)
  );
};

export const allClasses = computed(() =>
  library.status.value === 'online' ? [...library.classes.value, ...myClasses.value] : myClasses.value,
);
export const allRequests = computed(() =>
  library.status.value === 'online' ? library.requests.value : myRequests.value,
);

export function markRecent(id: string) {
  recent.value = [id, ...recent.value.filter((x) => x !== id)].slice(0, 6);
}
export function toggleFavourite(id: string): boolean {
  const f = new Set(favourites.value);
  const added = !f.has(id);
  if (added) f.add(id);
  else f.delete(id);
  favourites.value = [...f];
  return added;
}
