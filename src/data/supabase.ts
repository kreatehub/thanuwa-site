import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

export type DB = SupabaseClient<Database>;

const URL = import.meta.env.VITE_SUPABASE_URL;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

/** True when the build has a Supabase project. Without one the app runs fully offline, as in Phase 1. */
export const backendConfigured = !!(URL && KEY);

/** Sign-in methods offered in the sign-in sheet (comma list: google,email,phone). */
export const authProviders = new Set(
  (import.meta.env.VITE_AUTH_PROVIDERS || 'google,email,phone')
    .split(',')
    .map((s) => s.trim())
    // Demo accounts (no project) cannot sign in with Google.
    .filter((s) => (URL && KEY ? true : s !== 'google')),
);

let client: Promise<DB> | null = null;

/** The Supabase client, loaded on first use so it stays out of the first-paint bundle. */
export function getClient(): Promise<DB> | null {
  if (!backendConfigured) return null;
  client ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient<Database>(URL!, KEY!, {
      auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    }),
  );
  return client;
}
