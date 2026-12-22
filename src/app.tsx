import { useEffect } from 'preact/hooks';
import { LocationProvider, Route, Router, lazy, useLocation } from 'preact-iso';
import { playChord } from './audio/engine';
import { Chords } from './features/chords/Chords';
import { Community } from './features/community/Community';
import { Home } from './features/home/Home';
import { Learn } from './features/learn/Learn';
import { Welcome } from './features/onboarding/Welcome';
import { Profile } from './features/account/Profile';
import { SignInSheet } from './features/account/SignIn';
import { ReportDialog } from './features/moderation/Report';
import { Privacy } from './features/legal/Privacy';
import { About, Faq, Terms } from './features/site/InfoPage';
import { Tuning } from './features/site/Tuning';
import { Contact } from './features/site/Contact';
import { NotFound } from './features/site/NotFound';

// The moderation page is only for moderators, so it loads on demand.
const Admin = lazy(() => import('./features/moderation/Admin').then((m) => m.Admin));
import { Practice } from './features/practice/Practice';
import { Settings } from './features/settings/Settings';
import { Footer } from './features/shell/Footer';
import { Header } from './features/shell/Header';
import { AddSongPanel } from './features/songs/AddSong';
import { Songs } from './features/songs/Songs';
import { TourOverlay } from './features/tours/TourOverlay';
import { activeTour, startTour } from './features/tours/tours';
import { profile } from './state/progress';
import { accent } from './state/settings';
import { href } from './base';
import { closeAdd, peekNavIntent, resetNavIntent, setRouteFn, viewOf, welcomeOpen } from './state/ui';
import { Toasts } from './ui/Toasts';
import { findSong } from './data/library';
import { pageMeta, songMeta } from './seo';

/** Gives non-component code access to the router. */
function RouteBridge() {
  const { route } = useLocation();
  useEffect(() => {
    setRouteFn(route);
  }, [route]);
  return null;
}

const scrollMemory = new Map<string, number>();

/** Reveal-on-scroll for `.rv` cards, as in the prototype. */
const reveal =
  typeof IntersectionObserver === 'function'
    ? new IntersectionObserver(
        (entries) =>
          entries.forEach((e) => {
            if (e.isIntersecting) {
              e.target.classList.add('in');
              reveal?.unobserve(e.target);
            }
          }),
        { threshold: 0.12 },
      )
    : null;

/** What the prototype's route() did on every page change. */
function ViewEffects() {
  const { path } = useLocation();
  const view = viewOf(path);
  useEffect(() => {
    closeAdd();
    // A link such as /practice#tTuner opens the page at that card.
    const target = location.hash.length > 1 ? document.getElementById(location.hash.slice(1)) : null;
    if (target && peekNavIntent() !== 'pop') setTimeout(() => target.scrollIntoView({ block: 'start' }), 50);
    else scrollTo(0, peekNavIntent() === 'pop' ? (scrollMemory.get(view) ?? 0) : 0);
    document.querySelectorAll('.rv:not(.in)').forEach((el) => (reveal ? reveal.observe(el) : el.classList.add('in')));
    const id = setTimeout(() => startTour(view), 650);
    const save = () => scrollMemory.set(view, scrollY);
    addEventListener('scroll', save, { passive: true });
    return () => {
      clearTimeout(id);
      removeEventListener('scroll', save);
    };
  }, [view]);
  useEffect(resetNavIntent, [path]);
  // Each page and song has its own tab title, as in the pre-rendered HTML.
  const slug = view === 'songs' ? decodeURIComponent(path.split('/songs/')[1] ?? '') : '';
  const song = slug ? findSong(slug) : undefined;
  const title = (song ? songMeta(song) : pageMeta(view)).title;
  useEffect(() => {
    document.title = title;
  }, [title]);
  return null;
}

/** Any element with data-play is a chord you can hear: click, Enter or Space. */
function useChordTaps() {
  useEffect(() => {
    const target = (e: Event) => (e.target as Element | null)?.closest?.<HTMLElement>('[data-play]');
    const onClick = (e: MouseEvent) => {
      const el = target(e);
      if (el) playChord(el.dataset.play!, el.dataset.easy === '1');
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const el = target(e);
      if (!el || el !== e.target) return;
      e.preventDefault();
      playChord(el.dataset.play!, el.dataset.easy === '1');
    };
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);
}

export function App() {
  useChordTaps();
  useEffect(() => {
    document.documentElement.dataset.accent = accent.value;
  }, [accent.value]);
  useEffect(() => {
    if (!profile.value) {
      const id = setTimeout(() => {
        if (!activeTour.value) welcomeOpen.value = true;
      }, 500);
      return () => clearTimeout(id);
    }
  }, []);
  return (
    <LocationProvider>
      <RouteBridge />
      <Header />
      <main id="main">
        <Router>
          <Route path={href('/')} component={Home} />
          <Route path={href('/learn')} component={Learn} />
          <Route path={href('/songs/:slug?')} component={Songs} />
          <Route path={href('/chords')} component={Chords} />
          <Route path={href('/practice')} component={Practice} />
          <Route path={href('/community')} component={Community} />
          <Route path={href('/me')} component={Profile} />
          <Route path={href('/admin')} component={Admin} />
          <Route path={href('/privacy')} component={Privacy} />
          <Route path={href('/about')} component={About} />
          <Route path={href('/faq')} component={Faq} />
          <Route path={href('/contact')} component={Contact} />
          <Route path={href('/terms')} component={Terms} />
          <Route path={href('/tuning')} component={Tuning} />
          <Route default component={NotFound} />
        </Router>
      </main>
      <ViewEffects />
      <AddSongPanel />
      <SignInSheet />
      <ReportDialog />
      <Footer />
      <TourOverlay />
      <Welcome />
      <Settings />
      <Toasts />
    </LocationProvider>
  );
}
