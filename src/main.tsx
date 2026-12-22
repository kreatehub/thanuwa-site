import './state/boot'; // must run first: migrates stored values before any state module reads them
import { render } from 'preact';
import { App } from './app';
import { VIEWS } from './state/ui';
import { appPath, href } from './base';
import { backendConfigured } from './data/supabase';
import { initAuth } from './state/auth';
import { startSync } from './state/sync';
import './styles';
import { registerPwa } from './pwa';
import { startObservability } from './observability';

// Old prototype links such as thanuwa.lk/#songs now live at /songs.
const legacy = location.hash.slice(1);
if (appPath() === '/' && (VIEWS as readonly string[]).includes(legacy))
  history.replaceState(null, '', href(legacy === 'home' ? '/' : `/${legacy}`));

// The page arrives pre-rendered for search engines and slow phones (scripts/prerender.ts). Local
// progress and settings can differ from that snapshot, so the app renders fresh in its place.
const root = document.getElementById('app')!;
root.textContent = '';
render(<App />, root);

// Accounts: only when the build has a Supabase project (see README, "Environment variables").
if (backendConfigured) startSync();
void initAuth(); // real accounts, or demo accounts on this device when there is no database

void registerPwa();
startObservability();
