import { now } from './engine';

/**
 * A 25 ms tick from a Worker. Timers on the page are slowed to once a second in background tabs,
 * which made the metronome and play-along stutter; a Worker's timer keeps running.
 */
let worker: Worker | null | undefined;
const listeners = new Set<() => void>();

function clockWorker(): Worker | null {
  if (worker !== undefined) return worker;
  try {
    const src = 'let t=0;onmessage=e=>{clearInterval(t);t=e.data?setInterval(()=>postMessage(0),25):0}';
    worker = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
    worker.onmessage = () => listeners.forEach((fn) => fn());
  } catch {
    worker = null; // no Worker (or blocked by a content policy): fall back to a page timer
  }
  return worker;
}

/**
 * Look-ahead scheduler shared by the metronome, strum trainer and play-along: every 25 ms the
 * callback schedules audio slightly ahead of the audio clock.
 */
export class Loop {
  private timer: ReturnType<typeof setInterval> | 0 = 0;
  private on = false;
  private readonly fn = () => this.tick();
  constructor(private readonly tick: () => void) {}
  start(): void {
    this.stop();
    this.on = true;
    const w = typeof Worker === 'function' ? clockWorker() : null;
    if (w) {
      listeners.add(this.fn);
      if (listeners.size === 1) w.postMessage(1);
    } else this.timer = setInterval(this.fn, 25);
  }
  stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = 0;
    if (listeners.delete(this.fn) && listeners.size === 0) worker?.postMessage(0);
    this.on = false;
  }
  get running(): boolean {
    return this.on;
  }
}

/** Runs a UI update when the audio clock reaches `at`, on the next frame after it. */
export function atAudioTime(at: number, fn: () => void): void {
  setTimeout(() => requestAnimationFrame(() => fn()), Math.max(0, (at - now()) * 1000 - 8));
}
