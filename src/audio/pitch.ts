/**
 * YIN pitch detection (de Cheveigné & Kawahara, 2002), with parabolic interpolation.
 * Pure and allocation-free after the first call, so it runs both in the AudioWorklet and in tests.
 */
export interface Pitch {
  /** Fundamental frequency in Hz. */
  freq: number;
  /** 0–1: how periodic the frame is. Below ~0.85 the reading is noise or a chord. */
  clarity: number;
}

let diff = new Float32Array(0);

export function detectPitch(
  frame: Float32Array,
  sampleRate: number,
  minFreq = 60,
  maxFreq = 1200,
  threshold = 0.12,
): Pitch | null {
  const half = frame.length >> 1;
  const maxTau = Math.min(half, Math.floor(sampleRate / minFreq));
  const minTau = Math.max(2, Math.floor(sampleRate / maxFreq));
  if (maxTau <= minTau) return null;

  // Ignore silence: RMS below about -50 dBFS.
  let energy = 0;
  for (let i = 0; i < frame.length; i++) energy += frame[i]! * frame[i]!;
  if (Math.sqrt(energy / frame.length) < 0.003) return null;

  if (diff.length < maxTau + 1) diff = new Float32Array(maxTau + 1);
  // Step 2: difference function.
  for (let tau = 1; tau <= maxTau; tau++) {
    let sum = 0;
    for (let i = 0; i < half; i++) {
      const d = frame[i]! - frame[i + tau]!;
      sum += d * d;
    }
    diff[tau] = sum;
  }
  // Step 3: cumulative mean normalised difference.
  diff[0] = 1;
  let running = 0;
  for (let tau = 1; tau <= maxTau; tau++) {
    running += diff[tau]!;
    diff[tau] = running ? (diff[tau]! * tau) / running : 1;
  }
  // Step 4: first dip under the threshold (else the global minimum).
  let tau = -1;
  for (let t = minTau; t <= maxTau; t++) {
    if (diff[t]! < threshold) {
      while (t + 1 <= maxTau && diff[t + 1]! < diff[t]!) t++;
      tau = t;
      break;
    }
  }
  if (tau < 0) {
    let best = minTau;
    for (let t = minTau + 1; t <= maxTau; t++) if (diff[t]! < diff[best]!) best = t;
    if (diff[best]! > 0.35) return null;
    tau = best;
  }
  // Step 5: parabolic interpolation around the dip.
  let better = tau;
  if (tau > 1 && tau < maxTau) {
    const a = diff[tau - 1]!;
    const b = diff[tau]!;
    const c = diff[tau + 1]!;
    const den = a + c - 2 * b;
    if (den) better = tau + (a - c) / (2 * den);
  }
  return { freq: sampleRate / better, clarity: Math.max(0, Math.min(1, 1 - diff[tau]!)) };
}

const NOTE_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];

export interface NoteReading {
  midi: number;
  name: string;
  octave: number;
  /** -50…+50: how far the pitch is from the nearest note. */
  cents: number;
}

/** The nearest equal-tempered note to a frequency, with A4 = `a4` Hz. */
export function nearestNote(freq: number, a4 = 440): NoteReading {
  const exact = 69 + 12 * Math.log2(freq / a4);
  const midi = Math.round(exact);
  return {
    midi,
    name: NOTE_NAMES[((midi % 12) + 12) % 12]!,
    octave: Math.floor(midi / 12) - 1,
    cents: Math.round((exact - midi) * 1000) / 10,
  };
}

/** Cents from `freq` to a target MIDI note. */
export const centsFrom = (freq: number, midi: number, a4 = 440): number =>
  1200 * Math.log2(freq / (a4 * 2 ** ((midi - 69) / 12)));

/** Smooths readings: a median of the last few, so one bad frame does not jerk the needle. */
export class PitchSmoother {
  private recent: number[] = [];
  constructor(private readonly size = 5) {}
  push(freq: number): number {
    const last = this.recent[this.recent.length - 1];
    // A jump of more than a semitone and a half starts a new note.
    if (last && Math.abs(1200 * Math.log2(freq / last)) > 150) this.recent = [];
    this.recent.push(freq);
    if (this.recent.length > this.size) this.recent.shift();
    const sorted = [...this.recent].sort((a, b) => a - b);
    return sorted[sorted.length >> 1]!;
  }
  reset(): void {
    this.recent = [];
  }
}
