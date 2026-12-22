import { signal } from '@preact/signals';
import { audio, click, mute, pluck, strumShape } from '../../audio/engine';
import { atAudioTime, Loop } from '../../audio/transport';
import { patternById, PATTERNS, type Pattern } from '../../content/practice';
import { OPEN_STRINGS } from '../../theory/notes';
import { shapeFor } from '../../theory/shapes';

export interface PlayAlongView {
  sheet: HTMLElement;
  scroller: HTMLElement;
  onChord: (now: string, next: string | null) => void;
  onBeat: (slot: number) => void;
  onEnd: () => void;
}

export const playAlongOn = signal(false);

let state: {
  spans: HTMLElement[];
  pattern: Pattern;
  arp: boolean;
  i: number;
  slot: number;
  next: number;
  bpm: number;
  speed: number;
  easy: boolean;
  view: PlayAlongView;
} | null = null;

const loop = new Loop(tick);
const ARP_ORDER = [0, 3, 4, 5, 4, 3, 2, 1];

/** Plays every chord on the sheet in order, one pattern cycle per chord, highlighting as it goes. */
export function startPlayAlong(opts: {
  patternId: string;
  tempo: number;
  speed: number;
  easy: boolean;
  view: PlayAlongView;
}) {
  const spans = [...opts.view.sheet.querySelectorAll<HTMLElement>('.c[data-play]')];
  if (!spans.length) return;
  const pattern = patternById(opts.patternId) ?? PATTERNS[1]!;
  state = {
    spans,
    pattern,
    arp: pattern.id === 'arpeggio',
    i: 0,
    slot: 0,
    next: audio().currentTime + 0.2,
    bpm: opts.tempo || 80,
    speed: opts.speed,
    easy: opts.easy,
    view: opts.view,
  };
  playAlongOn.value = true;
  loop.start();
}

export function setPlayAlongSpeed(speed: number) {
  if (state) state.speed = speed;
}

export function stopPlayAlong() {
  if (!state) return;
  loop.stop();
  state.spans.forEach((s) => s.classList.remove('now'));
  state = null;
  playAlongOn.value = false;
}

function tick() {
  const s = state;
  if (!s) return;
  const c = audio();
  const slotLen = 60 / s.bpm / 2 / s.speed;
  while (state === s && s.next < c.currentTime + 0.12) {
    if (s.i >= s.spans.length) {
      loop.stop();
      atAudioTime(s.next, () => {
        if (state !== s) return;
        stopPlayAlong();
        s.view.onEnd();
      });
      return;
    }
    const span = s.spans[s.i]!;
    const chord = span.dataset.play!;
    const f = shapeFor(chord, s.easy);
    const k = s.slot;
    const sym = s.pattern.steps[k];
    const at = s.next;
    const i = s.i;
    if (s.arp) {
      const string = f ? (k === 0 ? f.findIndex((x) => x >= 0) : Math.min(5, ARP_ORDER[k]!)) : -1;
      if (f && string >= 0 && f[string]! >= 0) pluck(OPEN_STRINGS[string]! + f[string]!, at, 0.38);
    } else if (sym === 'D' || sym === 'U') strumShape(f, sym, at, k === 0 ? 0.38 : 0.28);
    else if (sym === 'X') mute(at);
    if (k === 0) click(at, true, 0.12);
    atAudioTime(at, () => {
      if (state !== s) return;
      if (k === 0) {
        s.spans.forEach((x) => x.classList.remove('now'));
        span.classList.add('now');
        s.view.onChord(chord, s.spans[i + 1]?.dataset.play ?? null);
        const r = span.getBoundingClientRect();
        if (r.top < 170 || r.bottom > innerHeight - 80)
          s.view.scroller.scrollBy({
            top: r.top - innerHeight / 2,
            behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
          });
      }
      s.view.onBeat(k);
    });
    s.next += slotLen;
    s.slot++;
    if (s.slot >= s.pattern.steps.length) {
      s.slot = 0;
      s.i++;
    }
  }
}
